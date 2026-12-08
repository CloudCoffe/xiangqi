import { describe, expect, it } from 'vitest';
import type { Move, Position } from '../assets/scripts/core/types';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { BoardInteraction } from '../assets/scripts/ui/board/BoardInteraction';
import { BoardLayout } from '../assets/scripts/ui/board/BoardGeometry';

function positionJson(position: Position): string {
  return JSON.stringify(position);
}

function copiedMoves(moves: readonly Move[]): Move[] {
  return moves.map((move) => ({ ...move }));
}

describe('F2 board selection and legal-move flow', () => {
  it('selects, switches and cancels points without inventing legal moves', () => {
    const engine = new FakeRuleEngine();
    const board = new BoardInteraction(engine);
    const initial = board.position;

    const redPawn = 54;
    const redHorse = 81;
    const pawnHints = engine.legalMoves(initial, redPawn);
    const horseHints = engine.legalMoves(initial, redHorse);

    expect(board.handleSquare(redPawn).selection.selectedSquare).toBe(redPawn);
    expect(board.legalMoves).toEqual(copiedMoves(pawnHints));

    expect(board.handleSquare(redHorse).selection.selectedSquare).toBe(redHorse);
    expect(board.legalMoves).toEqual(copiedMoves(horseHints));

    expect(board.handleSquare(redHorse).selection.selectedSquare).toBeNull();
    expect(board.legalMoves).toEqual([]);
  });

  it('keeps legal hints exactly equal to RuleEngine.legalMoves', () => {
    const engine = new FakeRuleEngine();
    const board = new BoardInteraction(engine);
    const before = board.position;

    for (const piece of before.pieces.filter((candidate) => candidate.side === before.side)) {
      board.selectSquare(piece.sq);
      expect(board.legalMoves).toEqual(copiedMoves(engine.legalMoves(before, piece.sq)));
      expect(board.legalDestinations).toEqual(
        engine.legalMoves(before, piece.sq).map((move) => move.to),
      );
    }
  });

  it('leaves position unchanged for every non-hint destination', () => {
    const engine = new FakeRuleEngine();
    const board = new BoardInteraction(engine);
    const source = 54;
    board.selectSquare(source);
    const before = board.position;
    const legalDestinations = new Set(board.legalDestinations);

    for (let destination = 0; destination < 90; destination += 1) {
      if (legalDestinations.has(destination)) {
        continue;
      }
      const result = board.playMove({ from: source, to: destination });
      expect(result.ok).toBe(false);
      expect(positionJson(board.position)).toBe(positionJson(before));
    }
  });

  it('clears an illegal enemy destination without mutating the position', () => {
    const engine = new FakeRuleEngine();
    const board = new BoardInteraction(engine);
    board.selectSquare(54);
    const before = positionJson(board.position);
    const interaction = board.handleSquare(4);

    expect(interaction.move).toBeNull();
    expect(interaction.selection.selectedSquare).toBeNull();
    expect(positionJson(board.position)).toBe(before);
  });

  it('snaps a touch near a destination and returns capture animation data', () => {
    const engine = new FakeRuleEngine();
    const capturePosition = engine.fromFen('4k4/9/9/9/4P4/R8/p8/9/9/4K4 w - - 0 1');
    const board = new BoardInteraction(engine, capturePosition);
    const layout = new BoardLayout(640, 1136);

    board.selectSquare(45);
    const destinationPoint = layout.pointForSquare(54);
    const snapped = layout.nearestSquare({
      x: destinationPoint.x - layout.step * 0.18,
      y: destinationPoint.y + layout.step * 0.18,
    });
    expect(snapped).toBe(54);
    expect(board.legalDestinations).toContain(54);

    const result = board.playTo(snapped as number);
    expect(result?.ok).toBe(true);
    if (result === null || !result.ok) {
      throw new Error('expected capture move to commit');
    }

    expect(result.move).toEqual({ from: 45, to: 54, capture: result.captured?.id });
    expect(result.captured).toMatchObject({ kind: 'P', side: 1, sq: 54 });
    expect(result.after.pieces.some((piece) => piece.id === result.captured?.id)).toBe(false);
    expect(result.after.pieces.some((piece) => piece.sq === 54 && piece.kind === 'R')).toBe(true);
    expect(result.after.side).toBe(1);
    expect(board.legalMoves).toEqual([]);
  });
});