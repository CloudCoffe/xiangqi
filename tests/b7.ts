import { FakeRuleEngine, INITIAL_FEN, parseFen, squareAt } from '../client/assets/scripts/core/rule-engine';
import type { Move } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

interface NotationRecord {
  name: string;
  fen: string;
  move: Move;
  expected: string;
}

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function move(fromFile: number, fromRank: number, toFile: number, toRank: number): Move {
  return { from: squareAt(fromFile, fromRank), to: squareAt(toFile, toRank) };
}

const BLACK_TO_MOVE_FEN = INITIAL_FEN.replace(' w ', ' b ');

// Twenty standard opening-book moves. Each is independently tried on the
// initial array, so the fixture remains readable and manually auditable.
const RECORDS: readonly NotationRecord[] = [
  { name: 'red central cannon right', fen: INITIAL_FEN, move: move(7, 7, 4, 7), expected: '炮二平五' },
  { name: 'red central cannon left', fen: INITIAL_FEN, move: move(1, 7, 4, 7), expected: '炮八平五' },
  { name: 'red horse right', fen: INITIAL_FEN, move: move(7, 9, 6, 7), expected: '马二进三' },
  { name: 'red horse left', fen: INITIAL_FEN, move: move(1, 9, 2, 7), expected: '马八进七' },
  { name: 'red seven pawn', fen: INITIAL_FEN, move: move(2, 6, 2, 5), expected: '兵七进一' },
  { name: 'red three pawn', fen: INITIAL_FEN, move: move(6, 6, 6, 5), expected: '兵三进一' },
  { name: 'red right rook advance', fen: INITIAL_FEN, move: move(8, 9, 8, 8), expected: '车一进一' },
  { name: 'red left rook advance', fen: INITIAL_FEN, move: move(0, 9, 0, 8), expected: '车九进一' },
  { name: 'red elephant to centre', fen: INITIAL_FEN, move: move(6, 9, 4, 7), expected: '相三进五' },
  { name: 'red advisor to centre', fen: INITIAL_FEN, move: move(5, 9, 4, 8), expected: '仕四进五' },
  { name: 'black horse right', fen: BLACK_TO_MOVE_FEN, move: move(7, 0, 6, 2), expected: '马8进7' },
  { name: 'black horse left', fen: BLACK_TO_MOVE_FEN, move: move(1, 0, 2, 2), expected: '马2进3' },
  { name: 'black cannon right', fen: BLACK_TO_MOVE_FEN, move: move(7, 2, 4, 2), expected: '炮8平5' },
  { name: 'black cannon left', fen: BLACK_TO_MOVE_FEN, move: move(1, 2, 4, 2), expected: '炮2平5' },
  { name: 'black seven pawn', fen: BLACK_TO_MOVE_FEN, move: move(6, 3, 6, 4), expected: '卒7进1' },
  { name: 'black three pawn', fen: BLACK_TO_MOVE_FEN, move: move(2, 3, 2, 4), expected: '卒3进1' },
  { name: 'black right rook advance', fen: BLACK_TO_MOVE_FEN, move: move(8, 0, 8, 1), expected: '车9进1' },
  { name: 'black left rook advance', fen: BLACK_TO_MOVE_FEN, move: move(0, 0, 0, 1), expected: '车1进1' },
  { name: 'black elephant to centre', fen: BLACK_TO_MOVE_FEN, move: move(2, 0, 4, 2), expected: '象3进5' },
  { name: 'black advisor to centre', fen: BLACK_TO_MOVE_FEN, move: move(3, 0, 4, 1), expected: '士4进5' },
];

function verifyRecord(record: NotationRecord): void {
  const position = parseFen(record.fen);
  const legal = engine.legalMoves(position).some(
    (candidate) => candidate.from === record.move.from && candidate.to === record.move.to,
  );
  assert(legal, record.name + ' is a legal move');
  const actual = engine.toChinese(record.move, position);
  assert(actual === record.expected, record.name + ' expected ' + record.expected + ', got ' + actual);
  const next = engine.apply(position, record.move);
  assert(next.ply === position.ply + 1, record.name + ' applies cleanly');
}

function main(): void {
  for (const record of RECORDS) {
    verifyRecord(record);
  }
  assert(RECORDS.length === 20, 'fixture contains 20 manual records');

  const redRooks = parseFen('3k5/9/9/9/9/R8/9/R8/9/4K4 w - - 0 1');
  assert(
    engine.toChinese(move(0, 5, 0, 4), redRooks) === '前车进一',
    'red same-file front rook uses 前',
  );
  assert(
    engine.toChinese(move(0, 7, 0, 6), redRooks) === '后车进一',
    'red same-file rear rook uses 后',
  );

  const blackPawns = parseFen('4k4/9/9/4p4/4p4/9/9/9/9/3K5 b - - 0 1');
  assert(
    engine.toChinese(move(4, 4, 4, 5), blackPawns) === '前卒进1',
    'black same-file front pawn uses 前 and Arabic numeral',
  );
  assert(
    engine.toChinese(move(4, 3, 4, 4), blackPawns) === '后卒进1',
    'black same-file rear pawn uses 后',
  );

  const backRank = parseFen('3k5/9/9/9/9/9/9/9/9/4K4 w - - 0 1');
  assert(engine.toChinese(move(4, 9, 4, 8), backRank) === '帅五进一', 'king forward notation');
  assert(engine.toChinese(move(4, 9, 3, 9), backRank) === '帅五平六', 'king horizontal notation');

  console.log('B7 Chinese notation: PASS (' + checks + ' checks, 20 records)');
}

main();