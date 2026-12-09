/**
 * Durable, versioned xq-data save store.
 *
 * The frozen SaveStore interface has synchronous methods, so this layer wraps a
 * synchronous key-value backend (localStorage in the client, MapStorage in
 * tests). The persisted envelope is versioned separately from each SaveGame so
 * legacy v0 payloads can be migrated without changing the public contract.
 */
import { parseFen, serializeFen } from '../core/rule-engine';
import type { Move, Position, SaveGame, SaveMeta, SaveStore, Side } from '../core/types';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEFAULT_SAVE_STORAGE_KEY = 'xq:saves';

export interface DurableSaveStoreOptions {
  storage: KeyValueStorage;
  storageKey?: string;
  capacity?: number;
  titleFor?: (game: SaveGame) => string;
  now?: () => number;
}

interface StoredRecord {
  game: unknown;
  updatedAt: number;
  sequence: number;
}

interface StoredEnvelope {
  format: 'xq-saves';
  version: 1;
  records: StoredRecord[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteInteger(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function normalizeSide(value: unknown): Side | null {
  return value === 0 || value === 1 ? value : null;
}

function normalizeMove(value: unknown): Move | null {
  if (!isRecord(value)) {
    return null;
  }
  const from = value.from;
  const to = value.to;
  if (
    typeof from !== 'number' ||
    typeof to !== 'number' ||
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    from >= 90 ||
    to < 0 ||
    to >= 90
  ) {
    return null;
  }
  const result: Move = { from, to };
  if (value.capture !== undefined) {
    if (typeof value.capture !== 'number' || !Number.isInteger(value.capture) || value.capture <= 0) {
      return null;
    }
    result.capture = value.capture;
  }
  return result;
}

function normalizePosition(value: unknown): Position | null {
  if (typeof value === 'string') {
    try {
      return parseFen(value);
    } catch {
      return null;
    }
  }
  if (!isRecord(value) || !Array.isArray(value.pieces)) {
    return null;
  }
  const side = normalizeSide(value.side);
  if (side === null) {
    return null;
  }
  const candidate: Position = {
    pieces: value.pieces.map((piece) => ({ ...(piece as Record<string, unknown>) })) as unknown as Position['pieces'],
    side,
    ply: finiteInteger(value.ply, 0),
    halfmoveClock: finiteInteger(value.halfmoveClock, 0),
    fen: typeof value.fen === 'string' ? value.fen : '',
  };
  try {
    candidate.fen = serializeFen(candidate);
    return candidate;
  } catch {
    return null;
  }
}

/** Convert current and legacy records to the only SaveGame version exposed by the contract. */
export function migrateSaveGame(value: unknown): SaveGame | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = value.id;
  const position = normalizePosition(value.position);
  if (typeof id !== 'string' || id.length === 0 || position === null) {
    return null;
  }
  const rawVersion = value.version;
  if (rawVersion !== undefined && rawVersion !== 0 && rawVersion !== 1 && rawVersion !== '0' && rawVersion !== '1') {
    return null;
  }
  const rawMode = value.mode;
  const mode = rawMode === 'endgame' || rawMode === 'replay' ? rawMode : 'pve';
  const rawMoves = Array.isArray(value.moves) ? value.moves : [];
  const moves: Move[] = [];
  for (const rawMove of rawMoves) {
    const migrated = normalizeMove(rawMove);
    if (migrated === null) {
      return null;
    }
    moves.push(migrated);
  }
  const game: SaveGame = {
    version: 1,
    id,
    mode,
    position,
    moves,
    elapsedMs: finiteInteger(value.elapsedMs, 0),
    createdAt: finiteInteger(value.createdAt, 0),
  };
  if (typeof value.level === 'number' && Number.isFinite(value.level)) {
    game.level = Math.floor(value.level);
  }
  return game;
}

function legacyArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (!isRecord(payload)) {
    return [];
  }
  if (Array.isArray(payload.records)) {
    return payload.records;
  }
  if (Array.isArray(payload.games)) {
    return payload.games;
  }
  if (isRecord(payload.games)) {
    return Object.entries(payload.games).map(([id, game]) => ({
      ...(isRecord(game) ? game : {}),
      id,
    }));
  }
  return [];
}

/**
 * A 20-slot-capable SaveStore backed by a synchronous storage adapter. Writes
 * are synchronous and transactional from the caller's perspective: a storage
 * exception rolls the in-memory map back and save() returns false.
 */
export class DurableSaveStore implements SaveStore {
  private readonly storage: KeyValueStorage;
  private readonly storageKey: string;
  private readonly capacity: number;
  private readonly titleFor: (game: SaveGame) => string;
  private readonly now: () => number;
  private records = new Map<string, StoredRecord>();
  private nextSequence = 1;

  constructor(options: DurableSaveStoreOptions) {
    this.storage = options.storage;
    this.storageKey = options.storageKey ?? DEFAULT_SAVE_STORAGE_KEY;
    this.capacity = Math.max(1, Math.floor(options.capacity ?? 20));
    this.titleFor = options.titleFor ?? ((game) => game.id);
    this.now = options.now ?? (() => Date.now());
    this.loadFromStorage();
  }

  list(): SaveMeta[] {
    const metas: SaveMeta[] = [];
    for (const [id, record] of this.records) {
      const game = migrateSaveGame(record.game);
      if (game !== null) {
        metas.push({
          id,
          title: this.titleFor(game),
          updatedAt: record.updatedAt,
          side: game.position.side,
          ply: game.position.ply,
        });
      }
    }
    return metas.sort((left, right) => {
      const leftRecord = this.records.get(left.id);
      const rightRecord = this.records.get(right.id);
      if ((rightRecord?.updatedAt ?? 0) !== (leftRecord?.updatedAt ?? 0)) {
        return (rightRecord?.updatedAt ?? 0) - (leftRecord?.updatedAt ?? 0);
      }
      return (rightRecord?.sequence ?? 0) - (leftRecord?.sequence ?? 0);
    });
  }

  load(id: string): SaveGame | null {
    const record = this.records.get(id);
    return record === undefined ? null : migrateSaveGame(record.game);
  }

  save(game: SaveGame): boolean {
    const migrated = migrateSaveGame(game);
    if (migrated === null) {
      return false;
    }
    if (!this.records.has(migrated.id) && this.records.size >= this.capacity) {
      return false;
    }
    const previous = this.records.get(migrated.id);
    const sequence = this.nextSequence;
    const updatedAt = Math.max(this.now(), (previous?.updatedAt ?? -1) + 1);
    this.records.set(migrated.id, { game: migrated, updatedAt, sequence });
    this.nextSequence += 1;
    if (!this.persist()) {
      if (previous === undefined) {
        this.records.delete(migrated.id);
      } else {
        this.records.set(migrated.id, previous);
      }
      this.nextSequence = sequence;
      return false;
    }
    return true;
  }

  remove(id: string): void {
    const previous = this.records.get(id);
    if (previous === undefined) {
      return;
    }
    this.records.delete(id);
    if (!this.persist()) {
      this.records.set(id, previous);
    }
  }

  /** Clear persistent bytes and the in-process index as one visible operation. */
  clear(): boolean {
    try {
      this.storage.removeItem(this.storageKey);
      if (this.storage.getItem(this.storageKey) !== null) {
        return false;
      }
    } catch {
      return false;
    }
    this.records = new Map();
    this.nextSequence = 1;
    return true;
  }

  latest(): SaveGame | null {
    let latest: StoredRecord | null = null;
    for (const record of this.records.values()) {
      if (latest === null || record.sequence > latest.sequence) {
        latest = record;
      }
    }
    return latest === null ? null : migrateSaveGame(latest.game);
  }

  /** Number of occupied persistent slots. */
  get size(): number {
    return this.records.size;
  }

  private loadFromStorage(): void {
    let payload: unknown;
    try {
      const text = this.storage.getItem(this.storageKey);
      if (text === null || text.length === 0) {
        return;
      }
      payload = JSON.parse(text) as unknown;
    } catch {
      return;
    }
    const seen = new Set<string>();
    for (const [index, rawEntry] of legacyArray(payload).entries()) {
      const entry = isRecord(rawEntry) ? rawEntry : {};
      const game = migrateSaveGame(entry.game === undefined ? entry : entry.game);
      if (game === null || seen.has(game.id) || this.records.size >= this.capacity) {
        continue;
      }
      seen.add(game.id);
      const updatedAt = finiteInteger(entry.updatedAt, game.createdAt);
      const sequence = finiteInteger(entry.sequence, index + 1);
      this.records.set(game.id, { game, updatedAt, sequence });
      this.nextSequence = Math.max(this.nextSequence, sequence + 1);
    }
  }

  private persist(): boolean {
    const envelope: StoredEnvelope = {
      format: 'xq-saves',
      version: 1,
      records: Array.from(this.records.values()).map((record) => ({
        game: record.game,
        updatedAt: record.updatedAt,
        sequence: record.sequence,
      })),
    };
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(envelope));
      return true;
    } catch {
      return false;
    }
  }
}

/** Small synchronous storage used by tests and non-browser hosts. */
export class MapStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}