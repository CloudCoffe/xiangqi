import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import type { GameResult, Position } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

interface MateCase {
  name: string;
  fen: string;
}

const CHECKMATES: MateCase[] = [
  { name: 'double-rook ladder', fen: '3k5/9/9/9/9/9/9/4rr3/9/4K4 w - - 0 1' },
  { name: 'rook and horse', fen: '3k5/9/9/9/9/9/9/4r1n2/9/4K4 w - - 0 1' },
  { name: 'rook plus file rook', fen: '3k5/9/9/9/9/9/9/4r4/5r3/4K4 w - - 0 1' },
  { name: 'rook plus pawn', fen: '3k5/9/9/9/9/9/9/4r4/5p3/4K4 w - - 0 1' },
  { name: 'rook and knight corner', fen: '3k5/9/9/9/9/9/9/4r4/7n1/4K4 w - - 0 1' },
  { name: 'rook on left palace file', fen: '3k5/9/9/9/9/9/9/4r4/9/2r1K4 w - - 0 1' },
  { name: 'rook on king file', fen: '3k5/9/9/9/9/9/9/4r4/9/3rK4 w - - 0 1' },
  { name: 'cannon and horse', fen: '3k5/9/9/9/9/9/4c4/4n4/9/4K4 w - - 0 1' },
  { name: 'double rook opposite files', fen: '3k5/9/9/9/9/9/4r4/5r3/9/4K4 w - - 0 1' },
  { name: 'horse and rook', fen: '3k5/9/9/9/9/9/9/6n2/4r4/4K4 w - - 0 1' },
];

const STALEMATES: MateCase[] = [
  { name: 'cannon and rook', fen: '3kc4/9/9/9/9/9/9/9/5r3/4K4 w - - 0 1' },
  { name: 'cannon and horse', fen: '3kc4/9/9/9/9/9/9/6n2/9/4K4 w - - 0 1' },
  { name: 'two rooks', fen: '3k1r3/9/9/9/9/9/9/9/3r5/4K4 w - - 0 1' },
];

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function assertResult(actual: GameResult, expected: GameResult, label: string): void {
  assert(actual.type === expected.type, label + ' type');
  assert(actual.winner === expected.winner, label + ' winner');
  assert(actual.reason === expected.reason, label + ' reason');
}

function parseCase(testCase: MateCase): Position {
  try {
    return engine.fromFen(testCase.fen);
  } catch (error) {
    throw new Error(testCase.name + ' has an invalid fixture: ' + String(error));
  }
}

function main(): void {
  assert(engine.result(engine.initial(), []).type === 'none', 'ongoing initial position is none');

  for (const testCase of CHECKMATES) {
    const position = parseCase(testCase);
    assert(engine.isInCheck(position, 0), testCase.name + ' is in check');
    assert(engine.legalMoves(position).length === 0, testCase.name + ' has no legal replies');
    assertResult(
      engine.result(position, []),
      { type: 'win', winner: 1, reason: 'checkmate' },
      testCase.name,
    );
  }

  for (const testCase of STALEMATES) {
    const position = parseCase(testCase);
    assert(!engine.isInCheck(position, 0), testCase.name + ' is not in check');
    assert(engine.legalMoves(position).length === 0, testCase.name + ' has no legal replies');
    assertResult(
      engine.result(position, []),
      { type: 'win', winner: 1, reason: 'stalemate' },
      testCase.name,
    );
  }

  console.log(
    'B4 checkmate/stalemate: PASS (' +
      checks +
      ' checks, ' +
      CHECKMATES.length +
      ' mates, ' +
      STALEMATES.length +
      ' stalemates)',
  );
}

main();
