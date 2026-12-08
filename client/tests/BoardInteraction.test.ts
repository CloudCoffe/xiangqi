import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import type { Move, Position } from '../assets/scripts/core/types';
import { BoardLayout } from '../assets/scripts/ui/board/BoardGeometry';
import { BoardInteraction } from '../assets/scripts/ui/board/BoardInteraction';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { GameHudModel } from '../assets/scripts/ui/shell/GameHudModel';
import { F3_CHECKMATE_SEQUENCE } from './fixtures/f3-checkmate-sequence';

function positionJson(position: Position): string {
  return JSON.stringify(position);
}

function copiedMoves(moves: readonly Move[]): Move[] {
  return moves.map((move) => ({ ...move }));
}

function positionAfter(engine: FakeRuleEngine, moves: readonly Move[]): Position {
  let position = engine.initial();
  for (const move of moves) {
    position = engine.apply(position, move);
  }
  return position;
}

function setup() {
  const engine = new FakeRuleEngine();
  let now = 0;
  const adapter = createCoreGameAdapter({ engine, now: () => now });
  const hud = new GameHudModel(adapter, { now: () => now });
  const board = new BoardInteraction(hud);
  let boardFen = hud.state.position.fen;
  hud.subscribe((state) => {
    boardFen = state.position.fen;
  });
  return {
    engine,
    adapter,
    hud,
    board,
    get boardFen(): string {
      return boardFen;
    },
    advance(ms: number): void {
      now += ms;
    },
  };
}

function commitBoardMove(
  board: BoardInteraction,
  hud: GameHudModel,
  from: number,
  to: number,
): ReturnType<GameHudModel['playMove']> | null {
  board.selectSquare(from);
  const interaction = board.handleSquare(to);
  return interaction.move === null ? null : hud.playMove(interaction.move);
}

describe('F2/F3 integrated board interaction', () => {
  it('selects, switches and cancels points while matching core legal hints exactly', () => {
    const harness = setup();
    const initial = harness.hud.position;
    const redPawn = 54;
    const redHorse = 81;

    expect(harness.board.handleSquare(redPawn).selection.selectedSquare).toBe(redPawn);
    expect(harness.board.legalMoves).toEqual(copiedMoves(harness.hud.legalMoves(redPawn)));

    expect(harness.board.handleSquare(redHorse).selection.selectedSquare).toBe(redHorse);
    expect(harness.board.legalMoves).toEqual(copiedMoves(harness.hud.legalMoves(redHorse)));

    expect(harness.board.handleSquare(redHorse).selection.selectedSquare).toBeNull();
    expect(harness.board.legalMoves).toEqual([]);

    for (const piece of initial.pieces.filter((candidate) => candidate.side === initial.side)) {
      harness.board.selectSquare(piece.sq);
      expect(harness.board.legalMoves).toEqual(copiedMoves(harness.hud.legalMoves(piece.sq)));
      expect(harness.board.legalDestinations).toEqual(
        harness.hud.legalMoves(piece.sq).map((move) => move.to),
      );
    }
  });

  it('leaves the exact HUD/session Position unchanged for every non-hint destination', () => {
    const harness = setup();
    const source = 54;
    harness.board.selectSquare(source);
    const hints = new Set(harness.board.legalDestinations);
    const before = positionJson(harness.hud.position);
    const beforeFen = harness.boardFen;

    for (let destination = 0; destination < 90; destination += 1) {
      if (hints.has(destination)) {
        continue;
      }
      harness.board.selectSquare(source);
      const interaction = harness.board.handleSquare(destination);
      expect(interaction.move).toBeNull();
      expect(positionJson(harness.hud.position)).toBe(before);
      expect(harness.boardFen).toBe(beforeFen);
      expect(harness.hud.playMove({ from: source, to: destination }).ok).toBe(false);
      expect(positionJson(harness.hud.position)).toBe(before);
      expect(harness.boardFen).toBe(beforeFen);
    }
  });

  it('commits a board capture through the HUD session and keeps board FEN synchronized', () => {
    const harness = setup();
    const captureIndex = F3_CHECKMATE_SEQUENCE.findIndex((move) => move.capture !== undefined);
    expect(captureIndex).toBeGreaterThan(0);
    for (const move of F3_CHECKMATE_SEQUENCE.slice(0, captureIndex)) {
      expect(harness.hud.playMove(move).ok).toBe(true);
    }

    const expectedCapture = F3_CHECKMATE_SEQUENCE[captureIndex];
    harness.board.selectSquare(expectedCapture.from);
    expect(harness.board.legalDestinations).toContain(expectedCapture.to);
    const interaction = harness.board.handleSquare(expectedCapture.to);
    expect(interaction.move).not.toBeNull();
    if (interaction.move === null) {
      throw new Error('expected capture Move');
    }

    const beforeCount = harness.hud.state.moveCount;
    const result = harness.hud.playMove(interaction.move);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('expected capture to commit');
    }
    expect(result.captured?.id).toBe(expectedCapture.capture);
    expect(harness.hud.state.moveCount).toBe(beforeCount + 1);
    expect(harness.board.position.fen).toBe(harness.hud.state.position.fen);
    expect(harness.hud.state.position.fen).toBe(harness.adapter.position.fen);
    expect(harness.boardFen).toBe(harness.hud.state.position.fen);
  });

  it('increments hud.moveCount by exactly one and synchronizes board FEN to HUD/session FEN', () => {
    const harness = setup();
    harness.advance(1000);
    const beforeCount = harness.hud.state.moveCount;
    const result = commitBoardMove(harness.board, harness.hud, 64, 46);

    expect(result?.ok).toBe(true);
    expect(harness.hud.state.moveCount).toBe(beforeCount + 1);
    expect(harness.hud.state.moves).toHaveLength(beforeCount + 1);
    expect(harness.board.position.fen).toBe(harness.hud.state.position.fen);
    expect(harness.board.position.fen).toBe(harness.adapter.snapshot().position.fen);
    expect(harness.boardFen).toBe(harness.hud.state.position.fen);
    expect(harness.boardFen).toBe(harness.adapter.snapshot().position.fen);
  });

  it('restores board FEN to the exact Position preceding a three-ply undo', () => {
    const harness = setup();
    const moves: readonly Move[] = [
      { from: 64, to: 46 },
      { from: 6, to: 26 },
      { from: 46, to: 52 },
      { from: 25, to: 22 },
      { from: 52, to: 43 },
      { from: 19, to: 10 },
    ];
    for (const move of moves) {
      expect(harness.hud.playMove(move).ok).toBe(true);
    }
    const expected = harness.adapter.snapshot();
    const expectedUndoPosition = positionAfter(harness.engine, moves.slice(0, 3));
    expect(harness.hud.undoThree()).toBe(true);

    const snapshot = harness.adapter.snapshot();
    expect(harness.hud.state.moveCount).toBe(3);
    expect(harness.hud.state.position).toEqual(expectedUndoPosition);
    expect(harness.hud.state.position.fen).toBe(expectedUndoPosition.fen);
    expect(harness.board.position).toEqual(expectedUndoPosition);
    expect(harness.board.position.fen).toBe(expectedUndoPosition.fen);
    expect(harness.boardFen).toBe(expectedUndoPosition.fen);
    expect(snapshot.position).toEqual(expectedUndoPosition);
    expect(snapshot.moves).toEqual(moves.slice(0, 3));
    expect(snapshot.position.fen).not.toBe(expected.position.fen);
  });

  it('keeps board FEN unchanged for illegal input after a terminal result', () => {
    const harness = setup();
    for (const move of F3_CHECKMATE_SEQUENCE) {
      expect(harness.hud.playMove(move).ok).toBe(true);
    }
    expect(harness.hud.state.result).toEqual({ type: 'win', winner: 0, reason: 'checkmate' });
    const before = harness.adapter.snapshot();
    const beforeFen = harness.boardFen;

    expect(harness.hud.playMove({ from: 0, to: 1 }).ok).toBe(false);
    expect(harness.adapter.snapshot().position).toEqual(before.position);
    expect(harness.adapter.snapshot().moves).toEqual(before.moves);
    expect(harness.board.position.fen).toBe(before.position.fen);
    expect(harness.boardFen).toBe(beforeFen);
  });

  it('snaps a near-point touch to the exact destination center and capture flow', () => {
    const layout = new BoardLayout(640, 1136);
    const point = layout.pointForSquare(54);
    expect(
      layout.nearestSquare({
        x: point.x - layout.step * 0.18,
        y: point.y + layout.step * 0.18,
      }),
    ).toBe(54);
    const flippedPoint = layout.pointForSquare(54, true);
    expect(layout.nearestSquare(flippedPoint, true)).toBe(54);
  });
});