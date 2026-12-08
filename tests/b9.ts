import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import { AI_DIFFICULTIES, SimpleAi, moveToUci } from '../client/assets/scripts/ai/simple-ai';
import type { Move } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

async function randomMoveFor(level: 1 | 2 | 3 | 4 | 5): Promise<Move> {
  const ai = new SimpleAi(engine, { random: () => 0.75 });
  const move = await ai.bestMove(engine.initial(), { level, timeMs: 10000 });
  ai.dispose();
  await ai.whenClosed();
  return move;
}

async function main(): Promise<void> {
  const levels = [1, 2, 3, 4, 5] as const;
  const profiles = levels.map((level) => AI_DIFFICULTIES[level]);
  assert(profiles.every((profile, index) => profile.level === levels[index]), 'all five levels have profiles');
  assert(new Set(profiles.map((profile) => profile.timeMs)).size === 5, 'time budgets are distinct');
  assert(new Set(profiles.map((profile) => profile.depth)).size === 5, 'search depths are distinct');
  assert(new Set(profiles.map((profile) => profile.randomPool)).size === 5, 'random pools are distinct');
  assert(profiles[0].timeMs <= 300, 'novice profile is capped at 300ms');

  const moves = await Promise.all(levels.map((level) => randomMoveFor(level)));
  assert(new Set(moves.map(moveToUci)).size === 5, 'same opening and random source selects different fallback moves by level');

  const startedAt = Date.now();
  const novice = new SimpleAi(engine, { random: () => 0.5 });
  const noviceMove = await novice.bestMove(engine.initial(), { level: 1, timeMs: 5000 });
  const elapsed = Date.now() - startedAt;
  novice.dispose();
  await novice.whenClosed();
  assert(engine.legalMoves(engine.initial()).some((move) => moveToUci(move) === moveToUci(noviceMove)), 'novice returns a legal move');
  assert(elapsed < 300, 'novice fallback returns within 300ms');

  console.log('B9 five AI difficulties: PASS (' + checks + ' checks, novice ' + elapsed + 'ms)');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exitCode = 1;
});