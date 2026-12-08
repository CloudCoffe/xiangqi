import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import type { Move, Piece, PieceKind, Position, Side } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

interface ExtraPiece {
  kind: PieceKind;
  side: Side;
  sq: number;
}

const KIND_TO_LETTER: Record<PieceKind, string> = {
  K: 'K',
  A: 'A',
  B: 'B',
  N: 'N',
  R: 'R',
  C: 'C',
  P: 'P',
};

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function assertThrows(fn: () => unknown, label: string): void {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  assert(threw, label + ' throws');
}

function fileOf(sq: number): number {
  return sq % 9;
}

function rankOf(sq: number): number {
  return Math.floor(sq / 9);
}

function fenFor(
  extras: readonly ExtraPiece[],
  redKingSq = 85,
  blackKingSq = 5,
  side: Side = 0,
): string {
  const board: Array<Array<ExtraPiece | null>> = [];
  for (let rank = 0; rank < 10; rank += 1) {
    board.push(new Array<ExtraPiece | null>(9).fill(null));
  }
  const place = (piece: ExtraPiece, label: string): void => {
    const file = fileOf(piece.sq);
    const rank = rankOf(piece.sq);
    if (file < 0 || file >= 9 || rank < 0 || rank >= 10 || board[rank][file]) {
      throw new Error('invalid test placement: ' + label + ' at ' + piece.sq);
    }
    board[rank][file] = piece;
  };
  place({ kind: 'K', side: 0, sq: redKingSq }, 'red king');
  place({ kind: 'K', side: 1, sq: blackKingSq }, 'black king');
  for (const piece of extras) {
    place(piece, piece.side + piece.kind);
  }
  const rows = board.map((row) => {
    let text = '';
    let empty = 0;
    for (const piece of row) {
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        text += String(empty);
        empty = 0;
      }
      const letter = KIND_TO_LETTER[piece.kind];
      text += piece.side === 0 ? letter : letter.toLowerCase();
    }
    return text + (empty > 0 ? String(empty) : '');
  });
  return rows.join('/') + (side === 0 ? ' w ' : ' b ') + '- - 0 1';
}

function positionFor(
  extras: readonly ExtraPiece[],
  redKingSq = 85,
  blackKingSq = 5,
  side: Side = 0,
): Position {
  return engine.fromFen(fenFor(extras, redKingSq, blackKingSq, side));
}

function hasMove(position: Position, from: number, to: number): boolean {
  return engine.legalMoves(position, from).some((move) => move.to === to);
}

function assertAllLegalMovesResolveCheck(position: Position): void {
  const legal = engine.legalMoves(position);
  for (const move of legal) {
    const next = engine.apply(position, move);
    assert(!engine.isInCheck(next, 0), 'legal move ' + move.from + '->' + move.to + ' leaves its own king safe');
  }
}

function testAttackDetection(): void {
  const rookCheck = positionFor([{ kind: 'R', side: 1, sq: 67 }], 85, 5);
  assert(engine.isInCheck(rookCheck, 0), 'rook attacks the king');

  const cannonCheck = positionFor(
    [
      { kind: 'C', side: 1, sq: 58 },
      { kind: 'R', side: 0, sq: 67 },
    ],
    85,
    5,
  );
  assert(engine.isInCheck(cannonCheck, 0), 'cannon attacks through exactly one screen');

  const cannonWithoutScreen = positionFor([{ kind: 'C', side: 1, sq: 58 }], 85, 5);
  assert(!engine.isInCheck(cannonWithoutScreen, 0), 'cannon without a screen does not attack');

  const horseCheck = positionFor([{ kind: 'N', side: 1, sq: 66 }], 85, 5);
  assert(engine.isInCheck(horseCheck, 0), 'horse attacks across an open leg');

  const pawnCheck = positionFor([{ kind: 'P', side: 1, sq: 76 }], 85, 5);
  assert(engine.isInCheck(pawnCheck, 0), 'forward pawn attacks the king');

  const flyingGenerals = positionFor([], 84, 3);
  assert(engine.isInCheck(flyingGenerals, 0), 'flying general attacks red king');
  assert(engine.isInCheck(flyingGenerals, 1), 'flying general attacks black king');
}

function testEvasionResponses(): void {
  const blockingPosition = positionFor(
    [
      { kind: 'R', side: 1, sq: 67 },
      { kind: 'R', side: 0, sq: 78 },
    ],
    85,
    3,
  );
  assert(engine.isInCheck(blockingPosition, 0), 'blocking fixture starts in check');
  assert(hasMove(blockingPosition, 78, 76), 'a piece can interpose to block a rook check');
  const blocked = engine.apply(blockingPosition, { from: 78, to: 76 });
  assert(!engine.isInCheck(blocked, 0), 'interposition resolves the check');

  assert(hasMove(blockingPosition, 85, 86), 'king can move to a safe palace square');
  const kingMoved = engine.apply(blockingPosition, { from: 85, to: 86 });
  assert(!engine.isInCheck(kingMoved, 0), 'king move resolves the check');
  assertAllLegalMovesResolveCheck(blockingPosition);

  const capturePosition = positionFor(
    [
      { kind: 'R', side: 1, sq: 76 },
      { kind: 'R', side: 0, sq: 78 },
    ],
    85,
    3,
  );
  assert(engine.isInCheck(capturePosition, 0), 'capture fixture starts in check');
  assert(hasMove(capturePosition, 85, 76), 'king can capture the checking piece');
  const captured = engine.apply(capturePosition, { from: 85, to: 76 });
  assert(!engine.isInCheck(captured, 0), 'capturing the checking piece resolves the check');
}

function testPinnedPieceAndSelfCheckFiltering(): void {
  const pinned = positionFor(
    [
      { kind: 'R', side: 1, sq: 67 },
      { kind: 'R', side: 0, sq: 76 },
    ],
    85,
    5,
  );
  assert(!engine.isInCheck(pinned, 0), 'screened pinned position is not in check');
  assert(!hasMove(pinned, 76, 75), 'pinned rook cannot move off the king line');
  assert(hasMove(pinned, 76, 67), 'pinned rook may capture the pinning rook');

  const before = JSON.stringify(pinned);
  assertThrows(() => engine.apply(pinned, { from: 76, to: 75 }), 'self-checking move');
  assert(JSON.stringify(pinned) === before, 'rejected self-check does not mutate the position');
}

function testDoubleCheck(): void {
  const doubleCheck = positionFor(
    [
      { kind: 'R', side: 1, sq: 67 },
      { kind: 'N', side: 1, sq: 66 },
      { kind: 'R', side: 0, sq: 78 },
    ],
    85,
    3,
  );
  assert(engine.isInCheck(doubleCheck, 0), 'double-check fixture is in check');
  assert(engine.legalMoves(doubleCheck, 78).length === 0, 'non-king pieces cannot answer double check');
  assert(engine.legalMoves(doubleCheck, 85).length > 0, 'king has at least one answer to double check');
  assertAllLegalMovesResolveCheck(doubleCheck);
}

function main(): void {
  testAttackDetection();
  testEvasionResponses();
  testPinnedPieceAndSelfCheckFiltering();
  testDoubleCheck();
  console.log('B3 check detection and self-check filtering: PASS (' + checks + ' checks)');
}

main();
