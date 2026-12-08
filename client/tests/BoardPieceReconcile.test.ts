import { describe, expect, it } from 'vitest';
import {
  indexPieceRenderStates,
  pieceRenderState,
  planPieceReconciliation,
} from '../assets/scripts/ui/board/BoardPieceReconcile';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { F3_CHECKMATE_SEQUENCE } from './fixtures/f3-checkmate-sequence';

describe('F7 board piece reconciliation', () => {
  it('moves one node and leaves 31 pieces plus the static board untouched', () => {
    const engine = new FakeRuleEngine();
    const before = engine.initial();
    const after = engine.apply(before, { from: 64, to: 46 });
    const plan = planPieceReconciliation(
      indexPieceRenderStates(before),
      after.pieces.map(pieceRenderState),
    );

    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0]).toMatchObject({
      id: 22,
      side: 0,
      kind: 'C',
      square: 46,
      fromSquare: 64,
    });
    expect(plan.unchanged).toBe(31);
    expect(plan.additions).toHaveLength(0);
    expect(plan.removals).toHaveLength(0);
  });

  it('plans one moved piece and one captured piece without touching static nodes', () => {
    const engine = new FakeRuleEngine();
    const captureIndex = F3_CHECKMATE_SEQUENCE.findIndex((move) => move.capture !== undefined);
    expect(captureIndex).toBeGreaterThan(0);
    let beforeCapture = engine.initial();
    for (const move of F3_CHECKMATE_SEQUENCE.slice(0, captureIndex)) {
      beforeCapture = engine.apply(beforeCapture, move);
    }
    const capture = F3_CHECKMATE_SEQUENCE[captureIndex];
    const afterCapture = engine.apply(beforeCapture, capture);
    const plan = planPieceReconciliation(
      indexPieceRenderStates(beforeCapture),
      afterCapture.pieces.map(pieceRenderState),
    );

    expect(plan.updates).toHaveLength(1);
    expect(plan.removals).toHaveLength(1);
    expect(plan.unchanged).toBe(beforeCapture.pieces.length - 2);
  });
});
