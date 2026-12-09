import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Node as CocosNode } from 'cc';

vi.mock('cc', async () => await import('./fixtures/fake-cocos'));

import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { AiEngine, AiOptions, Move, Position } from '../assets/scripts/core/types';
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

async function settle(): Promise<void> {
  for (let index = 0; index < 4; index += 1) {
    await Promise.resolve();
  }
}

function setup(level: AiDifficulty = 3) {
  const storage = new MemoryKeyValueStorage();
  const adapter = createCoreGameAdapter({ engine: new FakeRuleEngine(), now: () => 0 });
  const ai = new DeferredAi();
  const shell = new GameShell(
    new Node('Canvas') as unknown as CocosNode,
    adapter,
    storage,
    { ai },
  );
  shell.app.settings.setAiDifficulty(level);
  expect(shell.app.enterMode('pve')).toBe(true);
  return { storage, adapter, ai, shell };
}

describe('GameShell AI turn integration', () => {
  beforeEach(() => resetFakeCocosStats());

  it('locks the board and shows the selected difficulty while AI is thinking', async () => {
    const harness = setup(4);
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);

    expect(harness.ai.calls).toHaveLength(1);
    expect(harness.ai.calls[0].options.level).toBe(4);
    expect(harness.shell.aiTurn.state.thinking).toBe(true);
    expect(harness.shell.board.interactionEnabled).toBe(false);
    expect(harness.shell.subtitleText).toContain('AI 思考中');
    expect(harness.shell.subtitleText).toContain(AI_DIFFICULTY_LABELS[4]);

    const savedDuringThinking = new DurableSaveStore({ storage: harness.storage }).latest();
    expect(savedDuringThinking?.moves).toEqual([{ from: 64, to: 46 }]);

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
    harness.ai.resolveNext({ from: 6, to: 26 });
    await settle();

    expect(harness.shell.playMove({ from: 46, to: 52 }).ok).toBe(true);
    expect(harness.shell.aiTurn.state.thinking).toBe(true);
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

  it('shows a recoverable failure state, unlocks the board, and retries through the shell', async () => {
    const harness = setup(2);
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    harness.ai.rejectNext(new Error('transport closed'));
    await settle();

    expect(harness.shell.aiTurn.state.thinking).toBe(false);
    expect(harness.shell.subtitleText).toContain('AI 走棋失败');
    expect(harness.shell.board.interactionEnabled).toBe(true);

    harness.shell.aiTurn.retry();
    expect(harness.shell.board.interactionEnabled).toBe(false);
    harness.ai.resolveNext(harness.shell.hud.legalMoves()[0]);
    await settle();

    expect(harness.shell.aiTurn.state.error).toBeNull();
    expect(harness.shell.hud.state.moveCount).toBe(2);
    expect(harness.shell.board.interactionEnabled).toBe(true);
    harness.shell.dispose();
  });

  it('invalidates on dispose and releases the injected AI engine', async () => {
    const harness = setup();
    expect(harness.shell.playMove({ from: 64, to: 46 }).ok).toBe(true);
    const staleMove = harness.shell.hud.legalMoves()[0];

    harness.shell.dispose();
    expect(harness.ai.dispose).toHaveBeenCalledTimes(1);
    harness.ai.resolveNext(staleMove);
    await settle();

    expect(harness.shell.hud.state.moveCount).toBe(1);
  });
});