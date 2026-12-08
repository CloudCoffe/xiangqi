import type { KeyValueStorage } from '../../data/save-store';

/** The only storage key F6 owns. Keep it isolated from settings and game saves. */
export const ENDGAME_PROGRESS_STORAGE_KEY = 'xiangqi.endgame.progress.v1';

export interface EndgameProgressLoad {
  readonly clearedLevelIds: ReadonlySet<string>;
  readonly error: string | null;
}

export interface EndgameProgressWrite {
  readonly saved: boolean;
  readonly clearedLevelIds: ReadonlySet<string>;
  readonly error: string | null;
}

interface ProgressEnvelope {
  readonly format: 'xq-endgame-progress';
  readonly version: 1;
  readonly clearedLevelIds: readonly string[];
  readonly updatedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseProgress(raw: string): ReadonlySet<string> {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) {
    throw new Error('progress payload must be an object');
  }
  if (parsed.format !== 'xq-endgame-progress' || parsed.version !== 1) {
    throw new Error('progress payload has an unsupported format or version');
  }
  if (!Array.isArray(parsed.clearedLevelIds)) {
    throw new Error('clearedLevelIds must be an array');
  }
  const ids = new Set<string>();
  for (const value of parsed.clearedLevelIds) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error('clearedLevelIds must contain non-empty strings');
    }
    ids.add(value.trim());
  }
  return ids;
}

/**
 * Narrow persistence boundary for F6 progress. It reads and writes exactly one
 * app-owned key and never rewrites the settings or save-store envelopes.
 */
export class EndgameProgressStore {
  private readonly storage: KeyValueStorage;
  private readonly storageKey: string;
  private readonly now: () => number;

  constructor(
    storage: KeyValueStorage,
    storageKey = ENDGAME_PROGRESS_STORAGE_KEY,
    now: () => number = () => Date.now(),
  ) {
    this.storage = storage;
    this.storageKey = storageKey;
    this.now = now;
  }

  load(): EndgameProgressLoad {
    let raw: string | null;
    try {
      raw = this.storage.getItem(this.storageKey);
    } catch (error) {
      return {
        clearedLevelIds: new Set(),
        error: `残局进度读取失败：${error instanceof Error ? error.message : String(error)}`,
      };
    }
    if (raw === null) {
      return { clearedLevelIds: new Set(), error: null };
    }
    try {
      return { clearedLevelIds: parseProgress(raw), error: null };
    } catch (error) {
      return {
        clearedLevelIds: new Set(),
        error: `残局进度无效，已忽略本次进度：${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  markCleared(levelId: string): EndgameProgressWrite {
    if (levelId.trim().length === 0) {
      return {
        saved: false,
        clearedLevelIds: new Set(),
        error: '残局进度保存失败：关卡 id 为空',
      };
    }
    const loaded = this.load();
    if (loaded.error !== null) {
      return { saved: false, clearedLevelIds: loaded.clearedLevelIds, error: loaded.error };
    }
    const cleared = new Set(loaded.clearedLevelIds);
    cleared.add(levelId);
    const envelope: ProgressEnvelope = {
      format: 'xq-endgame-progress',
      version: 1,
      clearedLevelIds: Array.from(cleared).sort(),
      updatedAt: this.now(),
    };
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(envelope));
      return { saved: true, clearedLevelIds: cleared, error: null };
    } catch (error) {
      return {
        saved: false,
        clearedLevelIds: loaded.clearedLevelIds,
        error: `残局进度保存失败：${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
}
