/**
 * Placeholder xq-data / session implementations (P2).
 *
 * The frozen interfaces live in ./types.ts. These implementations are
 * deliberately in-memory and incomplete: real persistence (B8), replay of
 * imported recordings (F5) and endgame loading (B10) replace them later
 * without changing any interface signature.
 *
 * Fake semantics:
 * - MemorySaveStore keeps saved games in a Map; `updatedAt` is the save time
 *   and `title` is derived from the game id;
 * - FakeReplay rebuilds frames from the initial position by replaying moves;
 * - FakeGameSession delegates all rules to a RuleEngine (fake by default).
 */
import type {
  GameResult,
  GameSession,
  Move,
  Position,
  Replay,
  RuleEngine,
  SaveGame,
  SaveMeta,
  SaveStore,
  Side,
} from './types';
import { clonePosition, FakeRuleEngine } from './rule-engine';

function cloneMove(m: Move): Move {
  const copy: Move = { from: m.from, to: m.to };
  if (m.capture !== undefined) {
    copy.capture = m.capture;
  }
  return copy;
}

function cloneResult(r: GameResult): GameResult {
  const copy: GameResult = { type: r.type };
  if (r.winner !== undefined) {
    copy.winner = r.winner;
  }
  if (r.reason !== undefined) {
    copy.reason = r.reason;
  }
  return copy;
}

function cloneSaveGame(g: SaveGame): SaveGame {
  const copy: SaveGame = {
    version: 1,
    id: g.id,
    mode: g.mode,
    position: clonePosition(g.position),
    moves: g.moves.map(cloneMove),
    elapsedMs: g.elapsedMs,
    createdAt: g.createdAt,
  };
  if (g.level !== undefined) {
    copy.level = g.level;
  }
  return copy;
}

/** Options for MemorySaveStore; not part of the frozen interface. */
export interface MemorySaveStoreOptions {
  /** Derive SaveMeta.title from a saved game. Defaults to the game id. */
  titleFor?: (game: SaveGame) => string;
}

/**
 * In-memory SaveStore used until B8 lands real localStorage/IndexedDB storage.
 * All payloads are cloned on the way in and out so callers never share state.
 */
export class MemorySaveStore implements SaveStore {
  private readonly titleFor: (game: SaveGame) => string;
  private readonly games = new Map<string, SaveGame>();
  private readonly updatedAt = new Map<string, number>();
  private readonly sequence = new Map<string, number>();
  private counter = 0;

  constructor(options: MemorySaveStoreOptions = {}) {
    this.titleFor = options.titleFor ?? ((game) => game.id);
  }

  /** Metadata for every saved game, newest first. */
  list(): SaveMeta[] {
    const metas: SaveMeta[] = [];
    for (const [id, game] of this.games) {
      metas.push({
        id,
        title: this.titleFor(game),
        updatedAt: this.updatedAt.get(id) ?? 0,
        side: game.position.side,
        ply: game.position.ply,
      });
    }
    metas.sort((a, b) => {
      if (b.updatedAt !== a.updatedAt) {
        return b.updatedAt - a.updatedAt;
      }
      return (this.sequence.get(b.id) ?? 0) - (this.sequence.get(a.id) ?? 0);
    });
    return metas;
  }

  /** Load a saved game by id, or null when it does not exist. */
  load(id: string): SaveGame | null {
    const game = this.games.get(id);
    return game ? cloneSaveGame(game) : null;
  }

  /** Save (or overwrite) a game. Rejects non-v1 payloads and empty ids. */
  save(g: SaveGame): boolean {
    if (g.version !== 1 || typeof g.id !== 'string' || g.id.length === 0) {
      return false;
    }
    this.games.set(g.id, cloneSaveGame(g));
    const now = Date.now();
    if (!this.updatedAt.has(g.id)) {
      this.updatedAt.set(g.id, now);
    } else {
      const previous = this.updatedAt.get(g.id) ?? now;
      this.updatedAt.set(g.id, Math.max(now, previous + 1));
    }
    this.counter += 1;
    this.sequence.set(g.id, this.counter);
    return true;
  }

  /** Remove a saved game; absent ids are ignored. */
  remove(id: string): void {
    this.games.delete(id);
    this.updatedAt.delete(id);
    this.sequence.delete(id);
  }

  /** The most recently saved game, or null when the store is empty. */
  latest(): SaveGame | null {
    let bestId: string | null = null;
    let bestSeq = -1;
    for (const id of this.games.keys()) {
      const seq = this.sequence.get(id) ?? 0;
      if (seq > bestSeq) {
        bestSeq = seq;
        bestId = id;
      }
    }
    return bestId === null ? null : this.load(bestId);
  }
}

/**
 * In-memory Replay used until F5 lands the real review UI.
 *
 * Frames are rebuilt by replaying `rec.moves` from the engine's initial
 * position. If the recording does not replay consistently (for example a
 * future endgame/imported start position), the replay degrades to a single
 * frame holding `rec.position`.
 */
export class FakeReplay implements Replay {
  private readonly engine: RuleEngine;
  private frames: Position[] = [];
  private index = 0;

  constructor(engine: RuleEngine = new FakeRuleEngine()) {
    this.engine = engine;
  }

  /** Load a recording and position the cursor at the first frame. */
  load(rec: SaveGame): void {
    const frames: Position[] = [];
    let position = this.engine.initial();
    frames.push(clonePosition(position));
    let consistent = true;
    for (const move of rec.moves) {
      try {
        position = this.engine.apply(position, move);
      } catch {
        consistent = false;
        break;
      }
      frames.push(clonePosition(position));
    }
    if (consistent && position.fen !== rec.position.fen) {
      consistent = false;
    }
    this.frames = consistent ? frames : [clonePosition(rec.position)];
    this.index = 0;
  }

  /** Jump to frame n (clamped to [0, total()]) and return that position. */
  step(n: number): Position {
    if (this.frames.length === 0) {
      return this.engine.initial();
    }
    const requested = Number.isFinite(n) ? Math.floor(n) : 0;
    const clamped = Math.max(0, Math.min(this.frames.length - 1, requested));
    this.index = clamped;
    return clonePosition(this.frames[clamped]);
  }

  /** Number of *moves* in the recording (frames minus one). */
  total(): number {
    return Math.max(0, this.frames.length - 1);
  }

  /** Advance one frame, or null when already at the last frame. */
  next(): Position | null {
    if (this.frames.length === 0 || this.index + 1 >= this.frames.length) {
      return null;
    }
    this.index += 1;
    return clonePosition(this.frames[this.index]);
  }

  /** Go back one frame, or null when already at the first frame. */
  prev(): Position | null {
    if (this.frames.length === 0 || this.index <= 0) {
      return null;
    }
    this.index -= 1;
    return clonePosition(this.frames[this.index]);
  }
}

/** Structural endgame lookup, kept here so xq-core does not depend on xq-data. */
export interface SessionEndgame {
  readonly id: string;
  readonly title: string;
  readonly fen: string;
}

export interface SessionEndgameSource {
  get(id: string): SessionEndgame | null;
}

/** Options for FakeGameSession; not part of the frozen interface. */
export interface FakeGameSessionOptions {
  /** Fixed id for determinism; otherwise a per-start id is generated. */
  id?: string;
  /** Clock injection for deterministic tests; defaults to Date.now. */
  now?: () => number;
  /** Endgame catalog injected by the data layer (B10). */
  endgames?: SessionEndgameSource;
}

interface UndoFrame {
  position: Position;
  moveCount: number;
  historyLength: number;
  result: GameResult;
}

let sessionCounter = 0;

/**
 * In-memory GameSession used until the real app shell wires the core.
 *
 * Every rule decision is delegated to the supplied RuleEngine, so this class
 * stays correct when the fake engine is replaced by the real one (B1-B7).
 */
export class FakeGameSession implements GameSession {
  private readonly engine: RuleEngine;
  private readonly now: () => number;
  private readonly endgames: SessionEndgameSource | undefined;
  private id: string;
  private readonly fixedId: string | undefined;
  private createdAt: number;
  private startedAt: number;
  private mode: 'pve' | 'endgame';
  private level: number | undefined;
  private endgameId: string | undefined;
  private position: Position;
  private moves: Move[];
  private fenHistory: string[];
  private result: GameResult;
  private undoFrames: UndoFrame[];

  constructor(engine: RuleEngine = new FakeRuleEngine(), options: FakeGameSessionOptions = {}) {
    this.engine = engine;
    this.now = options.now ?? (() => Date.now());
    this.endgames = options.endgames;
    this.fixedId = options.id;
    const stamp = this.now();
    this.id = options.id ?? 'session-pending';
    this.createdAt = stamp;
    this.startedAt = stamp;
    this.mode = 'pve';
    this.level = undefined;
    this.endgameId = undefined;
    this.position = engine.initial();
    this.moves = [];
    this.fenHistory = [this.position.fen];
    this.result = { type: 'none' };
    this.undoFrames = [];
  }

  /** Current position (concrete-class helper for tests; not in the interface). */
  current(): Position {
    return clonePosition(this.position);
  }

  /** Current recorded result (concrete-class helper for tests). */
  currentResult(): GameResult {
    return cloneResult(this.result);
  }

  /** Reset the session for a new game. Endgame starts require an injected catalog. */
  start(cfg: { mode: 'pve' | 'endgame'; level?: number; endgameId?: string }): void {
    if (cfg.mode !== 'pve' && cfg.mode !== 'endgame') {
      throw new Error(`invalid game mode: ${String(cfg.mode)}`);
    }
    let nextPosition: Position;
    if (cfg.mode === 'endgame') {
      if (cfg.endgameId === undefined || cfg.endgameId.trim().length === 0) {
        throw new Error('endgameId is required when starting an endgame');
      }
      if (this.endgames === undefined) {
        throw new Error('endgame catalog is not configured');
      }
      const endgame = this.endgames.get(cfg.endgameId);
      if (endgame === null) {
        throw new Error(`unknown endgame '${cfg.endgameId}'`);
      }
      try {
        nextPosition = this.engine.fromFen(endgame.fen);
      } catch (error) {
        throw new Error(
          `endgame '${cfg.endgameId}' has an invalid start FEN: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    } else {
      nextPosition = this.engine.initial();
    }

    const stamp = this.now();
    sessionCounter += 1;
    this.id = this.fixedId ?? `session-${stamp.toString(36)}-${sessionCounter.toString(36)}`;
    this.createdAt = stamp;
    this.startedAt = stamp;
    this.mode = cfg.mode;
    this.level = cfg.level;
    this.endgameId = cfg.mode === 'endgame' ? cfg.endgameId : undefined;
    this.position = nextPosition;
    this.moves = [];
    this.fenHistory = [this.position.fen];
    this.result = { type: 'none' };
    this.undoFrames = [];
  }

  /** Validate and play one move; illegal moves leave the session untouched. */
  play(m: Move): { ok: boolean; result: GameResult; fen: string } {
    if (
      typeof m.from !== 'number' ||
      typeof m.to !== 'number' ||
      !Number.isInteger(m.from) ||
      !Number.isInteger(m.to)
    ) {
      return { ok: false, result: cloneResult(this.result), fen: this.position.fen };
    }
    const legal = this.engine.legalMoves(this.position, m.from);
    const candidate = legal.find((move) => move.to === m.to);
    if (!candidate) {
      return { ok: false, result: cloneResult(this.result), fen: this.position.fen };
    }
    if (m.capture !== undefined && m.capture !== candidate.capture) {
      return { ok: false, result: cloneResult(this.result), fen: this.position.fen };
    }
    const next = this.engine.apply(this.position, candidate);
    this.undoFrames.push({
      position: clonePosition(this.position),
      moveCount: this.moves.length,
      historyLength: this.fenHistory.length,
      result: cloneResult(this.result),
    });
    this.moves.push(cloneMove(candidate));
    this.fenHistory.push(next.fen);
    this.position = next;
    this.result = this.engine.result(next, this.fenHistory);
    return { ok: true, result: cloneResult(this.result), fen: next.fen };
  }

  /** Undo up to n moves; true when at least one move was undone. */
  undo(n = 1): boolean {
    if (!Number.isFinite(n) || n <= 0) {
      return false;
    }
    const wanted = Math.floor(n);
    let undone = 0;
    while (undone < wanted && this.undoFrames.length > 0) {
      const frame = this.undoFrames.pop() as UndoFrame;
      this.position = frame.position;
      this.moves.length = frame.moveCount;
      this.fenHistory.length = frame.historyLength;
      this.result = frame.result;
      undone += 1;
    }
    return undone > 0;
  }

  /** Resign for the side to move; the opponent wins. */
  resign(): GameResult {
    const winner: Side = this.position.side === 0 ? 1 : 0;
    this.result = { type: 'win', winner, reason: 'resign' };
    return cloneResult(this.result);
  }

  /** Serializable snapshot of the current game. */
  snapshot(): SaveGame {
    const stamp = this.now();
    const game: SaveGame = {
      version: 1,
      id: this.id,
      mode: this.mode,
      position: clonePosition(this.position),
      moves: this.moves.map(cloneMove),
      elapsedMs: Math.max(0, stamp - this.startedAt),
      createdAt: this.createdAt,
    };
    if (this.level !== undefined) {
      game.level = this.level;
    }
    return game;
  }

  /** The configured endgame id, if any (concrete-class helper for tests). */
  currentEndgameId(): string | undefined {
    return this.endgameId;
  }
}