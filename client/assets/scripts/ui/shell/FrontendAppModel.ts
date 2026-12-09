/** Pure F4 route/menu controller over the canonical F3 HUD/session adapter. */
import type { CoreGameAdapter } from './CoreGameAdapter';
import {
  AI_DIFFICULTY_LABELS,
  AppSettingsModel,
  type AppSettingsState,
  type KeyValueStorage,
} from './AppSettingsModel';
import { GameHudModel } from './GameHudModel';

export type GameModeId = 'pve' | 'endgame' | 'replay';
export type AppRoute = 'menu' | 'settings' | GameModeId;

export interface GameModeEntry {
  readonly id: GameModeId;
  readonly title: string;
  readonly description: string;
  readonly available: boolean;
  readonly dependency: string | null;
}

/** The three F4 entries after M2 integration. Runtime capabilities may lock them. */
export const GAME_MODE_ENTRIES: readonly GameModeEntry[] = Object.freeze([
  {
    id: 'pve',
    title: '人机对战',
    description: '使用当前难度进入单机对局',
    available: true,
    dependency: null,
  },
  {
    id: 'endgame',
    title: '残局闯关',
    description: '从残局目录选择关卡并开始闯关',
    available: true,
    dependency: null,
  },
  {
    id: 'replay',
    title: '打谱复盘',
    description: '从最近一局标准开局棋谱进入逐步复盘',
    available: true,
    dependency: null,
  },
] as const);

export function getGameModeEntry(id: GameModeId): GameModeEntry {
  const entry = GAME_MODE_ENTRIES.find((candidate) => candidate.id === id);
  if (entry === undefined) {
    throw new Error(`unknown game mode: ${id}`);
  }
  return entry;
}

export interface ModeCapability {
  readonly available: boolean;
  readonly dependency: string | null;
}

export interface FrontendModeCapabilities {
  readonly endgame: ModeCapability;
  readonly replay: ModeCapability;
}

export interface FrontendAppOptions {
  readonly storage: KeyValueStorage;
  readonly now?: () => number;
  readonly capabilities?: Partial<FrontendModeCapabilities>;
  /** Clear non-settings app state, such as replay saves, during clear-data. */
  readonly clearAdditionalData?: () => boolean;
}

export interface FrontendAppState {
  readonly route: AppRoute;
  readonly settings: AppSettingsState;
  readonly modes: readonly GameModeEntry[];
}

const DEFAULT_CAPABILITIES: FrontendModeCapabilities = Object.freeze({
  endgame: Object.freeze({ available: true, dependency: null }),
  replay: Object.freeze({ available: true, dependency: null }),
});

/**
 * Owns route selection and the canonical game HUD. Entering PvE starts a fresh
 * GameHudModel -> CoreGameAdapter session with the persisted difficulty.
 */
export class FrontendAppModel {
  readonly settings: AppSettingsModel;
  readonly hud: GameHudModel;
  private routeValue: AppRoute = 'menu';
  private capabilities: FrontendModeCapabilities;
  private readonly listeners = new Set<(state: FrontendAppState) => void>();

  constructor(adapter: CoreGameAdapter, options: FrontendAppOptions) {
    this.capabilities = {
      endgame: options.capabilities?.endgame ?? DEFAULT_CAPABILITIES.endgame,
      replay: options.capabilities?.replay ?? DEFAULT_CAPABILITIES.replay,
    };
    this.settings = new AppSettingsModel(options.storage, {
      clearAdditionalData: options.clearAdditionalData,
    });
    this.hud = new GameHudModel(
      adapter,
      options.now === undefined
        ? { autoStart: false }
        : { autoStart: false, now: options.now },
    );
  }

  get route(): AppRoute {
    return this.routeValue;
  }

  get state(): FrontendAppState {
    return {
      route: this.routeValue,
      settings: this.settings.state,
      modes: this.modeEntries(),
    };
  }

  subscribe(listener: (state: FrontendAppState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Route to one of the three entries, starting PvE on the canonical adapter. */
  enterMode(mode: GameModeId): boolean {
    const entry = this.modeEntries().find((candidate) => candidate.id === mode);
    if (entry === undefined) {
      throw new Error(`unknown game mode: ${mode}`);
    }
    if (!entry.available) {
      return false;
    }
    if (mode === 'pve') {
      this.hud.start({ mode: 'pve', level: this.settings.state.aiDifficulty });
    }
    this.setRoute(mode);
    return true;
  }

  /** Update dependency gates without changing the selected route. */
  setModeCapabilities(next: Partial<FrontendModeCapabilities>): void {
    const endgame = next.endgame ?? this.capabilities.endgame;
    const replay = next.replay ?? this.capabilities.replay;
    if (
      endgame.available === this.capabilities.endgame.available &&
      endgame.dependency === this.capabilities.endgame.dependency &&
      replay.available === this.capabilities.replay.available &&
      replay.dependency === this.capabilities.replay.dependency
    ) {
      return;
    }
    this.capabilities = { endgame, replay };
    this.publish();
  }

  private modeEntries(): GameModeEntry[] {
    return GAME_MODE_ENTRIES.map((entry) => {
      if (entry.id === 'endgame') {
        return { ...entry, ...this.capabilities.endgame };
      }
      if (entry.id === 'replay') {
        return { ...entry, ...this.capabilities.replay };
      }
      return {
        ...entry,
        description: `使用已保存的 ${AI_DIFFICULTY_LABELS[this.settings.state.aiDifficulty]} 难度进入单机对局`,
      };
    });
  }

  openSettings(): void {
    this.setRoute('settings');
  }

  backToMenu(): void {
    this.setRoute('menu');
  }

  private setRoute(route: AppRoute): void {
    if (route === this.routeValue) {
      this.publish();
      return;
    }
    this.routeValue = route;
    this.publish();
  }

  private publish(): void {
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
