import { FakeRuleEngine, perft } from '../client/assets/scripts/core/rule-engine';
import { defaultEndgameCatalog } from '../client/assets/scripts/data/endgames';
import type { Position } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

const PERFT_BASELINE = [44, 1920, 79666, 3290240] as const;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function checkPosition(position: Position, label: string): void {
  assert(position.fen.length > 0, label + ' has a FEN');
  assert(position.pieces.filter((piece) => piece.kind === 'K').length === 2, label + ' keeps both kings');
  const legal = engine.legalMoves(position);
  const keys = new Set(legal.map((move) => move.from + ':' + move.to));
  assert(keys.size === legal.length, label + ' has no duplicate legal moves');
  for (const move of legal) {
    const next = engine.apply(position, move);
    assert(next.ply === position.ply + 1, label + ' move advances ply');
    assert(next.fen.length > 0, label + ' move serializes a FEN');
  }
  const result = engine.result(position, [position.fen]);
  assert(result.type === 'none' || result.type === 'win' || result.type === 'draw', label + ' result is well formed');
}

function main(): void {
  for (let depth = 1; depth <= PERFT_BASELINE.length; depth += 1) {
    const startedAt = Date.now();
    const actual = perft(engine, engine.initial(), depth);
    const elapsed = Date.now() - startedAt;
    assert(actual === PERFT_BASELINE[depth - 1], 'perft(' + depth + ') matches baseline');
    console.log('B11 perft(' + depth + '): ' + actual + ' (' + elapsed + 'ms)');
  }

  const catalog = defaultEndgameCatalog();
  const levels = catalog.list();
  const regression: Position[] = [];
  for (const level of levels) {
    const base = engine.fromFen(level.fen);
    regression.push(base);
    const first = engine.legalMoves(base)[0];
    if (first !== undefined) {
      const after = engine.apply(base, first);
      if (!regression.some((position) => position.fen === after.fen)) {
        regression.push(after);
      }
    }
  }
  assert(regression.length >= 30, 'endgame regression set contains at least 30 positions');
  for (let index = 0; index < regression.length; index += 1) {
    checkPosition(regression[index], 'endgame regression ' + index);
  }

  console.log('B11 perft/endgame regression: PASS (' + checks + ' checks, ' + regression.length + ' positions)');
}

main();