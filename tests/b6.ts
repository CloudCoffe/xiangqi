import { FakeRuleEngine, parseFen } from '../client/assets/scripts/core/rule-engine';
import type { GameResult, Move, Position } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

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

function move(from: number, to: number): Move {
  return { from, to };
}

function playCycles(startFen: string, cycle: readonly Move[], count: number): { position: Position; history: string[] } {
  let position = parseFen(startFen);
  const history = [position.fen];
  for (let cycleIndex = 0; cycleIndex < count; cycleIndex += 1) {
    for (const candidate of cycle) {
      position = engine.apply(position, candidate);
      history.push(position.fen);
    }
  }
  return { position, history };
}

function verifyCycle(name: string, startFen: string, cycle: readonly Move[], expected: GameResult): void {
  const run = playCycles(startFen, cycle, 3);
  assertResult(engine.result(run.position, run.history), expected, name);
}

function main(): void {
  // Red checks on every move of the cycle while black only evades. Under
  // Chinese rules the perpetual-checking side loses.
  verifyCycle(
    'red perpetual check loses',
    '3k5/3R5/9/9/9/9/9/9/9/5K3 b - - 0 1',
    [move(3, 4), move(12, 13), move(4, 3), move(13, 12)],
    { type: 'win', winner: 1, reason: 'perpetual' },
  );

  // The colour-reversed cycle proves that black is the offending side.
  verifyCycle(
    'black perpetual check loses',
    '5k3/9/9/9/9/9/9/9/3r5/3K5 w - - 0 1',
    [move(84, 85), move(75, 76), move(85, 84), move(76, 75)],
    { type: 'win', winner: 0, reason: 'perpetual' },
  );

  // Quiet rook shuffles repeat a position without either side checking.
  verifyCycle(
    'quiet threefold repetition draws',
    'r3k4/9/9/9/9/9/9/9/R8/3K5 w - - 0 1',
    [move(72, 63), move(0, 9), move(63, 72), move(9, 0)],
    { type: 'draw', reason: 'repetition' },
  );

  let natural = parseFen('r3k4/9/9/9/9/9/9/9/R8/3K5 w - - 119 60');
  natural = engine.apply(natural, move(72, 63));
  assert(natural.halfmoveClock === 120, 'non-capture increments halfmove clock to 120');
  assertResult(engine.result(natural, []), { type: 'draw', reason: 'sixty' }, 'sixty-move draw');

  const ongoing = playCycles(
    'r3k4/9/9/9/9/9/9/9/R8/3K5 w - - 0 1',
    [move(72, 63), move(0, 9), move(63, 72), move(9, 0)],
    1,
  );
  assertResult(
    engine.result(ongoing.position, ongoing.history),
    { type: 'none' },
    'two occurrences do not trigger repetition',
  );

  console.log('B6 repetition/perpetual/sixty: PASS (' + checks + ' checks, 3 cycles)');
}

main();