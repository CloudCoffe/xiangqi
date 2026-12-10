import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Node as CocosNode } from 'cc';

vi.mock('cc', async () => await import('./fixtures/fake-cocos'));

import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { AiEngine, AiOptions, Move, Position } from '../assets/scripts/core/types';
import { defaultEndgameCatalog } from '../assets/scripts/data/endgames';
import {
  DEFAULT_SAVE_STORAGE_KEY,
  DurableSaveStore,
} from '../assets/scripts/data/save-store';
import { GameShell } from '../assets/scripts/ui/GameShell';
import { MemoryKeyValueStorage } from '../assets/scripts/ui/shell/AppSettingsModel';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { Node, resetFakeCocosStats } from './fixtures/fake-cocos';

class FixedBlackAi implements AiEngine {
  async init(): Promise<void> {
    return;
  }

  async bestMove(_position: Position, _options: AiOptions): Promise<Move> {
    return { from: 6, to: 26 };
  }

  dispose(): void {}
}

class RejectReplayClearStorage extends MemoryKeyValueStorage {
  rejectReplayClear = true;

  override removeItem(key: string): void {
    if (this.rejectReplayClear && key === DEFAULT_SAVE_STORAGE_KEY) {
      throw new Error('replay storage unavailable');
    }
    super.removeItem(key);
  }
}

function createShell(storage: MemoryKeyValueStorage): GameShell {
  const adapter = createCoreGameAdapter({
    engine: new FakeRuleEngine(),
    endgames: defaultEndgameCatalog(),
    now: () => 100,
  });
  return new GameShell(
    new Node('Canvas') as unknown as CocosNode,
    adapter,
    storage,
    { ai: new FixedBlackAi(), aiMinThinkMs: 0 },
  );
}

async function saveTwoMoveReplay(shell: GameShell, storage: MemoryKeyValueStorage) {
  expect(shell.app.enterMode('pve')).toBe(true);
  expect(shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  expect(shell.hud.state.moveCount).toBe(2);
  expect(shell.playMove({ from: 46, to: 52 }).ok).toBe(true);
  const record = new DurableSaveStore({ storage, now: () => 100 }).latest();
  if (record === null) {
    throw new Error('expected a persisted two-move replay');
  }
  return record;
}

function findNode(root: CocosNode, name: string): CocosNode | null {
  const node = root as unknown as { children: CocosNode[] };
  if ((root as unknown as { name: string }).name === name) {
    return root;
  }
  for (const child of node.children) {
    const found = findNode(child, name);
    if (found !== null) {
      return found;
    }
  }
  return null;
}

describe('clear-data replay invalidation', () => {
  beforeEach(() => resetFakeCocosStats());

  it('clears persistent and in-memory replay state and keeps it cleared after restart', async () => {
    const storage = new MemoryKeyValueStorage();
    const shell = createShell(storage);
    const oldRecord = await saveTwoMoveReplay(shell, storage);

    expect(shell.app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: true,
      dependency: null,
    });
    expect(shell.loadReplay(oldRecord.id)).not.toBeNull();

    shell.app.openSettings();
    shell.app.settings.requestClearData();
    expect(shell.app.settings.confirmClearData()).toBe(true);

    expect(storage.getItem(DEFAULT_SAVE_STORAGE_KEY)).toBeNull();
    expect(new DurableSaveStore({ storage, now: () => 100 }).load(oldRecord.id)).toBeNull();
    expect(shell.loadReplay(oldRecord.id)).toBeNull();
    expect(shell.openReplay(oldRecord)).toBeNull();
    expect(shell.app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: false,
      dependency: expect.any(String),
    });

    shell.app.backToMenu();
    const replayCard = findNode(shell.root, 'Mode_replay');
    if (replayCard === null) {
      throw new Error('replay menu button missing');
    }
    (replayCard as unknown as { emit(type: string): void }).emit('touch-end');
    expect(shell.app.route).toBe('menu');
    shell.dispose();

    const restarted = createShell(storage);
    expect(restarted.app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: false,
      dependency: expect.any(String),
    });
    expect(restarted.loadReplay(oldRecord.id)).toBeNull();
    expect(new DurableSaveStore({ storage, now: () => 100 }).load(oldRecord.id)).toBeNull();
    restarted.dispose();
  });

  it('preserves the old save and replay UI when clear storage fails', async () => {
    const storage = new RejectReplayClearStorage();
    const shell = createShell(storage);
    const oldRecord = await saveTwoMoveReplay(shell, storage);
    shell.app.settings.setSoundEnabled(false);

    shell.app.openSettings();
    shell.app.settings.requestClearData();
    expect(shell.app.settings.confirmClearData()).toBe(false);

    expect(shell.app.settings.state.clearConfirmationPending).toBe(true);
    expect(shell.app.settings.state.soundEnabled).toBe(false);
    expect(shell.app.state.modes.find((entry) => entry.id === 'replay')).toMatchObject({
      available: true,
      dependency: null,
    });
    expect(shell.loadReplay(oldRecord.id)).not.toBeNull();
    expect(new DurableSaveStore({ storage, now: () => 100 }).load(oldRecord.id)).not.toBeNull();
    expect(storage.getItem(DEFAULT_SAVE_STORAGE_KEY)).not.toBeNull();
    shell.dispose();
  });
});
