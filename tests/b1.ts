import {
  FakeRuleEngine,
  INITIAL_FEN,
  parseFen,
  serializeFen,
  clonePosition,
} from '../client/assets/scripts/core/rule-engine';

let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function expectThrows(action: () => unknown, label: string): void {
  let thrown: unknown = null;
  try {
    action();
  } catch (error) {
    thrown = error;
  }
  assert(thrown instanceof Error && thrown.message.length > 0, label + ' throws an Error');
}

function main(): void {
  const engine = new FakeRuleEngine();
  const initial = engine.initial();

  assert(initial.fen === INITIAL_FEN, 'initial FEN is the canonical Xiangqi FEN');
  assert(initial.pieces.length === 32, 'initial position has 32 pieces');
  assert(initial.side === 0 && initial.ply === 0 && initial.halfmoveClock === 0, 'initial counters match FEN');
  assert(initial.pieces.some((piece) => piece.sq === 0 && piece.kind === 'R' && piece.side === 1), 'square 0 is black rook');
  assert(initial.pieces.some((piece) => piece.sq === 4 && piece.kind === 'K' && piece.side === 1), 'square 4 is black king');
  assert(initial.pieces.some((piece) => piece.sq === 81 && piece.kind === 'R' && piece.side === 0), 'square 81 is red rook');
  assert(initial.pieces.some((piece) => piece.sq === 85 && piece.kind === 'K' && piece.side === 0), 'square 85 is red king');

  let current = initial;
  for (let index = 0; index < 1000; index += 1) {
    const encoded = engine.toFen(current);
    const decoded = engine.fromFen(encoded);
    assert(decoded.fen === encoded, 'round trip preserves FEN at iteration ' + index);
    assert(decoded.side === current.side, 'round trip preserves side at iteration ' + index);
    assert(decoded.ply === current.ply, 'round trip preserves ply at iteration ' + index);
    assert(decoded.halfmoveClock === current.halfmoveClock, 'round trip preserves halfmove clock at iteration ' + index);
    assert(JSON.stringify(decoded.pieces) === JSON.stringify(current.pieces), 'round trip preserves pieces at iteration ' + index);
    current = decoded;
  }

  const aliasFen = INITIAL_FEN.replace(' w ', ' r ');
  assert(parseFen(aliasFen).fen === INITIAL_FEN, 'common red-to-move alias normalizes to w');
  assert(parseFen(INITIAL_FEN.replace(' 0 1', ' 12 34')).fen.includes(' 12 34'), 'halfmove and fullmove are preserved');

  const clone = clonePosition(initial);
  clone.pieces[0].sq = 7;
  assert(initial.pieces[0].sq !== 7, 'clonePosition copies piece objects');

  const malformedFormat = [
    '9/9/9/9/9/9/9/9/9 w - - 0 1',
    '9/9/9/9/9/9/9/9/9/9/9 w - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR x - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w x - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - x 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - -1 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 0',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1 extra',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNQ w - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKAB10 w - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKAB11 w - - 0 1',
  ];
  for (let index = 0; index < malformedFormat.length; index += 1) {
    expectThrows(() => parseFen(malformedFormat[index]), 'malformed format case ' + index);
  }

  const invalidPieceSets = [
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/R1BA1AB1R w - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/3K5/RNBAKABNR w - - 0 1',
    'rnbakabnr/9/1c5c1/p1p1p1p1p/9/P8/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1',
    'k8/9/9/9/9/9/9/9/9/4K4 w - - 0 1',
    'k3a4/9/9/9/9/9/9/9/9/4K4 w - - 0 1',
    '4k4/9/9/9/9/b8/9/9/9/4K4 w - - 0 1',
    '4k4/9/9/9/9/9/9/P8/9/4K4 w - - 0 1',
  ];
  for (let index = 0; index < invalidPieceSets.length; index += 1) {
    expectThrows(() => parseFen(invalidPieceSets[index]), 'invalid piece set case ' + index);
  }

  expectThrows(() => serializeFen({ ...initial, pieces: initial.pieces.filter((piece) => piece.kind !== 'K') }), 'missing king serialization');
  expectThrows(() => serializeFen({ ...initial, pieces: initial.pieces.concat(initial.pieces[0]) }), 'duplicate piece serialization');

  const whiteAtBlackBottom = parseFen('4k4/9/9/9/4P4/9/9/9/9/4K4 b - - 7 20');
  assert(whiteAtBlackBottom.side === 1 && whiteAtBlackBottom.ply === 39, 'side and fullmove derive ply');
  assert(serializeFen(whiteAtBlackBottom) === '4k4/9/9/9/4P4/9/9/9/9/4K4 b - - 7 20', 'serialization is stable');

  console.log('B1 board/FEN: PASS (' + checks + ' checks)');
}

main();
