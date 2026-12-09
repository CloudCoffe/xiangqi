/**
 * Pure point-selection state for the board.
 *
 * This controller never stores a Position or applies rules. It reads the one
 * authoritative Position from the injected game authority and returns the
 * canonical Move selected by the user. The shell then commits that Move through
 * GameHudModel -> CoreGameAdapter -> GameSession.
 */
import type { Move, Position } from '../../core/types';
import type { CoreMoveAuthority, CoreMoveOutcome } from '../shell/CoreGameAdapter';
import { BOARD_SQUARES } from './BoardGeometry';

export type BoardMoveResult = CoreMoveOutcome;

export type BoardMoveAuthority = CoreMoveAuthority;

export interface SelectionState {
  readonly selectedSquare: number | null;
  readonly legalMoves: readonly Move[];
}

export interface BoardInteractionResult {
  readonly selection: SelectionState;
  readonly before: Position;
  /** Canonical legal Move selected by the tap, or null when no commit occurs. */
  readonly move: Move | null;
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
  private readonly authority: BoardMoveAuthority;
  private selection: SelectionState = { selectedSquare: null, legalMoves: [] };

  constructor(authority: BoardMoveAuthority) {
    this.authority = authority;
  }

  get position(): Position {
    return this.authority.position;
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

  /** Allocation-free read path for the selection overlay. */
  forEachLegalMove(visitor: (move: Readonly<Move>) => void): void {
    for (const move of this.selection.legalMoves) {
      visitor(move);
    }
  }

  selectSquare(square: number): SelectionState {
    if (!isBoardSquare(square)) {
      return this.clearSelection();
    }
    if (this.selection.selectedSquare === square) {
      return this.clearSelection();
    }

    const position = this.authority.position;
    const piece = position.pieces.find((candidate) => candidate.sq === square);
    if (!piece || piece.side !== position.side) {
      return this.clearSelection();
    }

    const legalMoves = this.authority.legalMoves(square).map(cloneMove);
    this.selection = { selectedSquare: square, legalMoves };
    return this.snapshotSelection();
  }

  cancelSelection(): SelectionState {
    return this.clearSelection();
  }

  /**
   * Resolve one tap without mutating the authoritative game state. A legal hint
   * produces a canonical Move for the shell callback to commit.
   */
  handleSquare(square: number): BoardInteractionResult {
    const before = this.authority.position;
    if (!isBoardSquare(square)) {
      return { selection: this.clearSelection(), before, move: null };
    }

    if (this.selection.selectedSquare !== null) {
      if (square === this.selection.selectedSquare) {
        return { selection: this.clearSelection(), before, move: null };
      }
      const candidate = this.selection.legalMoves.find((move) => move.to === square);
      if (candidate !== undefined) {
        const selectedMove = cloneMove(candidate);
        const selection = this.clearSelection();
        return { selection, before, move: selectedMove };
      }
    }

    const piece = before.pieces.find((candidate) => candidate.sq === square);
    if (piece && piece.side === before.side) {
      return { selection: this.selectSquare(square), before, move: null };
    }

    return { selection: this.clearSelection(), before, move: null };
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
