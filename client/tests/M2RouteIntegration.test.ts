import { describe, expect, it } from 'vitest';
import type { SaveGame } from '../assets/scripts/core/types';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { defaultEndgameCatalog } from '../assets/scripts/data/endgames';
import { DurableSaveStore } from '../assets/scripts/data/save-store';
import { MemoryKeyValueStorage } from '../assets/scripts/ui/shell/AppSettingsModel';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { EndgameFlowModel } from '../assets/scripts/ui/shell/EndgameFlowModel';
import { FrontendAppModel } from '../assets/scripts/ui/shell/FrontendAppModel';
import { ReplayTimelineModel } from '../assets/scripts/ui/shell/ReplayTimelineModel';
import {
  inspectReplaySave,
  REPLAY_ENDGAME_REASON,
  REPLAY_IMPORTED_REASON,
  REPLAY_NO_SAVE_REASON,
  resolveReplaySave,
} from '../assets/scripts/ui/shell/ReplaySaveSource';
import { F5_THIRTY_PLY_MOVES } from './fixtures/f5-thirty-ply-game';

describe('M2 F4 -> F6/F5 production route integration', () => {
  it('gates replay without a save, starts a real endgame, then replays a real PvE SaveGame', async () => {
    const catalog = defaultEndgameCatalog();
    const engine = new FakeRuleEngine();
    const adapter = createCoreGameAdapter({ engine, endgames: catalog, now: () => 500 });
    const storage = new MemoryKeyValueStorage();
    const saveStore = new DurableSaveStore({ storage, now: () => 500 });
    const app = new FrontendAppModel(adapter, {
      storage,
      now: () => 500,
      capabilities: {
        endgame: { available: false, dependency: '正在加载 B10 残局目录' },
        replay: { available: false, dependency: REPLAY_NO_SAVE_REASON },
      },
    });
    const flow = new EndgameFlowModel({
      loadCatalog: async () => catalog,
      storage,
      hud: app.hud,
      adapterFactory: () => adapter,
      now: () => 500,
    });
    await flow.load();

    expect(flow.state.levels).toHaveLength(20);
    expect(resolveReplaySave(saveStore, adapter)).toMatchObject({
      available: false,
      reason: REPLAY_NO_SAVE_REASON,
    });
    app.setModeCapabilities({
      endgame: { available: true, dependency: null },
      replay: {
        available: resolveReplaySave(saveStore, adapter).available,
        dependency: resolveReplaySave(saveStore, adapter).reason,
      },
    });

    expect(app.state.route).toBe('menu');
    expect(app.state.modes.find((entry) => entry.id === 'endgame')).toMatchObject({
      available: true,
      dependency: null,
    });
    expect(app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: false,
      dependency: REPLAY_NO_SAVE_REASON,
    });
    expect(app.state.modes.map((entry) => entry.description).join('\n')).not.toContain('尚未接入');
    expect(app.enterMode('replay')).toBe(false);
    expect(app.route).toBe('menu');

    expect(app.enterMode('endgame')).toBe(true);
    expect(app.route).toBe('endgame');
    expect(flow.selectLevel('level-02')).toBe(true);
    expect(flow.startSelected()).toBe(true);
    const level = catalog.get('level-02');
    if (level === null) {
      throw new Error('level-02 missing');
    }
    expect(flow.state.phase).toBe('playing');
    expect(adapter.snapshot().mode).toBe('endgame');
    expect(app.hud.state.position.fen).toBe(level.fen);

    const endgameSave = adapter.snapshot();
    expect(inspectReplaySave(endgameSave, adapter)).toMatchObject({
      available: false,
      reason: REPLAY_ENDGAME_REASON,
    });
    const importedSave: SaveGame = { ...endgameSave, mode: 'replay' };
    expect(inspectReplaySave(importedSave, adapter)).toMatchObject({
      available: false,
      reason: REPLAY_IMPORTED_REASON,
    });

    app.backToMenu();
    expect(app.enterMode('pve')).toBe(true);
    for (const move of F5_THIRTY_PLY_MOVES.slice(0, 4)) {
      expect(app.hud.playMove(move).ok).toBe(true);
      expect(saveStore.save(adapter.snapshot())).toBe(true);
    }

    const replaySave = resolveReplaySave(saveStore, adapter).save;
    const replayAvailability = inspectReplaySave(replaySave, adapter);
    expect(replayAvailability).toMatchObject({ available: true, reason: null });
    expect(replaySave?.mode).toBe('pve');
    expect(replaySave?.moves).toHaveLength(4);
    app.setModeCapabilities({
      replay: {
        available: replayAvailability.available,
        dependency: replayAvailability.reason,
      },
    });
    app.backToMenu();

    expect(app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: true,
      dependency: null,
    });
    expect(app.enterMode('replay')).toBe(true);
    expect(app.route).toBe('replay');

    if (replaySave === null) {
      throw new Error('expected a persisted replay SaveGame');
    }
    const replay = new ReplayTimelineModel(replaySave, adapter);
    expect(replay.total).toBe(4);
    expect(replay.state.step).toBe(0);
    expect(replay.next()).toBe(true);
    expect(replay.state.step).toBe(1);
    expect(replay.previous()).toBe(true);
    expect(replay.state.step).toBe(0);
    expect(replay.last()).toBe(true);
    expect(replay.state.step).toBe(4);
    expect(replay.first()).toBe(true);
    expect(replay.state.step).toBe(0);
    expect(replay.state.position.fen).toBe(engine.initial().fen);

    flow.dispose();
  });
});