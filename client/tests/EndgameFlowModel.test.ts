import { describe, expect, it, vi } from 'vitest';
import { clonePosition, FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { FakeGameSession } from '../assets/scripts/core/session';
import type { GameResult, GameSession, Move, SaveGame } from '../assets/scripts/core/types';
import {
  DEFAULT_ENDGAME_CONFIG,
  EndgameCatalog,
  defaultEndgameCatalog,
} from '../assets/scripts/data/endgames';
import type { EndgameCatalogConfig } from '../assets/scripts/data/endgames';
import { MapStorage } from '../assets/scripts/data/save-store';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import {
  createDefaultEndgameCatalogLoader,
  EndgameFlowModel,
} from '../assets/scripts/ui/shell/EndgameFlowModel';
import { ENDGAME_PROGRESS_STORAGE_KEY } from '../assets/scripts/ui/shell/EndgameProgressStore';

function deferred<T>(): {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (error: unknown) => void;
} {
  let resolvePromise: ((value: T) => void) | null = null;
  let rejectPromise: ((error: unknown) => void) | null = null;
  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });
  return {
    promise,
    resolve(value: T): void {
      resolvePromise?.(value);
    },
    reject(error: unknown): void {
      rejectPromise?.(error);
    },
  };
}

class WinningSession implements GameSession {
  private readonly engine = new FakeRuleEngine();
  private readonly catalog: EndgameCatalog;
  private position = this.engine.initial();
  private moves: Move[] = [];
  private config: Parameters<GameSession['start']>[0] = { mode: 'pve' };

  constructor(catalog: EndgameCatalog) {
    this.catalog = catalog;
  }

  start(config: Parameters<GameSession['start']>[0]): void {
    this.config = { ...config };
    if (config.mode === 'endgame') {
      const level = config.endgameId === undefined ? null : this.catalog.get(config.endgameId);
      if (level === null) {
        throw new Error('unknown endgame');
      }
      this.position = this.engine.fromFen(level.fen);
    } else {
      this.position = this.engine.initial();
    }
    this.moves = [];
  }

  play(move: Move): { ok: boolean; result: GameResult; fen: string } {
    this.moves = [...this.moves, { ...move }];
    return {
      ok: true,
      result: { type: 'win', winner: 0, reason: 'checkmate' },
      fen: this.position.fen,
    };
  }

  undo(n = 1): boolean {
    if (n <= 0 || this.moves.length === 0) {
      return false;
    }
    this.moves = this.moves.slice(0, Math.max(0, this.moves.length - Math.floor(n)));
    return true;
  }

  resign(): GameResult {
    return { type: 'win', winner: 1, reason: 'resign' };
  }

  snapshot(): SaveGame {
    const game: SaveGame = {
      version: 1,
      id: 'winning-session',
      mode: this.config.mode,
      position: clonePosition(this.position),
      moves: this.moves.map((move) => ({ ...move })),
      elapsedMs: 0,
      createdAt: 1,
    };
    if (this.config.level !== undefined) {
      game.level = this.config.level;
    }
    return game;
  }
}

async function loadedFlow(
  options: {
    readonly catalog?: EndgameCatalog;
    readonly storage?: MapStorage;
    readonly adapterFactory?: (catalog: EndgameCatalog) => ReturnType<typeof createCoreGameAdapter>;
  } = {},
): Promise<{ readonly flow: EndgameFlowModel; readonly catalog: EndgameCatalog; readonly storage: MapStorage }> {
  const catalog = options.catalog ?? defaultEndgameCatalog();
  const storage = options.storage ?? new MapStorage();
  const flow = new EndgameFlowModel({
    loadCatalog: async () => catalog,
    storage,
    now: () => 1000,
    adapterFactory: options.adapterFactory,
  });
  await flow.load();
  return { flow, catalog, storage };
}

describe('F6 endgame list and challenge flow', () => {
  it('shows an explicit loading state before exposing all 20 B10 levels', async () => {
    const pending = deferred<EndgameCatalog>();
    const flow = new EndgameFlowModel({
      loadCatalog: () => pending.promise,
      storage: new MapStorage(),
      now: () => 1,
    });

    expect(flow.state.phase).toBe('loading');
    expect(flow.state.levels).toEqual([]);
    const loading = flow.load();
    expect(flow.state.phase).toBe('loading');

    pending.resolve(defaultEndgameCatalog());
    await loading;

    expect(flow.state.phase).toBe('ready');
    expect(flow.state.levels).toHaveLength(20);
    expect(flow.state.levels[0]).toMatchObject({ id: 'level-01', ordinal: 1, cleared: false });
    expect(flow.state.selectedLevelId).toBe('level-01');
  });

  it('selects a level and starts it through CoreGameAdapter and the canonical GameSession', async () => {
    const catalog = defaultEndgameCatalog();
    const engine = new FakeRuleEngine();
    const session = new FakeGameSession(engine, { endgames: catalog, now: () => 10 });
    const start = vi.spyOn(session, 'start');
    const adapter = createCoreGameAdapter({ engine, session, now: () => 10 });
    const flow = new EndgameFlowModel({
      loadCatalog: async () => catalog,
      storage: new MapStorage(),
      adapterFactory: () => adapter,
      now: () => 10,
    });
    await flow.load();

    expect(flow.state.phase).toBe('ready');
    expect(flow.selectLevel('missing-level')).toBe(false);
    expect(flow.selectLevel('level-02')).toBe(true);
    expect(flow.startSelected()).toBe(true);

    const level = catalog.get('level-02');
    if (level === null) {
      throw new Error('level-02 missing');
    }
    expect(flow.state.phase).toBe('playing');
    expect(start).toHaveBeenLastCalledWith({
      mode: 'endgame',
      level: 2,
      endgameId: 'level-02',
    });
    expect(session.currentEndgameId()).toBe('level-02');
    expect(flow.hud?.adapter).toBe(adapter);
    expect(flow.hud?.state.position.fen).toBe(level.fen);
  });

  it('persists a successful clear across app recreation without touching unrelated keys', async () => {
    const catalog = defaultEndgameCatalog();
    const storage = new MapStorage();
    const unrelatedSettings = '{"sound":false,"theme":"classic"}';
    const unrelatedSave = '{"format":"xq-saves","version":1,"records":[]}';
    storage.setItem('xiangqi.settings.v1', unrelatedSettings);
    storage.setItem('xiangqi.saves.v1', unrelatedSave);

    const adapterFactory = (loaded: EndgameCatalog) =>
      createCoreGameAdapter({
        engine: new FakeRuleEngine(),
        session: new WinningSession(loaded),
        now: () => 500,
      });
    const first = await loadedFlow({ catalog, storage, adapterFactory });
    expect(first.flow.selectLevel('level-01')).toBe(true);
    expect(first.flow.startSelected()).toBe(true);
    const move = first.flow.hud?.legalMoves()[0];
    if (move === undefined) {
      throw new Error('level-01 has no legal move');
    }
    expect(first.flow.hud?.playMove(move).ok).toBe(true);
    expect(first.flow.state.phase).toBe('cleared');
    expect(first.flow.state.clearedLevelIds).toContain('level-01');
    expect(first.flow.state.persistenceError).toBeNull();
    expect(storage.getItem('xiangqi.settings.v1')).toBe(unrelatedSettings);
    expect(storage.getItem('xiangqi.saves.v1')).toBe(unrelatedSave);
    expect(storage.getItem(ENDGAME_PROGRESS_STORAGE_KEY)).toContain('level-01');

    const recreated = await loadedFlow({ catalog, storage, adapterFactory });
    expect(recreated.flow.state.clearedLevelIds).toContain('level-01');
    expect(recreated.flow.state.levels.find((level) => level.id === 'level-01')?.cleared).toBe(true);
  });

  it('keeps a failed challenge failed until an explicit restart resets the canonical session', async () => {
    const { flow, catalog } = await loadedFlow();
    const level = catalog.get('level-03');
    if (level === null) {
      throw new Error('level-03 missing');
    }
    expect(flow.selectLevel('level-03')).toBe(true);
    expect(flow.startSelected()).toBe(true);
    expect(flow.hud?.state.position.fen).toBe(level.fen);
    flow.hud?.resign();
    expect(flow.state.phase).toBe('challenge-failed');
    expect(flow.state.challengeResult).toEqual({ type: 'win', winner: 1, reason: 'resign' });

    expect(flow.restartChallenge()).toBe(true);
    expect(flow.state.phase).toBe('playing');
    expect(flow.hud?.state.position.fen).toBe(level.fen);
    expect(flow.hud?.state.moveCount).toBe(0);
    expect(flow.state.clearedLevelIds).toEqual([]);
  });

  it('reports malformed B10 config as invalid and exposes a retry action', async () => {
    const malformed = {
      version: 2,
      levels: DEFAULT_ENDGAME_CONFIG.levels,
    } as unknown as EndgameCatalogConfig;
    const flow = new EndgameFlowModel({
      loadCatalog: createDefaultEndgameCatalogLoader(malformed),
      storage: new MapStorage(),
      now: () => 1,
    });

    await flow.load();
    expect(flow.state.phase).toBe('invalid');
    expect(flow.state.error).toMatchObject({ source: 'catalog', retryable: true });
    expect(flow.state.error?.message).toContain('残局配置无效');
    expect(flow.state.levels).toEqual([]);
  });

  it('shows empty catalog and transient load failure states, then retries successfully', async () => {
    const emptyFlow = new EndgameFlowModel({
      loadCatalog: async () => new EndgameCatalog([]),
      storage: new MapStorage(),
    });
    await emptyFlow.load();
    expect(emptyFlow.state.phase).toBe('empty');
    expect(emptyFlow.state.levels).toEqual([]);

    let calls = 0;
    const retryingFlow = new EndgameFlowModel({
      loadCatalog: async () => {
        calls += 1;
        if (calls === 1) {
          throw new Error('catalog I/O failed');
        }
        return defaultEndgameCatalog();
      },
      storage: new MapStorage(),
    });
    await retryingFlow.load();
    expect(retryingFlow.state.phase).toBe('load-failed');
    expect(retryingFlow.state.error?.message).toContain('catalog I/O failed');
    await retryingFlow.retry();
    expect(retryingFlow.state.phase).toBe('ready');
    expect(retryingFlow.state.levels).toHaveLength(20);
  });

  it('does not fabricate saved progress when the app-owned write fails', async () => {
    const catalog = defaultEndgameCatalog();
    const backup = new MapStorage();
    const failingStorage = {
      getItem(key: string): string | null {
        return backup.getItem(key);
      },
      setItem(): void {
        throw new Error('quota exceeded');
      },
      removeItem(key: string): void {
        backup.removeItem(key);
      },
    };
    const flow = new EndgameFlowModel({
      loadCatalog: async () => catalog,
      storage: failingStorage,
      adapterFactory: (loaded) =>
        createCoreGameAdapter({
          engine: new FakeRuleEngine(),
          session: new WinningSession(loaded),
          now: () => 1,
        }),
      now: () => 1,
    });
    await flow.load();
    expect(flow.selectLevel('level-01')).toBe(true);
    expect(flow.startSelected()).toBe(true);
    const move = flow.hud?.legalMoves()[0];
    if (move === undefined) {
      throw new Error('level-01 has no legal move');
    }
    expect(flow.hud?.playMove(move).ok).toBe(true);

    expect(flow.state.phase).toBe('cleared');
    expect(flow.state.persistenceError).toContain('quota exceeded');
    expect(flow.state.clearedLevelIds).not.toContain('level-01');
  });
  it('represents replay as unsupported and never opens navigation without a starting position', async () => {
    const { flow } = await loadedFlow();
    expect(flow.state.replay.supported).toBe(false);
    expect(flow.state.replay.reason).toContain('起始局面');
    expect(flow.selectLevel('level-01')).toBe(true);
    expect(flow.startSelected()).toBe(true);
    const move = flow.hud?.legalMoves()[0];
    if (move === undefined) {
      throw new Error('level-01 has no legal move');
    }
    expect(flow.hud?.playMove(move).ok).toBe(true);
    const save = flow.hud?.adapter.snapshot();
    if (save === undefined) {
      throw new Error('active HUD did not produce a save');
    }
    expect(save.moves).toHaveLength(1);
    expect('startPosition' in save).toBe(false);
    const navigate = vi.fn((_save: SaveGame) => undefined);

    expect(flow.openReplay(save, navigate)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});
