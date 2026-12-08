/**
 * Pure F6 endgame list/challenge controller.
 *
 * B10 owns catalog validation and FakeGameSession owns endgame start/move
 * authority. This controller only adds list selection, challenge lifecycle and
 * app-owned clear progress through the frontend CoreGameAdapter boundary.
 */
import {
  DEFAULT_ENDGAME_CONFIG,
  loadEndgameCatalog,
} from '../../data/endgames';
import type { EndgameCatalog, EndgameCatalogConfig, EndgameLevel } from '../../data/endgames';
import type { KeyValueStorage } from '../../data/save-store';
import type { GameResult, SaveGame } from '../../core/types';
import type { CoreGameAdapter, CoreStartConfig } from './CoreGameAdapter';
import { createCoreGameAdapter } from './CoreGameAdapter';
import { GameHudModel } from './GameHudModel';
import type { GameHudState } from './GameHudModel';
import {
  ENDGAME_PROGRESS_STORAGE_KEY,
  EndgameProgressStore,
} from './EndgameProgressStore';

export type EndgameFlowPhase =
  | 'loading'
  | 'ready'
  | 'empty'
  | 'invalid'
  | 'load-failed'
  | 'playing'
  | 'start-failed'
  | 'challenge-failed'
  | 'cleared';

export interface EndgameLevelView {
  readonly id: string;
  readonly ordinal: number;
  readonly title: string;
  readonly difficulty: EndgameLevel['difficulty'];
  readonly cleared: boolean;
}

export interface EndgameFlowError {
  readonly source: 'catalog' | 'start';
  readonly message: string;
  readonly retryable: boolean;
}

export interface EndgameReplayAvailability {
  readonly supported: false;
  readonly reason: string;
}

export interface EndgameFlowState {
  readonly phase: EndgameFlowPhase;
  readonly levels: readonly EndgameLevelView[];
  readonly selectedLevelId: string | null;
  readonly activeLevel: EndgameLevelView | null;
  readonly clearedLevelIds: readonly string[];
  readonly hud: GameHudState | null;
  readonly challengeResult: GameResult | null;
  readonly error: EndgameFlowError | null;
  readonly progressWarning: string | null;
  readonly persistenceError: string | null;
  readonly replay: EndgameReplayAvailability;
}

export type EndgameCatalogLoader = () => Promise<EndgameCatalog>;

export interface EndgameFlowDependencies {
  readonly loadCatalog?: EndgameCatalogLoader;
  readonly storage?: KeyValueStorage;
  readonly storageKey?: string;
  readonly now?: () => number;
  readonly adapterFactory?: (catalog: EndgameCatalog) => CoreGameAdapter;
  /** Existing shell HUD; when present, F6 reuses its canonical adapter/session. */
  readonly hud?: GameHudModel;
}

export class EndgameCatalogInvalidError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EndgameCatalogInvalidError';
  }
}

export function createDefaultEndgameCatalogLoader(
  config: EndgameCatalogConfig = DEFAULT_ENDGAME_CONFIG,
): EndgameCatalogLoader {
  return async () => {
    try {
      return loadEndgameCatalog(config);
    } catch (error) {
      throw new EndgameCatalogInvalidError(
        `残局配置无效：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };
}

const REPLAY_UNAVAILABLE_REASON =
  '回放不可用：SaveGame 尚未携带起始局面，需先由数据契约补充起始 Position。';

function unavailableStorage(): KeyValueStorage {
  const fail = (): never => {
    throw new Error('当前运行环境没有可用的 localStorage');
  };
  return {
    getItem: fail,
    setItem: fail,
    removeItem: fail,
  };
}

function resolveStorage(storage: KeyValueStorage | undefined): KeyValueStorage {
  if (storage !== undefined) {
    return storage;
  }
  try {
    const candidate = (globalThis as { localStorage?: KeyValueStorage }).localStorage;
    if (candidate !== undefined) {
      return candidate;
    }
  } catch {
    // Fall through to an explicit unavailable store so the UI can surface it.
  }
  return unavailableStorage();
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isCatalogInvalid(error: unknown): boolean {
  return (
    error instanceof EndgameCatalogInvalidError ||
    messageOf(error).startsWith('invalid endgame config') ||
    messageOf(error).startsWith('残局配置无效')
  );
}

function cloneResult(result: GameResult | null): GameResult | null {
  if (result === null) {
    return null;
  }
  const copy: GameResult = { type: result.type };
  if (result.winner !== undefined) {
    copy.winner = result.winner;
  }
  if (result.reason !== undefined) {
    copy.reason = result.reason;
  }
  return copy;
}

export class EndgameFlowModel {
  private readonly loadCatalog: EndgameCatalogLoader;
  private readonly now: () => number;
  private readonly adapterFactory: (catalog: EndgameCatalog) => CoreGameAdapter;
  private readonly sharedHud: GameHudModel | null;
  private readonly progress: EndgameProgressStore;
  private readonly listeners = new Set<(state: EndgameFlowState) => void>();
  private catalog: EndgameCatalog | null = null;
  private hudModel: GameHudModel | null = null;
  private unsubscribeHud: (() => void) | null = null;
  private loadGeneration = 0;
  private phaseValue: EndgameFlowPhase = 'loading';
  private selectedLevelIdValue: string | null = null;
  private activeLevelValue: EndgameLevelView | null = null;
  private cleared = new Set<string>();
  private errorValue: EndgameFlowError | null = null;
  private progressWarningValue: string | null = null;
  private persistenceErrorValue: string | null = null;
  private challengeResultValue: GameResult | null = null;
  private playerSide = 0;

  constructor(dependencies: EndgameFlowDependencies = {}) {
    this.loadCatalog = dependencies.loadCatalog ?? createDefaultEndgameCatalogLoader();
    this.now = dependencies.now ?? (() => Date.now());
    this.adapterFactory =
      dependencies.adapterFactory ??
      ((catalog) => createCoreGameAdapter({ endgames: catalog, now: this.now }));
    this.sharedHud = dependencies.hud ?? null;
    this.progress = new EndgameProgressStore(
      resolveStorage(dependencies.storage),
      dependencies.storageKey ?? ENDGAME_PROGRESS_STORAGE_KEY,
      this.now,
    );
  }

  get state(): EndgameFlowState {
    return {
      phase: this.phaseValue,
      levels: this.levelViews(),
      selectedLevelId: this.selectedLevelIdValue,
      activeLevel: this.activeLevelValue === null ? null : { ...this.activeLevelValue },
      clearedLevelIds: Array.from(this.cleared).sort(),
      hud: this.hudModel?.state ?? null,
      challengeResult: cloneResult(this.challengeResultValue),
      error: this.errorValue === null ? null : { ...this.errorValue },
      progressWarning: this.progressWarningValue,
      persistenceError: this.persistenceErrorValue,
      replay: { supported: false, reason: REPLAY_UNAVAILABLE_REASON },
    };
  }

  get hud(): GameHudModel | null {
    return this.hudModel;
  }

  subscribe(listener: (state: EndgameFlowState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async load(): Promise<void> {
    const generation = ++this.loadGeneration;
    this.teardownHud();
    this.catalog = null;
    this.phaseValue = 'loading';
    this.selectedLevelIdValue = null;
    this.activeLevelValue = null;
    this.errorValue = null;
    this.progressWarningValue = null;
    this.persistenceErrorValue = null;
    this.challengeResultValue = null;
    this.publish();

    let catalog: EndgameCatalog;
    try {
      catalog = await this.loadCatalog();
    } catch (error) {
      if (generation !== this.loadGeneration) {
        return;
      }
      this.phaseValue = isCatalogInvalid(error) ? 'invalid' : 'load-failed';
      this.errorValue = {
        source: 'catalog',
        message: messageOf(error),
        retryable: true,
      };
      this.publish();
      return;
    }
    if (generation !== this.loadGeneration) {
      return;
    }

    let levels: readonly EndgameLevel[];
    try {
      levels = catalog.list();
    } catch (error) {
      this.phaseValue = 'invalid';
      this.errorValue = {
        source: 'catalog',
        message: `残局配置无效：${messageOf(error)}`,
        retryable: true,
      };
      this.publish();
      return;
    }
    this.catalog = catalog;
    if (levels.length === 0) {
      this.phaseValue = 'empty';
      this.errorValue = null;
      this.publish();
      return;
    }

    const loadedProgress = this.progress.load();
    this.cleared = new Set(loadedProgress.clearedLevelIds);
    this.progressWarningValue = loadedProgress.error;
    this.errorValue = null;

    try {
      const hud =
        this.sharedHud ??
        new GameHudModel(this.adapterFactory(catalog), { now: this.now });
      this.attachHud(hud);
    } catch (error) {
      this.phaseValue = 'load-failed';
      this.errorValue = {
        source: 'catalog',
        message: `对局适配器初始化失败：${messageOf(error)}`,
        retryable: true,
      };
      this.publish();
      return;
    }

    const firstUncleared = levels.find((level) => !this.cleared.has(level.id)) ?? levels[0];
    this.selectedLevelIdValue = firstUncleared.id;
    this.phaseValue = 'ready';
    this.publish();
  }

  async retry(): Promise<void> {
    await this.load();
  }

  selectLevel(levelId: string): boolean {
    if (this.phaseValue !== 'ready' || this.catalog === null || this.catalog.get(levelId) === null) {
      return false;
    }
    this.selectedLevelIdValue = levelId;
    this.publish();
    return true;
  }

  startSelected(): boolean {
    if (this.phaseValue !== 'ready' || this.hudModel === null || this.catalog === null) {
      return false;
    }
    const selectedId = this.selectedLevelIdValue;
    if (selectedId === null) {
      return false;
    }
    const level = this.catalog.get(selectedId);
    if (level === null) {
      return false;
    }
    const ordinal = this.ordinalFor(level.id);
    const active = this.toView(level, ordinal);
    this.activeLevelValue = active;
    this.challengeResultValue = null;
    this.persistenceErrorValue = null;
    this.errorValue = null;
    const config: CoreStartConfig = {
      mode: 'endgame',
      level: ordinal,
      endgameId: level.id,
    };
    try {
      this.hudModel.start(config);
      this.playerSide = this.hudModel.state.sideToMove;
      this.phaseValue = 'playing';
      this.publish();
      return true;
    } catch (error) {
      this.phaseValue = 'start-failed';
      this.errorValue = {
        source: 'start',
        message: `残局启动失败：${messageOf(error)}`,
        retryable: true,
      };
      this.publish();
      return false;
    }
  }

  restartChallenge(): boolean {
    if (
      this.hudModel === null ||
      this.activeLevelValue === null ||
      (this.phaseValue !== 'challenge-failed' &&
        this.phaseValue !== 'cleared' &&
        this.phaseValue !== 'start-failed')
    ) {
      return false;
    }
    try {
      this.hudModel.restart();
      this.challengeResultValue = null;
      this.persistenceErrorValue = null;
      this.errorValue = null;
      this.playerSide = this.hudModel.state.sideToMove;
      this.phaseValue = 'playing';
      this.publish();
      return true;
    } catch (error) {
      this.phaseValue = 'start-failed';
      this.errorValue = {
        source: 'start',
        message: `残局重启失败：${messageOf(error)}`,
        retryable: true,
      };
      this.publish();
      return false;
    }
  }

  backToList(): boolean {
    if (this.phaseValue === 'loading') {
      return false;
    }
    if (this.activeLevelValue !== null) {
      this.selectedLevelIdValue = this.activeLevelValue.id;
    }
    this.activeLevelValue = null;
    this.challengeResultValue = null;
    this.persistenceErrorValue = null;
    this.errorValue = null;
    this.phaseValue = this.catalog !== null && this.catalog.size > 0 ? 'ready' : 'empty';
    this.publish();
    return true;
  }

  /**
   * The frozen SaveGame has no starting Position, so F6 deliberately exposes no
   * replay navigation for a challenge result. A caller cannot bypass this guard.
   */
  openReplay(_save: SaveGame, _navigate: (save: SaveGame) => void): false {
    return false;
  }

  dispose(): void {
    this.loadGeneration += 1;
    this.teardownHud();
    this.listeners.clear();
  }

  private onHudState(hud: GameHudState): void {
    if (this.phaseValue === 'playing' && hud.phase === 'finished') {
      this.challengeResultValue = cloneResult(hud.result);
      if (hud.result.type === 'win' && hud.result.winner === this.playerSide) {
        const write = this.progress.markCleared(this.activeLevelValue?.id ?? '');
        this.cleared = new Set(write.clearedLevelIds);
        this.persistenceErrorValue = write.error;
        this.phaseValue = 'cleared';
      } else {
        this.phaseValue = 'challenge-failed';
      }
    } else if (
      (this.phaseValue === 'cleared' || this.phaseValue === 'challenge-failed') &&
      hud.phase === 'active'
    ) {
      this.challengeResultValue = null;
      this.persistenceErrorValue = null;
      this.phaseValue = 'playing';
    }
    this.publish();
  }

  private levelViews(): EndgameLevelView[] {
    if (this.catalog === null) {
      return [];
    }
    return this.catalog
      .list()
      .map((level, index) => this.toView(level, index + 1));
  }

  private toView(level: EndgameLevel, ordinal: number): EndgameLevelView {
    return {
      id: level.id,
      ordinal,
      title: level.title,
      difficulty: level.difficulty,
      cleared: this.cleared.has(level.id),
    };
  }

  private ordinalFor(levelId: string): number {
    if (this.catalog === null) {
      return 0;
    }
    const index = this.catalog.list().findIndex((level) => level.id === levelId);
    return index < 0 ? 0 : index + 1;
  }

  private attachHud(hud: GameHudModel): void {
    this.unsubscribeHud?.();
    this.hudModel = hud;
    this.unsubscribeHud = hud.subscribe((state) => this.onHudState(state));
  }

  private teardownHud(): void {
    this.unsubscribeHud?.();
    this.unsubscribeHud = null;
    this.hudModel = this.sharedHud;
  }

  private publish(): void {
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
