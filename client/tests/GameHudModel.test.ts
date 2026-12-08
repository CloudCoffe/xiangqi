import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { Move, Position } from '../assets/scripts/core/types';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import {
  formatElapsedMs,
  GameHudModel,
  presentGameResult,
} from '../assets/scripts/ui/shell/GameHudModel';
import { F3_CHECKMATE_SEQUENCE } from './fixtures/f3-checkmate-sequence';

const SIX_MOVES: readonly Move[] = [
  { from: 64, to: 46 },
  { from: 6, to: 26 },
  { from: 46, to: 52 },
  { from: 25, to: 22 },
  { from: 52, to: 43 },
  { from: 19, to: 10 },
];

function setup() {
  const engine = new FakeRuleEngine();
  let now = 0;
  const adapter = createCoreGameAdapter({ engine, now: () => now });
  const model = new GameHudModel(adapter, { now: () => now });
  return {
    engine,
    adapter,
    model,
    at(ms: number): void {
      now = ms;
    },
    advance(ms: number): void {
      now += ms;
    },
  };
}

function expectedNotation(engine: FakeRuleEngine, moves: readonly Move[]): string[] {
  let position = engine.initial();
  const notations: string[] = [];
  for (const move of moves) {
    notations.push(engine.toChinese(move, position));
    position = engine.apply(position, move);
  }
  return notations;
}

function positionAfter(engine: FakeRuleEngine, moves: readonly Move[]): Position {
  let position = engine.initial();
  for (const move of moves) {
    position = engine.apply(position, move);
  }
  return position;
}

describe('F3 session-backed HUD', () => {
  it('updates move count, notation and timer while rewinding exactly three plies', () => {
    const harness = setup();
    for (const move of SIX_MOVES) {
      harness.advance(1000);
      expect(harness.model.playMove(move)).toMatchObject({ ok: true });
    }

    const notations = expectedNotation(harness.engine, SIX_MOVES);
    const beforeUndo = harness.model.state;
    expect(beforeUndo.moveCount).toBe(6);
    expect(beforeUndo.elapsedMs).toBe(6000);
    expect(beforeUndo.moves.map((record) => record.notation)).toEqual(notations);
    expect(beforeUndo.notationText).toContain(notations[4]);
    expect(beforeUndo.notationText).toContain(notations[5]);

    const expectedPosition = positionAfter(harness.engine, SIX_MOVES.slice(0, 3));
    harness.advance(2000);
    expect(harness.model.undoThree()).toBe(true);

    const afterUndo = harness.model.state;
    const canonicalAfterUndo = harness.adapter.snapshot();
    expect(afterUndo.moveCount).toBe(3);
    expect(afterUndo.elapsedMs).toBe(8000);
    expect(afterUndo.moves.map((record) => record.notation)).toEqual(notations.slice(0, 3));
    expect(afterUndo.notationText).not.toContain(notations[4]);
    expect(afterUndo.position).toEqual(expectedPosition);
    expect(canonicalAfterUndo.position).toEqual(expectedPosition);
    expect(canonicalAfterUndo.position.fen).toBe(harness.engine.toFen(expectedPosition));
    expect(canonicalAfterUndo.moves).toEqual(SIX_MOVES.slice(0, 3));
    expect(afterUndo.result).toEqual({ type: 'none' });
    expect(afterUndo.canUndo).toBe(true);

    harness.model.tick();
    expect(harness.model.state.elapsedMs).toBe(8000);
    harness.advance(1000);
    harness.model.tick();
    expect(harness.model.state.elapsedMs).toBe(9000);
  });

  it('drives the real canonical initial game to Red checkmate', () => {
    const harness = setup();
    for (const move of F3_CHECKMATE_SEQUENCE) {
      expect(harness.model.playMove(move).ok).toBe(true);
    }

    const state = harness.model.state;
    const canonical = harness.adapter.snapshot();
    expect(state.phase).toBe('finished');
    expect(state.moveCount).toBe(F3_CHECKMATE_SEQUENCE.length);
    expect(state.sideToMove).toBe(1);
    expect(state.result).toEqual({ type: 'win', winner: 0, reason: 'checkmate' });
    expect(state.endSource).toBe('rules');
    expect(state.resultPresentation).toEqual({ headline: '红方胜', detail: '黑方被将死' });
    expect(state.statusText).toBe('红方胜 · 黑方被将死');
    expect(canonical.position).toEqual(state.position);
    expect(harness.adapter.result).toEqual(state.result);
    expect(harness.engine.result(canonical.position, [canonical.position.fen])).toEqual(state.result);
    expect(harness.model.playMove({ from: 0, to: 1 }).ok).toBe(false);
  });

  it('exposes resign and draw-offer controls as explicit terminal states', () => {
    const resignHarness = setup();
    for (const move of SIX_MOVES.slice(0, 4)) {
      expect(resignHarness.model.playMove(move).ok).toBe(true);
    }
    expect(resignHarness.model.execute('resign')).toBe(true);
    const resigned = resignHarness.model.state;
    expect(resigned.phase).toBe('finished');
    expect(resigned.endSource).toBe('resign');
    expect(resigned.result).toEqual({ type: 'win', winner: 1, reason: 'resign' });
    expect(resigned.resultPresentation).toEqual({ headline: '黑方胜', detail: '红方认输' });
    expect(resignHarness.adapter.result).toEqual(resigned.result);
    expect(resignHarness.model.execute('offer-draw')).toBe(false);

    const drawHarness = setup();
    expect(drawHarness.model.execute('offer-draw')).toBe(true);
    expect(drawHarness.model.state.phase).toBe('draw-offer');
    expect(drawHarness.model.state.result).toEqual({ type: 'none' });
    expect(drawHarness.model.execute('decline-draw')).toBe(true);
    expect(drawHarness.model.state.phase).toBe('active');
    expect(drawHarness.model.execute('offer-draw')).toBe(true);
    expect(drawHarness.model.execute('accept-draw')).toBe(true);
    const drawn = drawHarness.model.state;
    expect(drawn.phase).toBe('finished');
    expect(drawn.endSource).toBe('agreement');
    expect(drawn.result).toEqual({ type: 'draw' });
    expect(drawn.resultPresentation).toEqual({ headline: '和棋', detail: '双方同意和棋' });
    expect(drawHarness.model.execute('restart')).toBe(true);
    expect(drawHarness.model.state.phase).toBe('active');
    expect(drawHarness.model.state.moveCount).toBe(0);
  });

  it('keeps the canonical session untouched when fewer than three moves exist', () => {
    const harness = setup();
    const before = harness.adapter.snapshot();
    expect(harness.model.execute('undo-three')).toBe(false);
    const after = harness.adapter.snapshot();
    expect(after.position).toEqual(before.position);
    expect(after.moves).toEqual(before.moves);
    expect(harness.model.state.moveCount).toBe(0);
    expect(harness.model.state.elapsedMs).toBe(0);
  });

  it('formats clocks and canonical draw reasons deterministically', () => {
    expect(formatElapsedMs(0)).toBe('00:00');
    expect(formatElapsedMs(65_999)).toBe('01:05');
    expect(formatElapsedMs(3_661_000)).toBe('1:01:01');
    expect(presentGameResult({ type: 'draw', reason: 'repetition' })).toEqual({
      headline: '和棋',
      detail: '重复局面判和',
    });
    expect(presentGameResult({ type: 'draw', reason: 'sixty' })).toEqual({
      headline: '和棋',
      detail: '六十回合无吃子',
    });
    expect(presentGameResult({ type: 'draw', reason: 'perpetual' })).toEqual({
      headline: '和棋',
      detail: '长将判和',
    });
  });

  it('reuses move and notation snapshots across timer-only state reads', () => {
    const harness = setup();
    harness.advance(1000);
    expect(harness.model.playMove(SIX_MOVES[0]).ok).toBe(true);
    const first = harness.model.state;

    harness.advance(500);
    harness.model.tick();
    const second = harness.model.state;
    expect(second.elapsedMs).toBe(1500);
    expect(second.moves).toBe(first.moves);
    expect(second.notationText).toBe(first.notationText);

    harness.advance(1000);
    harness.model.tick();
    expect(harness.model.state.moves).toBe(first.moves);

    expect(harness.model.playMove(SIX_MOVES[1]).ok).toBe(true);
    const afterMove = harness.model.state;
    expect(afterMove.moves).not.toBe(first.moves);
    expect(afterMove.moves).toHaveLength(2);
  });
});
