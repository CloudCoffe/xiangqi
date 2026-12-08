/**
 * Pure interaction state for board point selection and move commitment.
 *
 * All move and position data comes from the canonical core contracts. The
 * supplied RuleEngine is the authority for both legal destinations and the
 * next Position; this module never reimplements capture or movement rules.
 */
import type { Move, Piece, Position, RuleEngine } from '../../core/types';
import { FakeRuleEngine, clonePosition } from '../../core/rule-engine';
import { BOARD_SQUARES } from './BoardGeometry';

export interface SelectionState {
  readonly selectedSquare: number | null;
  readonly legalMoves: readonly Move[];
}

export type BoardMoveResult =
  | {
      readonly ok: true;
      readonly before: Position;
      readonly after: Position;
      readonly move: Move;
      readonly captured: Piece | null;
    }
  | {
      readonly ok: false;
      readonly before: Position;
      readonly after: Position;
      readonly move: null;
      readonly captured: null;
    };

export interface BoardInteractionResult {
  readonly selection: SelectionState;
  readonly move: BoardMoveResult | null;
}

function cloneMove(move: Move): Move {
  const copy: Move = { from: move.from, to: move.to };
  if (move.capture !== undefined) {
    copy.capture = move.capture;
  }
  return copy;
}

function isBoardSquare(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < BOARD_SQUARES;
}

export class BoardInteraction {
  private readonly engine: RuleEngine;
  private positionValue: Position;
  private selection: SelectionState = { selectedSquare: null, legalMoves: [] };

  constructor(engine: RuleEngine = new FakeRuleEngine(), initialPosition?: Position) {
    this.engine = engine;
    const source = initialPosition ?? engine.initial();
    // Round-trip through the engine so every accepted Position obeys the core
    // structure and invariants, including tests that provide FEN mock positions.
    this.positionValue = engine.fromFen(engine.toFen(source));
  }

  get position(): Position {
    return clonePosition(this.positionValue);
  }

  get selectedSquare(): number | null {
    return this.selection.selectedSquare;
  }

  get legalMoves(): Move[] {
    return this.selection.legalMoves.map(cloneMove);
  }

  get legalDestinations(): number[] {
    return this.selection.legalMoves.map((move) => move.to);
  }

  /**
   * Select a side-to-move piece, switch selection to another own piece, or clear
   * the current selection. Selecting the same point a second time cancels.
   */
  selectSquare(square: number): SelectionState {
    if (!isBoardSquare(square)) {
      return this.clearSelection();
    }
    if (this.selection.selectedSquare === square) {
      return this.clearSelection();
    }

    const piece = this.positionValue.pieces.find((candidate) => candidate.sq === square);
    if (!piece || piece.side !== this.positionValue.side) {
      return this.clearSelection();
    }

    const legalMoves = this.engine.legalMoves(this.positionValue, square).map(cloneMove);
    this.selection = { selectedSquare: square, legalMoves };
    return this.snapshotSelection();
  }

  cancelSelection(): SelectionState {
    return this.clearSelection();
  }

  /**
   * Commit a destination selected from the current hint set. A non-hint returns
   * null and leaves all board and selection state untouched.
   */
  playTo(square: number): BoardMoveResult | null {
    if (this.selection.selectedSquare === null) {
      return null;
    }
    const candidate = this.selection.legalMoves.find((move) => move.to === square);
    if (!candidate) {
      return null;
    }
    return this.playMove(candidate);
  }

  /**
   * Validate and apply one canonical Move. Illegal moves are a complete no-op:
   * position, selection and the returned position remain byte-for-byte equal.
   */
  playMove(move: Move): BoardMoveResult {
    const before = clonePosition(this.positionValue);
    const candidate = this.engine
      .legalMoves(this.positionValue, move.from)
      .find(
        (legal) =>
          legal.to === move.to &&
          (move.capture === undefined || legal.capture === move.capture),
      );

    if (!candidate) {
      return {
        ok: false,
        before,
        after: clonePosition(this.positionValue),
        move: null,
        captured: null,
      };
    }

    const captured =
      candidate.capture === undefined
        ? null
        : this.positionValue.pieces.find((piece) => piece.id === candidate.capture) ?? null;
    const next = this.engine.apply(this.positionValue, candidate);
    this.positionValue = clonePosition(next);
    this.clearSelection();

    return {
      ok: true,
      before,
      after: clonePosition(this.positionValue),
      move: cloneMove(candidate),
      captured: captured === null ? null : { ...captured },
    };
  }

  /**
   * One UI tap in board coordinates:
   * - another own piece switches selection;
   * - a legal hint commits the move and returns its animation data;
   * - a miss or enemy point cancels without mutating the position.
   */
  handleSquare(square: number): BoardInteractionResult {
    if (!isBoardSquare(square)) {
      return { selection: this.clearSelection(), move: null };
    }

    if (this.selection.selectedSquare !== null) {
      if (square === this.selection.selectedSquare) {
        return { selection: this.clearSelection(), move: null };
      }
      const result = this.playTo(square);
      if (result !== null) {
        return { selection: this.snapshotSelection(), move: result };
      }
    }

    const piece = this.positionValue.pieces.find((candidate) => candidate.sq === square);
    if (piece && piece.side === this.positionValue.side) {
      return { selection: this.selectSquare(square), move: null };
    }

    return { selection: this.clearSelection(), move: null };
  }

  private clearSelection(): SelectionState {
    this.selection = { selectedSquare: null, legalMoves: [] };
    return this.snapshotSelection();
  }

  private snapshotSelection(): SelectionState {
    return {
      selectedSquare: this.selection.selectedSquare,
      legalMoves: this.selection.legalMoves.map(cloneMove),
    };
  }
}