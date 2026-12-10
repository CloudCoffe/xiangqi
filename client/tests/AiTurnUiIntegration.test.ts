import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Node as CocosNode } from 'cc';

vi.mock('cc', async () => await import('./fixtures/fake-cocos'));

import { SimpleAi } from '../assets/scripts/ai/simple-ai';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { AiEngine, AiOptions, Move, Position } from '../assets/scripts/core/types';
import { defaultEndgameCatalog } from '../assets/scripts/data/endgames';
import { DurableSaveStore } from '../assets/scripts/data/save-store';
import { GameShell } from '../assets/scripts/ui/GameShell';
import {
  AI_DIFFICULTY_LABELS,
  MemoryKeyValueStorage,
  type AiDifficulty,
} from '../assets/scripts/ui/shell/AppSettingsModel';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { Node, resetFakeCocosStats } from './fixtures/fake-cocos';

interface PendingMove {
  readonly resolve: (move: Move) => void;
  readonly reject: (error: unknown) => void;
}

class DeferredAi implements AiEngine {
  readonly calls: Array<{ readonly position: Position; readonly options: AiOptions }> = [];
  readonly dispose = vi.fn();
  private readonly pending: PendingMove[] = [];

  async init(): Promise<void> {
    return;
  }

  bestMove(position: Position, options: AiOptions): Promise<Move> {
    this.calls.push({ position, options });
    return new Promise<Move>((resolve, reject) => {
      this.pending.push({ resolve, reject });
    });
  }

  resolveNext(move: Move): void {
    const pending = this.pending.shift();
    if (pending === undefined) {
      throw new Error('no pending AI move');
    }
    pending.resolve(move);
  }

  rejectNext(error: unknown): void {
    const pending = this.pending.shift();
    if (pending === undefined) {
      throw new Error('no pending AI move');
    }
    pending.reject(error);
  }
}

async function nextTask(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

async function settle(): Promise<void> {
  await nextTask();
  for (let index = 0; index < 4; index += 1) {
    await Promise.resolve();
  }
}

function setup(level: AiDifficulty = 3, aiMinThinkMs = 0) {
  const storage = new MemoryKeyValueStorage();
  const adapter = createCoreGameAdapter({
    engine: new FakeRuleEngine(),
    endgames: defaultEndgameCatalog(),
    now: () => 0,
  });
  const ai = new DeferredAi();
  const shell = new GameShell(
    new Node('Canvas') as unknown as CocosNode,
    adapter,
    storage,
    { ai, aiMinThinkMs },
  );
  shell.app.settings.setAiDifficulty(level);
  expect(shell.app.enterMode('pve')).toBe(true);
  return { storage, adapter, ai, shell };
}

describe('GameShell AI turn integration', () => {
  beforeEach(() => resetFakeCocosStats());

  it('locks the board and shows the selected difficulty before AI starts', async () => {
    const harness = setup(4, 40);
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);

    expect(harness.shell.aiTurn.state.thinking).toBe(true);
    expect(harness.shell.board.interactionEnabled).toBe(false);
    expect(harness.shell.subtitleText).toContain('AI 思考中');
    expect(harness.shell.subtitleText).toContain(AI_DIFFICULTY_LABELS[4]);
    expect(harness.ai.calls).toHaveLength(0);

    const savedDuringThinking = new DurableSaveStore({ storage: harness.storage }).latest();
    expect(savedDuringThinking?.moves).toEqual([{ from: 64, to: 46 }]);

    await new Promise<void>((resolve) => setTimeout(resolve, 55));
    expect(harness.ai.calls).toHaveLength(1);
    expect(harness.ai.calls[0].options.level).toBe(4);
    harness.ai.resolveNext(harness.shell.hud.legalMoves()[0]);
    await settle();

    expect(harness.shell.hud.state.moveCount).toBe(2);
    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    expect(harness.shell.board.interactionEnabled).toBe(true);
    expect(harness.shell.subtitleText).toContain(AI_DIFFICULTY_LABELS[4]);
    expect(harness.shell.subtitleText).not.toContain('AI 思考中');

    const savedAfterAi = new DurableSaveStore({ storage: harness.storage }).latest();
    expect(savedAfterAi?.moves).toHaveLength(2);
    harness.shell.dispose();
  });

  it('cancels an in-flight request through the real HUD undo command', async () => {
    const harness = setup();
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    await nextTask();
    harness.ai.resolveNext({ from: 6, to: 26 });
    await settle();

    expect(harness.shell.playMove({ from: 46, to: 52 }).ok).toBe(true);
    expect(harness.shell.aiTurn.state.thinking).toBe(true);
    await nextTask();
    expect(harness.shell.executeGameCommand('undo-three')).toBe(true);
    expect(harness.shell.hud.state.moveCount).toBe(0);

    harness.ai.resolveNext({ from: 0, to: 9 });
    await settle();

    expect(harness.shell.hud.state.moveCount).toBe(0);
    expect(harness.shell.adapter.snapshot().moves).toEqual([]);
    expect(harness.shell.board.interactionEnabled).toBe(true);
    harness.shell.dispose();
  });

  it('cancels an in-flight request through the real HUD restart command', async () => {
    const harness = setup();
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    await nextTask();
    const staleMove = harness.shell.hud.legalMoves()[0];

    expect(harness.shell.executeGameCommand('restart')).toBe(true);
    harness.ai.resolveNext(staleMove);
    await settle();

    expect(harness.shell.hud.state.moveCount).toBe(0);
    expect(harness.shell.adapter.snapshot().moves).toEqual([]);
    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    harness.shell.dispose();
  });

  it('cancels on return to the menu and ignores the stale result', async () => {
    const harness = setup();
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    await nextTask();
    const staleMove = harness.shell.hud.legalMoves()[0];

    harness.shell.app.backToMenu();
    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    harness.ai.resolveNext(staleMove);
    await settle();

    expect(harness.shell.app.route).toBe('menu');
    expect(harness.shell.hud.state.moveCount).toBe(1);
    expect(harness.shell.board.interactionEnabled).toBe(false);
    harness.shell.dispose();
  });

  it('does not start PvE AI from an endgame decline-draw command', async () => {
    const harness = setup();
    harness.shell.app.backToMenu();
    await vi.waitFor(
      () => {
        const endgame = harness.shell.app.state.modes.find((entry) => entry.id === 'endgame');
        expect(endgame?.available).toBe(true);
      },
      { timeout: 1_000, interval: 10 },
    );

    expect(harness.shell.app.enterMode('endgame')).toBe(true);
    expect(harness.shell.flow.selectLevel('level-01')).toBe(true);
    expect(harness.shell.flow.startSelected()).toBe(true);
    expect(harness.shell.app.route).toBe('endgame');

    const redMove = harness.shell.hud.legalMoves()[0];
    expect(redMove).toBeDefined();
    if (redMove === undefined) {
      throw new Error('level-01 has no legal Red move');
    }
    expect(harness.shell.playMove(redMove).ok).toBe(true);
    expect(harness.shell.hud.state.sideToMove).toBe(1);

    const beforeDecline = harness.shell.hud.state;
    expect(harness.shell.executeGameCommand('offer-draw')).toBe(true);
    expect(harness.shell.executeGameCommand('decline-draw')).toBe(true);
    await nextTask();

    expect(harness.ai.calls).toHaveLength(0);
    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    expect(harness.shell.app.route).toBe('endgame');
    expect(harness.shell.hud.state.position.fen).toBe(beforeDecline.position.fen);
    expect(harness.shell.hud.state.moveCount).toBe(beforeDecline.moveCount);
    expect(harness.shell.board.interactionEnabled).toBe(true);
    harness.shell.dispose();
  });

  it('keeps the board locked after AI failure until restart recovers it', async () => {
    const harness = setup(2);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    await nextTask();
    harness.ai.rejectNext(new Error('transport closed'));
    await settle();

    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    expect(harness.shell.aiTurn.state.error).toContain('transport closed');
    expect(harness.shell.subtitleText).toContain('AI 走棋失败');
    expect(harness.shell.board.interactionEnabled).toBe(false);
    expect(harness.ai.calls).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith('[AiTurnController] transport closed');

    expect(harness.shell.executeGameCommand('restart')).toBe(true);
    expect(harness.shell.aiTurn.state.error).toBeNull();
    expect(harness.shell.board.interactionEnabled).toBe(true);
    expect(harness.shell.hud.state.moveCount).toBe(0);
    expect(harness.ai.calls).toHaveLength(1);
    harness.shell.dispose();
    warn.mockRestore();
  });

  it('invalidates on dispose and releases the injected AI engine', async () => {
    const harness = setup();
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    await nextTask();
    const staleMove = harness.shell.hud.legalMoves()[0];

    harness.shell.dispose();
    expect(harness.ai.dispose).toHaveBeenCalledTimes(1);
    harness.ai.resolveNext(staleMove);
    await settle();

    expect(harness.shell.hud.state.moveCount).toBe(1);
  });

  it('plays a real level-1 SimpleAi fallback through the GameShell session path', async () => {
    const storage = new MemoryKeyValueStorage();
    const adapter = createCoreGameAdapter({ engine: new FakeRuleEngine(), now: () => 0 });
    const ai = new SimpleAi(new FakeRuleEngine(), { random: () => 0.5 });
    const shell = new GameShell(
      new Node('Canvas') as unknown as CocosNode,
      adapter,
      storage,
      { ai },
    );
    shell.app.settings.setAiDifficulty(1);
    expect(shell.app.enterMode('pve')).toBe(true);

    const startedAt = performance.now();
    expect(shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    expect(shell.aiTurn.state.thinking).toBe(true);
    expect(shell.board.interactionEnabled).toBe(false);

    await vi.waitFor(
      () => {
        expect(shell.hud.state.moveCount).toBe(2);
      },
      { timeout: 1_200, interval: 10 },
    );
    const elapsedMs = performance.now() - startedAt;

    const snapshot = adapter.snapshot();
    expect(snapshot.moves).toHaveLength(2);
    expect(shell.hud.state.moves[1]?.side).toBe(1);
    expect(shell.hud.state.position.fen).toBe(snapshot.position.fen);
    expect(ai.processId).toBeNull();
    expect(elapsedMs).toBeLessThan(900);

    shell.dispose();
    await ai.whenClosed();
  });
});
