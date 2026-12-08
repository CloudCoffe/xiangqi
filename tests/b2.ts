import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import type { Piece, PieceKind, Position, Side } from '../client/assets/scripts/core/types';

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
  if (blackKingSq === 5 && !extras.some((piece) => piece.sq === 50)) {
    place({ kind: 'P', side: 0, sq: 50 }, 'flying-general screen');
  }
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

function assertMoves(
  label: string,
  extras: readonly ExtraPiece[],
  from: number,
  expected: readonly number[],
  options: { redKingSq?: number; blackKingSq?: number; side?: Side; captureAt?: number } = {},
): void {
  const position = positionFor(extras, options.redKingSq, options.blackKingSq, options.side);
  const moves = engine.legalMoves(position, from);
  const actual = moves.map((move) => move.to).sort((a, b) => a - b);
  const wanted = expected.slice().sort((a, b) => a - b);
  assert(JSON.stringify(actual) === JSON.stringify(wanted), label + ' destinations');
  if (options.captureAt !== undefined) {
    const captureMove = moves.find((move) => move.to === options.captureAt);
    const target = position.pieces.find((piece) => piece.sq === options.captureAt);
    assert(
      captureMove !== undefined && target !== undefined && captureMove.capture === target.id,
      label + ' carries the capture id',
    );
  }
}

function assertInitialPerformance(): void {
  const initial = engine.initial();
  assert(initial.pieces.length === 32, 'performance position has 32 pieces');
  const initialMoves = engine.legalMoves(initial);
  assert(initialMoves.length === 44, 'initial position generates 44 pseudo-legal moves');
  for (let warmup = 0; warmup < 50; warmup += 1) {
    engine.legalMoves(initial);
  }
  const iterations = 2000;
  const start = performance.now();
  for (let index = 0; index < iterations; index += 1) {
    engine.legalMoves(initial);
  }
  const averageMs = (performance.now() - start) / iterations;
  assert(averageMs <= 1, '32-piece generation average is <= 1ms (' + averageMs.toFixed(4) + 'ms)');
  console.log('B2 initial generation average: ' + averageMs.toFixed(4) + 'ms');
}

function testKings(): void {
  assertMoves('king palace center', [], 85, [76, 84, 86]);
  assertMoves('king left edge', [], 84, [75, 85], { redKingSq: 84 });
  assertMoves('king palace top', [], 76, [67, 75, 77, 85], { redKingSq: 76 });
  assertMoves('king blocked forward', [{ kind: 'R', side: 0, sq: 76 }], 85, [84, 86]);
  assertMoves(
    'king captures palace intruder',
    [{ kind: 'N', side: 1, sq: 76 }],
    85,
    [76, 84, 86],
    { captureAt: 76 },
  );
}

function testAdvisors(): void {
  assertMoves('advisor center', [{ kind: 'A', side: 0, sq: 76 }], 76, [66, 68, 84, 86]);
  assertMoves('advisor left corner', [{ kind: 'A', side: 0, sq: 84 }], 84, [76]);
  assertMoves('advisor right corner', [{ kind: 'A', side: 0, sq: 86 }], 86, [76]);
  assertMoves('advisor blocked', [{ kind: 'A', side: 0, sq: 76 }, { kind: 'R', side: 0, sq: 66 }], 76, [68, 84, 86]);
  assertMoves('advisor sees occupied king square', [{ kind: 'A', side: 0, sq: 75 }], 75, [67]);
}

function testElephants(): void {
  assertMoves('elephant back left', [{ kind: 'B', side: 0, sq: 83 }], 83, [63, 67]);
  assertMoves('elephant center', [{ kind: 'B', side: 0, sq: 67 }], 67, [47, 51, 83, 87]);
  assertMoves('elephant back right', [{ kind: 'B', side: 0, sq: 87 }], 87, [67, 71]);
  assertMoves('elephant eye blocked', [{ kind: 'B', side: 0, sq: 67 }, { kind: 'N', side: 0, sq: 75 }], 67, [47, 51, 87]);
  assertMoves('elephant cannot cross river', [{ kind: 'B', side: 0, sq: 47 }], 47, [63, 67]);
}

function testHorses(): void {
  const allHorseMoves = [39, 41, 47, 51, 65, 69, 75, 77];
  assertMoves('horse center all legs open', [{ kind: 'N', side: 0, sq: 58 }], 58, allHorseMoves);
  assertMoves('horse corner', [{ kind: 'N', side: 0, sq: 81 }], 81, [64, 74]);
  assertMoves('horse leg blocked', [{ kind: 'N', side: 0, sq: 58 }, { kind: 'P', side: 0, sq: 59 }], 58, [39, 41, 47, 65, 75, 77]);
  assertMoves('horse landing occupied by friend', [{ kind: 'N', side: 0, sq: 58 }, { kind: 'R', side: 0, sq: 77 }], 58, [39, 41, 47, 51, 65, 69, 75]);
  assertMoves(
    'horse captures enemy landing',
    [{ kind: 'N', side: 0, sq: 58 }, { kind: 'R', side: 1, sq: 77 }],
    58,
    allHorseMoves,
    { captureAt: 77 },
  );
}

function testRooks(): void {
  assertMoves('rook center open', [{ kind: 'R', side: 0, sq: 40 }], 40, [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44, 49, 58, 67, 76]);
  assertMoves('rook stopped by friend', [{ kind: 'R', side: 0, sq: 40 }, { kind: 'P', side: 0, sq: 49 }], 40, [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44]);
  assertMoves(
    'rook captures then stops',
    [{ kind: 'R', side: 0, sq: 40 }, { kind: 'P', side: 1, sq: 49 }],
    40,
    [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44, 49],
    { captureAt: 49 },
  );
  assertMoves('rook corner', [{ kind: 'R', side: 0, sq: 81 }], 81, [0, 9, 18, 27, 36, 45, 54, 63, 72, 82, 83, 84]);
  assertMoves(
    'rook surrounded',
    [
      { kind: 'R', side: 0, sq: 40 },
      { kind: 'P', side: 0, sq: 39 },
      { kind: 'P', side: 0, sq: 41 },
      { kind: 'P', side: 0, sq: 49 },
      { kind: 'P', side: 0, sq: 31 },
    ],
    40,
    [],
  );
}

function testCannons(): void {
  assertMoves('cannon open', [{ kind: 'C', side: 0, sq: 40 }], 40, [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44, 49, 58, 67, 76]);
  assertMoves(
    'cannon captures over screen',
    [{ kind: 'C', side: 0, sq: 40 }, { kind: 'P', side: 0, sq: 49 }, { kind: 'N', side: 1, sq: 58 }],
    40,
    [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44, 58],
    { captureAt: 58 },
  );
  assertMoves(
    'cannon cannot capture own beyond screen',
    [{ kind: 'C', side: 0, sq: 40 }, { kind: 'P', side: 0, sq: 49 }, { kind: 'N', side: 0, sq: 58 }],
    40,
    [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44],
  );
  assertMoves(
    'cannon screen with no enemy beyond',
    [{ kind: 'C', side: 0, sq: 40 }, { kind: 'P', side: 0, sq: 49 }],
    40,
    [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44],
  );
  assertMoves(
    'cannon cannot capture without screen',
    [{ kind: 'C', side: 0, sq: 40 }, { kind: 'P', side: 1, sq: 49 }],
    40,
    [4, 13, 22, 31, 36, 37, 38, 39, 41, 42, 43, 44],
  );
}

function testPawns(): void {
  assertMoves('red pawn before river', [{ kind: 'P', side: 0, sq: 58 }], 58, [49]);
  assertMoves('red pawn one rank before river', [{ kind: 'P', side: 0, sq: 49 }], 49, [40]);
  assertMoves('red pawn after river', [{ kind: 'P', side: 0, sq: 40 }], 40, [31, 39, 41]);
  assertMoves('black pawn before river', [{ kind: 'P', side: 1, sq: 31 }], 31, [40], { side: 1 });
  assertMoves('black pawn after river', [{ kind: 'P', side: 1, sq: 49 }], 49, [48, 50, 58], { side: 1 });
}

function main(): void {
  assertInitialPerformance();
  testKings();
  testAdvisors();
  testElephants();
  testHorses();
  testRooks();
  testCannons();
  testPawns();

  const initial = engine.initial();
  const redHorse = initial.pieces.find((piece) => piece.side === 0 && piece.kind === 'N');
  const blackMoves = redHorse ? engine.legalMoves({ ...initial, side: 1 }, redHorse.sq) : [];
  assert(blackMoves.length === 0, 'from-square on the non-moving side returns no moves');

  console.log('B2 seven-piece move generation: PASS (' + checks + ' checks)');
}

main();
