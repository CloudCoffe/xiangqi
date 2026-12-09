/**
 * Pure, versioned F4 app settings and clear-data gate.
 *
 * Persistence is injected so the runtime can use Cocos/browser storage while
 * Vitest can recreate the model over the same deterministic key-value store.
 * Clear-data never removes anything until `confirmClearData()` follows an
 * explicit `requestClearData()`.
 */
export const AI_DIFFICULTIES = [1, 2, 3, 4, 5] as const;

export type AiDifficulty = (typeof AI_DIFFICULTIES)[number];

export const AI_DIFFICULTY_LABELS: Readonly<Record<AiDifficulty, string>> = {
  1: '新手',
  2: '入门',
  3: '进阶',
  4: '高手',
  5: '大师',
};

export interface AppSettings {
  readonly soundEnabled: boolean;
  readonly boardFlipped: boolean;
  readonly aiDifficulty: AiDifficulty;
}

export interface AppSettingsState extends AppSettings {
  /** True only between the first clear request and confirm/cancel. */
  readonly clearConfirmationPending: boolean;
}

export interface KeyValueStorage {
  readonly length: number;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
}

export const DEFAULT_APP_SETTINGS: AppSettings = Object.freeze({
  soundEnabled: true,
  boardFlipped: false,
  aiDifficulty: 3,
});

export const SETTINGS_STORAGE_KEY = 'xiangqi.settings.v1';
export const OWNED_STORAGE_PREFIX = 'xiangqi.';

const SETTINGS_SCHEMA_VERSION = 1;

/** In-memory test/fallback store. Runtime prefers Cocos/web persistent storage. */
export class MemoryKeyValueStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, String(value));
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  key(index: number): string | null {
    const keyAt = [...this.values.keys()][index];
    return keyAt ?? null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAiDifficulty(value: unknown): value is AiDifficulty {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    (AI_DIFFICULTIES as readonly number[]).includes(value)
  );
}

function normalizeSettings(value: unknown): AppSettings {
  if (!isRecord(value)) {
    return { ...DEFAULT_APP_SETTINGS };
  }
  return {
    soundEnabled:
      typeof value.soundEnabled === 'boolean'
        ? value.soundEnabled
        : DEFAULT_APP_SETTINGS.soundEnabled,
    boardFlipped:
      typeof value.boardFlipped === 'boolean'
        ? value.boardFlipped
        : DEFAULT_APP_SETTINGS.boardFlipped,
    aiDifficulty: isAiDifficulty(value.aiDifficulty)
      ? value.aiDifficulty
      : DEFAULT_APP_SETTINGS.aiDifficulty,
  };
}

function cloneState(settings: AppSettings, clearConfirmationPending: boolean): AppSettingsState {
  return {
    soundEnabled: settings.soundEnabled,
    boardFlipped: settings.boardFlipped,
    aiDifficulty: settings.aiDifficulty,
    clearConfirmationPending,
  };
}

export class AppSettingsModel {
  readonly storage: KeyValueStorage;
  private readonly clearAdditionalData: (() => boolean) | null;
  private settings: AppSettings;
  private clearPending = false;
  private readonly listeners = new Set<(state: AppSettingsState) => void>();

  constructor(
    storage: KeyValueStorage,
    options: { readonly clearAdditionalData?: () => boolean } = {},
  ) {
    this.storage = storage;
    this.clearAdditionalData = options.clearAdditionalData ?? null;
    this.settings = this.load();
  }

  get state(): AppSettingsState {
    return cloneState(this.settings, this.clearPending);
  }

  subscribe(listener: (state: AppSettingsState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setSoundEnabled(soundEnabled: boolean): void {
    this.update({ ...this.settings, soundEnabled });
  }

  toggleSound(): void {
    this.setSoundEnabled(!this.settings.soundEnabled);
  }

  setBoardFlipped(boardFlipped: boolean): void {
    this.update({ ...this.settings, boardFlipped });
  }

  toggleBoardFlipped(): void {
    this.setBoardFlipped(!this.settings.boardFlipped);
  }

  setAiDifficulty(aiDifficulty: AiDifficulty): void {
    if (!isAiDifficulty(aiDifficulty)) {
      throw new Error(`invalid AI difficulty: ${String(aiDifficulty)}`);
    }
    this.update({ ...this.settings, aiDifficulty });
  }

  cycleAiDifficulty(): AiDifficulty {
    const index = AI_DIFFICULTIES.indexOf(this.settings.aiDifficulty);
    const next = AI_DIFFICULTIES[(index + 1) % AI_DIFFICULTIES.length];
    this.setAiDifficulty(next);
    return next;
  }

  /** First explicit step: show the confirmation UI without deleting bytes. */
  requestClearData(): void {
    if (this.clearPending) {
      return;
    }
    this.clearPending = true;
    this.publish();
  }

  cancelClearData(): void {
    if (!this.clearPending) {
      return;
    }
    this.clearPending = false;
    this.publish();
  }

  /**
   * Second explicit step: remove every app-owned key and reset settings.
   * Calling this without a pending request is a no-op and returns false.
   */
  confirmClearData(): boolean {
    if (!this.clearPending) {
      return false;
    }
    const ownedKeys = this.snapshotOwnedKeys();
    if (ownedKeys === null || !this.removeOwnedKeys(ownedKeys)) {
      return false;
    }
    if (this.clearAdditionalData !== null) {
      let cleared = false;
      try {
        cleared = this.clearAdditionalData();
      } catch {
        cleared = false;
      }
      if (!cleared) {
        this.restoreOwnedKeys(ownedKeys);
        return false;
      }
    }
    this.settings = { ...DEFAULT_APP_SETTINGS };
    this.clearPending = false;
    this.publish();
    return true;
  }

  private update(settings: AppSettings): void {
    if (
      settings.soundEnabled === this.settings.soundEnabled &&
      settings.boardFlipped === this.settings.boardFlipped &&
      settings.aiDifficulty === this.settings.aiDifficulty
    ) {
      return;
    }
    this.settings = normalizeSettings(settings);
    this.persist();
    this.publish();
  }

  private load(): AppSettings {
    try {
      const raw = this.storage.getItem(SETTINGS_STORAGE_KEY);
      return raw === null ? { ...DEFAULT_APP_SETTINGS } : normalizeSettings(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_APP_SETTINGS };
    }
  }

  private persist(): void {
    try {
      this.storage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          version: SETTINGS_SCHEMA_VERSION,
          soundEnabled: this.settings.soundEnabled,
          boardFlipped: this.settings.boardFlipped,
          aiDifficulty: this.settings.aiDifficulty,
        }),
      );
    } catch {
      // Keep the current in-memory state usable when storage is unavailable.
    }
  }

  private snapshotOwnedKeys(): Map<string, string> | null {
    const owned = new Map<string, string>();
    try {
      for (let index = 0; index < this.storage.length; index += 1) {
        const key = this.storage.key(index);
        if (key !== null && key.startsWith(OWNED_STORAGE_PREFIX)) {
          const value = this.storage.getItem(key);
          if (value === null) {
            return null;
          }
          owned.set(key, value);
        }
      }
    } catch {
      return null;
    }
    return owned;
  }

  private removeOwnedKeys(owned: ReadonlyMap<string, string>): boolean {
    try {
      for (const key of owned.keys()) {
        this.storage.removeItem(key);
      }
      return true;
    } catch {
      this.restoreOwnedKeys(owned);
      return false;
    }
  }

  private restoreOwnedKeys(owned: ReadonlyMap<string, string>): void {
    try {
      for (const [key, value] of owned) {
        this.storage.setItem(key, value);
      }
    } catch {
      // A failed backend may also reject rollback. Keep the confirmation
      // pending so the caller never reports a successful clear.
    }
  }

  private publish(): void {
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
