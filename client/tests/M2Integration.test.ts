import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { Position } from '../assets/scripts/core/types';
import { defaultEndgameCatalog } from '../assets/scripts/data/endgames';
import { MemoryKeyValueStorage } from '../assets/scripts/ui/shell/AppSettingsModel';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { EndgameFlowModel } from '../assets/scripts/ui/shell/EndgameFlowModel';
import { FrontendAppModel } from '../assets/scripts/ui/shell/FrontendAppModel';
import { ReplayTimelineModel } from '../assets/scripts/ui/shell/ReplayTimelineModel';
import { F5_THIRTY_PLY_MOVES } from './fixtures/f5-thirty-ply-game';

function positionKey(position: Position): string {
  return position.pieces
    .map((piece) => `${piece.id}:${piece.side}:${piece.kind}:${piece.sq}`)
    .sort()
    .join('|');
}

describe('M2 final frontend integration', () => {
  it('routes the F4 menu to every integrated mode and carries dependency state', () => {
    const adapter = createCoreGameAdapter({ engine: new FakeRuleEngine() });
    const app = new FrontendAppModel(adapter, { storage: new MemoryKeyValueStorage(), now: () => 1 });

    expect(app.state.modes.map((entry) => entry.id)).toEqual(['pve', 'endgame', 'replay']);
    expect(app.state.modes.every((entry) => entry.available)).toBe(true);

    for (const mode of ['pve', 'endgame', 'replay'] as const) {
      app.enterMode(mode);
      expect(app.route).toBe(mode);
    }

    app.setModeCapabilities({
      replay: { available: false, dependency: 'SaveGame start Position gap' },
    });
    expect(app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: false,
      dependency: 'SaveGame start Position gap',
    });

    app.settings.setAiDifficulty(5);
    expect(app.state.settings.aiDifficulty).toBe(5);
  });

  it('uses one adapter and HUD for a PvE move and a real B10 endgame start', async () => {
    const catalog = defaultEndgameCatalog();
    const engine = new FakeRuleEngine();
    const adapter = createCoreGameAdapter({
      engine,
      endgames: catalog,
      now: () => 100,
    });
    const storage = new MemoryKeyValueStorage();
    const app = new FrontendAppModel(adapter, { storage, now: () => 100 });
    const flow = new EndgameFlowModel({
      loadCatalog: async () => catalog,
      storage,
      hud: app.hud,
      adapterFactory: () => adapter,
      now: () => 100,
    });
    await flow.load();

    app.settings.setAiDifficulty(4);
    app.enterMode('pve');
    expect(app.hud.adapter).toBe(adapter);
    expect(app.hud.playMove({ from: 64, to: 46 }).ok).toBe(true);
    expect(adapter.snapshot().moves).toHaveLength(1);
    expect(app.hud.state.position.fen).toBe(adapter.snapshot().position.fen);

    expect(flow.hud).toBe(app.hud);
    expect(flow.hud?.adapter).toBe(adapter);
    app.enterMode('endgame');
    expect(flow.selectLevel('level-02')).toBe(true);
    expect(flow.startSelected()).toBe(true);

    const level = catalog.get('level-02');
    if (level === null) {
      throw new Error('level-02 missing');
    }
    expect(flow.state.phase).toBe('playing');
    expect(adapter.snapshot().mode).toBe('endgame');
    expect(app.hud.state.position.fen).toBe(level.fen);
    expect(flow.state.replay.supported).toBe(false);
    expect(flow.state.replay.reason).toContain('Position');

    const save = adapter.snapshot();
    expect('startPosition' in save).toBe(false);
    let navigated = false;
    expect(
      flow.openReplay(save, () => {
        navigated = true;
      }),
    ).toBe(false);
    expect(navigated).toBe(false);
    flow.dispose();
  });

  it('replays a real 30-ply PvE sequence through the same post-F6 adapter', async () => {
    const catalog = defaultEndgameCatalog();
    const engine = new FakeRuleEngine();
    const adapter = createCoreGameAdapter({ engine, endgames: catalog, now: () => 200 });
    const storage = new MemoryKeyValueStorage();
    const app = new FrontendAppModel(adapter, { storage, now: () => 200 });
    const flow = new EndgameFlowModel({
      loadCatalog: async () => catalog,
      storage,
      hud: app.hud,
      adapterFactory: () => adapter,
      now: () => 200,
    });
    await flow.load();

    app.enterMode('pve');
    const livePositions: Position[] = [adapter.snapshot().position];
    for (const move of F5_THIRTY_PLY_MOVES) {
      expect(app.hud.playMove(move).ok).toBe(true);
      livePositions.push(adapter.snapshot().position);
    }
    const recording = adapter.snapshot();
    expect(recording.moves).toHaveLength(30);
    expect(livePositions).toHaveLength(31);

    const replay = new ReplayTimelineModel(recording, adapter);
    expect(replay.total).toBe(30);
    for (let step = 0; step <= 30; step += 1) {
      expect(replay.state.step).toBe(step);
      expect(positionKey(replay.state.position)).toBe(positionKey(livePositions[step]));
      expect(replay.state.position.fen).toBe(livePositions[step].fen);
      if (step < 30) {
        expect(replay.next()).toBe(true);
      }
    }
    expect(replay.next()).toBe(false);
    expect(replay.first()).toBe(true);
    expect(replay.state.step).toBe(0);
    expect(replay.last()).toBe(true);
    expect(replay.state.step).toBe(30);
    expect(adapter.snapshot().moves).toHaveLength(30);
    flow.dispose();
  });
});
