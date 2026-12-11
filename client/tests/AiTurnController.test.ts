import { describe, expect, it, vi } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { AiEngine, AiOptions, Move, Position } from '../assets/scripts/core/types';
import {
  AI_TURN_MAX_TIME_MS,
  AI_TURN_MIN_THINK_MS,
  AiTurnController,
  type AiTurnLevel,
} from '../assets/scripts/ui/shell/AiTurnController';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { GameHudModel } from '../assets/scripts/ui/shell/GameHudModel';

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

function setup(initialLevel: AiTurnLevel = 3, requestedTimeMs = 77, minThinkMs = 0) {
  const engine = new FakeRuleEngine();
  const adapter = createCoreGameAdapter({ engine, now: () => 0 });
  const hud = new GameHudModel(adapter, { autoStart: false, now: () => 0 });
  hud.start({ mode: 'pve', level: initialLevel });
  const ai = new DeferredAi();
  const logger = { warn: vi.fn() };
  const level = { value: initialLevel };
  const onMoveCommitted = vi.fn();
  const controller = new AiTurnController({
    hud,
    ai,
    level: () => level.value,
    timeMs: () => requestedTimeMs,
    minThinkMs,
    logger,
    onMoveCommitted,
  });
  return { engine, adapter, hud, ai, logger, level, onMoveCommitted, controller };
}

function firstHumanMove(hud: GameHudModel) {
  const outcome = hud.playMove({ from: 64, to: 46 });
  expect(outcome.ok).toBe(true);
  if (!outcome.ok) {
    throw new Error('expected human move to be accepted');
  }
  return outcome;
}

describe('AiTurnController', () => {
  it('keeps the thinking state visible before starting the AI reply', async () => {
    const harness = setup(3, 77, 40);
    const human = firstHumanMove(harness.hud);
    const aiMove = harness.hud.legalMoves()[0];

    expect(AI_TURN_MIN_THINK_MS).toBe(700);
    harness.controller.notifyHumanMove(human);
    expect(harness.controller.state.thinking).toBe(true);
    expect(harness.ai.calls).toHaveLength(0);

    await new Promise<void>((resolve) => setTimeout(resolve, 15));
    expect(harness.ai.calls).toHaveLength(0);

    await new Promise<void>((resolve) => setTimeout(resolve, 50));
    expect(harness.ai.calls).toHaveLength(1);
    harness.ai.resolveNext(aiMove);
    await settle();
    expect(harness.hud.state.moveCount).toBe(2);
  });

  it('publishes thinking before yielding, then plays one canonical Black move', async () => {
    const harness = setup(5, 77, 25);
    const human = firstHumanMove(harness.hud);
    const aiMove = harness.hud.legalMoves()[0];

    harness.controller.notifyHumanMove(human);
    expect(harness.controller.state.thinking).toBe(true);
    expect(harness.ai.calls).toHaveLength(0);

    await new Promise<void>((resolve) => setTimeout(resolve, 35));
    expect(harness.ai.calls).toHaveLength(1);
    expect(harness.ai.calls[0].options).toMatchObject({ level: 5, timeMs: 77 });

    harness.ai.resolveNext(aiMove);
    await settle();

    const canonical = harness.adapter.snapshot();
    expect(harness.controller.state).toMatchObject({
      thinking: false,
      error: null,
      lastMove: aiMove,
    });
    expect(harness.hud.state.moveCount).toBe(2);
    expect(canonical.moves).toEqual([{ from: 64, to: 46 }, aiMove]);
    expect(harness.hud.state.position.fen).toBe(canonical.position.fen);
    expect(harness.hud.state.moves[1].side).toBe(1);
    expect(harness.onMoveCommitted).toHaveBeenCalledTimes(1);
  });

  it('preserves the master-level search budget before calling SimpleAi', async () => {
    const harness = setup(5, 3_000);
    harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
    await nextTask();

    expect(harness.ai.calls).toHaveLength(1);
    expect(harness.ai.calls[0].options.timeMs).toBe(3_000);
    expect(AI_TURN_MAX_TIME_MS).toBeGreaterThanOrEqual(3_000);
  });

  it('ignores repeated notifications and never runs two requests for one Black turn', async () => {
    const harness = setup();
    const human = firstHumanMove(harness.hud);
    harness.controller.notifyHumanMove(human);
    harness.controller.notifyHumanMove(human);
    harness.controller.requestIfReady();
    await nextTask();

    expect(harness.ai.calls).toHaveLength(1);
    harness.ai.resolveNext(harness.hud.legalMoves()[0]);
    await settle();

    expect(harness.hud.state.moveCount).toBe(2);
    harness.controller.requestIfReady();
    expect(harness.ai.calls).toHaveLength(1);
  });

  it('invalidates an in-flight request before restart so its result cannot reach the new game', async () => {
    const harness = setup();
    const human = firstHumanMove(harness.hud);
    const staleMove = harness.hud.legalMoves()[0];
    harness.controller.notifyHumanMove(human);
    await nextTask();

    harness.controller.cancel('restart');
    expect(harness.hud.execute('restart')).toBe(true);
    harness.ai.resolveNext(staleMove);
    await settle();

    expect(harness.hud.state.moveCount).toBe(0);
    expect(harness.adapter.snapshot().moves).toEqual([]);
    expect(harness.controller.state.thinking).toBe(false);
  });

  it('invalidates an in-flight request before undo so the old result cannot be written back', async () => {
    const harness = setup();
    harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
    await nextTask();
    harness.ai.resolveNext({ from: 6, to: 26 });
    await settle();

    const secondHuman = harness.hud.playMove({ from: 46, to: 52 });
    expect(secondHuman.ok).toBe(true);
    if (!secondHuman.ok) {
      throw new Error('expected second human move to be accepted');
    }
    harness.controller.notifyHumanMove(secondHuman);
    await nextTask();
    expect(harness.controller.state.thinking).toBe(true);
    harness.controller.cancel('undo');
    expect(harness.hud.undoThree()).toBe(true);
    expect(harness.hud.state.moveCount).toBe(0);

    harness.ai.resolveNext({ from: 0, to: 9 });
    await settle();

    expect(harness.hud.state.moveCount).toBe(0);
    expect(harness.adapter.snapshot().moves).toEqual([]);
  });

  it('recovers from an AI rejection and can retry without leaving the HUD stuck', async () => {
    const harness = setup();
    harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
    await nextTask();
    harness.ai.rejectNext(new Error('backend unavailable'));
    await settle();

    expect(harness.controller.state.thinking).toBe(false);
    expect(harness.controller.state.error).toContain('backend unavailable');
    expect(harness.hud.state.phase).toBe('active');
    expect(harness.hud.state.moveCount).toBe(1);
    expect(harness.logger.warn).toHaveBeenCalledWith(
      '[AiTurnController] backend unavailable',
    );

    harness.controller.retry();
    await nextTask();
    expect(harness.controller.state.thinking).toBe(true);
    harness.ai.resolveNext(harness.hud.legalMoves()[0]);
    await settle();
    expect(harness.controller.state.error).toBeNull();
    expect(harness.hud.state.moveCount).toBe(2);
  });

  it('rejects an illegal AI move and keeps the current position recoverable', async () => {
    const harness = setup();
    harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
    await nextTask();
    harness.ai.resolveNext({ from: -1, to: 999 });
    await settle();

    expect(harness.controller.state.thinking).toBe(false);
    expect(harness.controller.state.error).toContain('illegal move');
    expect(harness.hud.state.phase).toBe('active');
    expect(harness.hud.state.moveCount).toBe(1);
    expect(harness.logger.warn).toHaveBeenCalledTimes(1);
  });

  it('does not schedule AI after the game is already terminal', () => {
    const harness = setup();
    const human = firstHumanMove(harness.hud);
    expect(harness.hud.execute('resign')).toBe(true);

    harness.controller.notifyHumanMove(human);

    expect(harness.ai.calls).toHaveLength(0);
    expect(harness.controller.state.thinking).toBe(false);
  });

  it('uses the shared fallback controller when globalThis.AbortController is absent', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AbortController');
    expect(Reflect.deleteProperty(globalThis, 'AbortController')).toBe(true);
    try {
      const harness = setup();
      harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
      expect(harness.controller.state.thinking).toBe(true);
      await nextTask();
      expect(harness.ai.calls).toHaveLength(1);
      const signal = harness.ai.calls[0].options.signal;
      expect(signal?.aborted).toBe(false);

      harness.controller.cancel('undo');
      expect(signal?.aborted).toBe(true);
      harness.ai.resolveNext({ from: 6, to: 26 });
      await settle();
      expect(harness.hud.state.moveCount).toBe(1);
      expect(harness.controller.state.thinking).toBe(false);

      harness.hud.start({ mode: 'pve', level: 3 });
      harness.controller.notifyHumanMove(firstHumanMove(harness.hud));
      await nextTask();
      const exitSignal = harness.ai.calls[1].options.signal;
      harness.controller.dispose();
      expect(exitSignal?.aborted).toBe(true);
      harness.ai.resolveNext({ from: 6, to: 26 });
      await settle();
      expect(harness.hud.state.moveCount).toBe(1);
    } finally {
      if (descriptor !== undefined) {
        Object.defineProperty(globalThis, 'AbortController', descriptor);
      }
    }
  });
});
