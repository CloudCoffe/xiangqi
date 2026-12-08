/** Pure F4 route/menu controller over the canonical F3 HUD/session adapter. */
import type { CoreGameAdapter } from './CoreGameAdapter';
import {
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

/** The three F4 entries. Locked entries still navigate to an explicit gate view. */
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
    description: '残局列表与关卡流程尚未接入',
    available: false,
    dependency: 'B10 残局加载器 + F6 残局列表/闯关流程',
  },
  {
    id: 'replay',
    title: '打谱复盘',
    description: '棋谱回放与逐步复盘尚未接入',
    available: false,
    dependency: 'B7 中文记谱 + F5 复盘回放',
  },
] as const);

export function getGameModeEntry(id: GameModeId): GameModeEntry {
  const entry = GAME_MODE_ENTRIES.find((candidate) => candidate.id === id);
  if (entry === undefined) {
    throw new Error(`unknown game mode: ${id}`);
  }
  return entry;
}

export interface FrontendAppOptions {
  readonly storage: KeyValueStorage;
  readonly now?: () => number;
}

export interface FrontendAppState {
  readonly route: AppRoute;
  readonly settings: AppSettingsState;
}

/**
 * Owns route selection and the canonical game HUD. Entering PvE starts a fresh
 * GameHudModel -> CoreGameAdapter session with the persisted difficulty.
 */
export class FrontendAppModel {
  readonly settings: AppSettingsModel;
  readonly hud: GameHudModel;
  private routeValue: AppRoute = 'menu';
  private readonly listeners = new Set<(state: FrontendAppState) => void>();

  constructor(adapter: CoreGameAdapter, options: FrontendAppOptions) {
    this.settings = new AppSettingsModel(options.storage);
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
    };
  }

  subscribe(listener: (state: FrontendAppState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Route to one of the three entries, starting PvE on the canonical adapter. */
  enterMode(mode: GameModeId): void {
    const entry = getGameModeEntry(mode);
    if (entry.available) {
      this.hud.start({ mode: 'pve', level: this.settings.state.aiDifficulty });
    }
    this.setRoute(mode);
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
