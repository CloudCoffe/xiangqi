import { createHash } from 'node:crypto';
import { FakeRuleEngine, squareAt } from '../client/assets/scripts/core/rule-engine';
import type { Move } from '../client/assets/scripts/core/types';
import {
  B7_REAL_GAMES,
  B7_REAL_GAME_COVERAGE,
  B7_REAL_GAME_MOVE_COUNT,
  B7_REAL_GAME_SOURCE_MOVES_SHA256,
} from './fixtures/b7-real-games';

const engine = new FakeRuleEngine();
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function moveFromDhtml(token: string): Move {
  return {
    from: squareAt(Number(token[0]), Number(token[1])),
    to: squareAt(Number(token[2]), Number(token[3])),
  };
}

function main(): void {
  assert(B7_REAL_GAMES.length === 20, 'fixture contains twenty complete games');
  assert(new Set(B7_REAL_GAMES.map((game) => game.sourcePath)).size === 20, 'source paths are unique');
  const sourceMoves = B7_REAL_GAMES.map((game) => game.moves).join('');
  const sourceMovesDigest = createHash('sha256').update(sourceMoves, 'utf8').digest('hex');
  assert(sourceMovesDigest === B7_REAL_GAME_SOURCE_MOVES_SHA256, 'fixture moves match the reviewed source digest');

  let totalMoves = 0;
  let front = 0;
  let rear = 0;
  let advance = 0;
  let retreat = 0;
  let horizontal = 0;
  let blackArabic = 0;

  for (const game of B7_REAL_GAMES) {
    assert(game.title.length > 0, game.sourcePath + ' has a source title');
    assert(game.event.length > 0, game.title + ' has an event');
    assert(game.date.length > 0, game.title + ' has a date');
    assert(game.red.length > 0 && game.black.length > 0, game.title + ' has both players');
    assert(game.result.length > 0, game.title + ' has a result');
    assert(game.moves.length > 0 && game.moves.length % 4 === 0, game.title + ' has complete DhtmlXQ moves');
    assert(game.expected.length === game.moves.length / 4, game.title + ' has one notation string per move');

    let position = engine.initial();
    for (let offset = 0, index = 0; offset < game.moves.length; offset += 4, index += 1) {
      const token = game.moves.slice(offset, offset + 4);
      const move = moveFromDhtml(token);
      const legal = engine.legalMoves(position, move.from).some((candidate) => candidate.to === move.to);
      assert(legal, game.title + ' move ' + String(index + 1) + ' (' + token + ') is legal');
      const actual = engine.toChinese(move, position);
      const expected = game.expected[index];
      assert(
        actual === expected,
        game.title + ' move ' + String(index + 1) + ' expected ' + expected + ', got ' + actual,
      );
      position = engine.apply(position, move);
      totalMoves += 1;

      if (expected.startsWith('前')) {
        front += 1;
      }
      if (expected.startsWith('后')) {
        rear += 1;
      }
      if (expected.includes('进')) {
        advance += 1;
      }
      if (expected.includes('退')) {
        retreat += 1;
      }
      if (expected.includes('平')) {
        horizontal += 1;
      }
      if (/^[马炮车卒士象将].*[1-9]$/.test(expected)) {
        blackArabic += 1;
      }
    }
  }

  assert(totalMoves === B7_REAL_GAME_MOVE_COUNT, 'fixture move total matches its declaration');
  assert(front >= 1, 'real games exercise same-file front pieces');
  assert(rear >= 1, 'real games exercise same-file rear pieces');
  assert(advance >= 1 && retreat >= 1 && horizontal >= 1, 'real games exercise 进, 退 and 平 continuously');
  assert(blackArabic >= 1, 'real games exercise Black Arabic destination and step numerals');
  assert(front === B7_REAL_GAME_COVERAGE.front, 'front-piece coverage matches fixture declaration');
  assert(rear === B7_REAL_GAME_COVERAGE.rear, 'rear-piece coverage matches fixture declaration');
  assert(advance === B7_REAL_GAME_COVERAGE.advance, 'advance coverage matches fixture declaration');
  assert(retreat === B7_REAL_GAME_COVERAGE.retreat, 'retreat coverage matches fixture declaration');
  assert(horizontal === B7_REAL_GAME_COVERAGE.horizontal, 'horizontal coverage matches fixture declaration');
  assert(blackArabic === B7_REAL_GAME_COVERAGE.blackArabic, 'Black Arabic coverage matches fixture declaration');

  console.log(
    'B7 real games: PASS (' +
      String(B7_REAL_GAMES.length) +
      ' games, ' +
      String(totalMoves) +
      ' moves; 前 ' +
      String(front) +
      ', 后 ' +
      String(rear) +
      ', 进 ' +
      String(advance) +
      ', 退 ' +
      String(retreat) +
      ', 平 ' +
      String(horizontal) +
      ', Black Arabic ' +
      String(blackArabic) +
      '; checks ' +
      String(checks) +
      ')',
  );
}

main();