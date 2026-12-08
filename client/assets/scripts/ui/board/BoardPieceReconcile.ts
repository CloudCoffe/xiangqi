/**
 * Pure piece reconciliation used by the runtime board.
 *
 * The expensive static board (surface, grid, palace, labels and 90 hit areas)
 * must not be recreated when only the canonical Position changes. This module
 * compares the last rendered piece topology with the next Position so BoardView
 * can move, pool or reactivate individual piece nodes.
 */
import type { Piece, PieceKind, Position, Side } from '../../core/types';

export interface PieceRenderState {
  readonly id: number;
  readonly side: Side;
  readonly kind: PieceKind;
  readonly square: number;
}

export interface PieceMoveUpdate extends PieceRenderState {
  readonly fromSquare: number;
}

export interface PieceReconcilePlan {
  readonly updates: readonly PieceMoveUpdate[];
  readonly additions: readonly PieceRenderState[];
  readonly removals: readonly PieceRenderState[];
  readonly unchanged: number;
}

export interface BoardRenderStats {
  readonly fullRebuilds: number;
  readonly pieceSyncs: number;
  readonly pieceMoves: number;
  readonly pieceAdds: number;
  readonly pieceRemovals: number;
  readonly pieceNodesCreated: number;
  readonly pieceNodesReused: number;
  readonly staticNodesCreated: number;
}

export function pieceRenderState(piece: Piece): PieceRenderState {
  return {
    id: piece.id,
    side: piece.side,
    kind: piece.kind,
    square: piece.sq,
  };
}

export function indexPieceRenderStates(position: Position): Map<number, PieceRenderState> {
  const states = new Map<number, PieceRenderState>();
  for (const piece of position.pieces) {
    states.set(piece.id, pieceRenderState(piece));
  }
  return states;
}

export function samePieceRenderState(left: PieceRenderState, right: PieceRenderState): boolean {
  return (
    left.side === right.side &&
    left.kind === right.kind &&
    left.square === right.square
  );
}

/**
 * Build a bounded, deterministic update plan. Static board nodes are never part
 * of this plan; at most one moved piece and one captured piece change on a
 * normal move.
 */
export function planPieceReconciliation(
  previous: ReadonlyMap<number, PieceRenderState>,
  nextStates: readonly PieceRenderState[],
): PieceReconcilePlan {
  const updates: PieceMoveUpdate[] = [];
  const additions: PieceRenderState[] = [];
  const nextIds = new Set<number>();
  let unchanged = 0;

  for (const next of nextStates) {
    nextIds.add(next.id);
    const previousState = previous.get(next.id);
    if (previousState === undefined) {
      additions.push(next);
    } else if (samePieceRenderState(previousState, next)) {
      unchanged += 1;
    } else {
      updates.push({ ...next, fromSquare: previousState.square });
    }
  }

  const removals: PieceRenderState[] = [];
  for (const previousState of previous.values()) {
    if (!nextIds.has(previousState.id)) {
      removals.push(previousState);
    }
  }
  removals.sort((left, right) => left.id - right.id);

  return { updates, additions, removals, unchanged };
}

export function createBoardRenderStats(): BoardRenderStats {
  return {
    fullRebuilds: 0,
    pieceSyncs: 0,
    pieceMoves: 0,
    pieceAdds: 0,
    pieceRemovals: 0,
    pieceNodesCreated: 0,
    pieceNodesReused: 0,
    staticNodesCreated: 0,
  };
}

export function incrementBoardRenderStat(
  stats: BoardRenderStats,
  key: keyof BoardRenderStats,
  amount = 1,
): void {
  (stats as unknown as Record<keyof BoardRenderStats, number>)[key] += amount;
}
