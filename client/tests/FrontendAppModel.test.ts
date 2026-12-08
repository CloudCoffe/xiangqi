import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import {
  GAME_MODE_ENTRIES,
  FrontendAppModel,
} from '../assets/scripts/ui/shell/FrontendAppModel';
import { MemoryKeyValueStorage } from '../assets/scripts/ui/shell/AppSettingsModel';

function setup() {
  const engine = new FakeRuleEngine();
  const storage = new MemoryKeyValueStorage();
  const adapter = createCoreGameAdapter({ engine, now: () => 1000 });
  const app = new FrontendAppModel(adapter, { storage, now: () => 1000 });
  return { engine, storage, adapter, app };
}

describe('F4 main menu and mode navigation', () => {
  it('starts at the menu and navigates into and back out of all three entries', () => {
    const { app } = setup();
    expect(app.route).toBe('menu');
    expect(GAME_MODE_ENTRIES.map((entry) => entry.id)).toEqual(['pve', 'endgame', 'replay']);

    for (const mode of ['pve', 'endgame', 'replay'] as const) {
      app.enterMode(mode);
      expect(app.route).toBe(mode);
      app.backToMenu();
      expect(app.route).toBe('menu');
    }

    const endgame = app.state.modes.find((entry) => entry.id === 'endgame');
    const replay = app.state.modes.find((entry) => entry.id === 'replay');
    expect(endgame?.available).toBe(true);
    expect(endgame?.dependency).toBeNull();
    expect(replay?.available).toBe(true);
    expect(replay?.dependency).toBeNull();
  });

  it('keeps F5/F6 entries gated by current dependency state', () => {
    const { app } = setup();
    app.setModeCapabilities({
      endgame: { available: false, dependency: 'catalog loading' },
      replay: { available: false, dependency: 'record required' },
    });

    expect(app.state.modes.find((entry) => entry.id === 'endgame')).toMatchObject({
      available: false,
      dependency: 'catalog loading',
    });
    expect(app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: false,
      dependency: 'record required',
    });
  });

  it('renders the persisted difficulty into the PvE entry description', () => {
    const { app } = setup();
    app.settings.setAiDifficulty(5);
    const pve = app.state.modes.find((entry) => entry.id === 'pve');
    expect(pve?.description).toContain('大师');
  });

  it('navigates into settings and back without changing the menu route contract', () => {
    const { app } = setup();
    app.openSettings();
    expect(app.route).toBe('settings');
    app.backToMenu();
    expect(app.route).toBe('menu');
  });

  it('restores sound, orientation and difficulty into a recreated app shell', () => {
    const { storage, app } = setup();
    app.settings.setSoundEnabled(false);
    app.settings.setBoardFlipped(true);
    app.settings.setAiDifficulty(4);

    const recreated = new FrontendAppModel(
      createCoreGameAdapter({ engine: new FakeRuleEngine(), now: () => 1000 }),
      { storage, now: () => 1000 },
    );
    expect(recreated.state.settings).toEqual({
      soundEnabled: false,
      boardFlipped: true,
      aiDifficulty: 4,
      clearConfirmationPending: false,
    });
  });

  it('starts the canonical PvE session with persisted difficulty and one authority for moves', () => {
    const { app, adapter, engine } = setup();
    app.settings.setAiDifficulty(5);
    app.enterMode('pve');

    expect(app.route).toBe('pve');
    expect(adapter.snapshot().mode).toBe('pve');
    expect(adapter.snapshot().level).toBe(5);
    expect(app.hud.state.moveCount).toBe(0);

    const before = adapter.snapshot().position;
    const outcome = app.hud.playMove({ from: 64, to: 46 });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      throw new Error('expected canonical first move to be accepted');
    }

    const canonical = adapter.snapshot();
    expect(canonical.moves).toEqual([{ from: 64, to: 46 }]);
    expect(canonical.position).toEqual(app.hud.state.position);
    expect(canonical.position).toEqual(engine.apply(before, { from: 64, to: 46 }));
    expect(app.hud.state.moveCount).toBe(1);
    expect(app.hud.state.moves[0].move).toEqual({ from: 64, to: 46 });
    expect(app.hud.state.position.fen).toBe(canonical.position.fen);
  });

  it('keeps the canonical session untouched for an illegal move', () => {
    const { app, adapter } = setup();
    app.enterMode('pve');
    const before = adapter.snapshot();

    expect(app.hud.playMove({ from: 0, to: 1 }).ok).toBe(false);
    const after = adapter.snapshot();
    expect(after.position).toEqual(before.position);
    expect(after.moves).toEqual(before.moves);
    expect(app.hud.state.moveCount).toBe(0);
  });
});
