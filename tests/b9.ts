import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import { AI_DIFFICULTIES, SimpleAi, moveToUci } from '../client/assets/scripts/ai/simple-ai';
import type { Move, Position } from '../client/assets/scripts/core/types';

const engine = new FakeRuleEngine();
const MATE_IN_ONE_FEN = 'R1C1k4/9/6N2/9/4P4/9/9/9/9/4K4 w - - 0 1';
const FREE_ROOK_FEN = '4k4/9/r8/9/4P4/9/R8/9/9/4K4 w - - 0 1';
const DEFENDED_PAWN_FEN = 'r3k4/9/9/p8/4P4/9/R8/9/9/4K4 w - - 0 1';
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

interface Decision {
  position: Position;
  move: Move;
  elapsedMs: number;
  processId: number | null;
  resourceLoads: number;
  transportFactories: number;
}

function isLegal(position: Position, move: Move): boolean {
  return engine.legalMoves(position).some(
    (candidate) =>
      candidate.from === move.from &&
      candidate.to === move.to &&
      candidate.capture === move.capture,
  );
}

async function decide(
  fen: string,
  level: 1 | 2 | 3 | 4 | 5,
  timeMs: number,
  random: () => number = () => 0.75,
): Promise<Decision> {
  const position = engine.fromFen(fen);
  let resourceLoads = 0;
  let transportFactories = 0;
  const ai = new SimpleAi(engine, {
    loadResources: async () => {
      resourceLoads += 1;
      return null;
    },
    createTransport: () => {
      transportFactories += 1;
      throw new Error('fallback test must not create a UCI transport');
    },
    random,
  });
  const startedAt = Date.now();
  const move = await ai.bestMove(position, { level, timeMs });
  const elapsedMs = Date.now() - startedAt;
  const processId = ai.processId;
  ai.dispose();
  await ai.whenClosed();
  assert(resourceLoads === 1, 'level ' + level + ' checks Pikafish availability once');
  assert(transportFactories === 0, 'level ' + level + ' uses no Pikafish transport when resources are absent');
  assert(processId === null, 'level ' + level + ' starts no Pikafish process');
  assert(isLegal(position, move), 'level ' + level + ' returns a RuleEngine-legal move');
  return { position, move, elapsedMs, processId, resourceLoads, transportFactories };
}

function isCheckmate(position: Position, move: Move): boolean {
  const after = engine.apply(position, move);
  const result = engine.result(after, [position.fen]);
  return result.type === 'win' && result.winner === position.side && result.reason === 'checkmate';
}

function testProfiles(): void {
  const levels = [1, 2, 3, 4, 5] as const;
  const profiles = levels.map((level) => AI_DIFFICULTIES[level]);
  assert(profiles.every((profile, index) => profile.level === levels[index]), 'all five levels have profiles');
  assert(new Set(profiles.map((profile) => profile.timeMs)).size === 5, 'time budgets are distinct');
  assert(new Set(profiles.map((profile) => profile.depth)).size === 5, 'Pikafish depths remain distinct');
  assert(new Set(profiles.map((profile) => profile.fallbackDepth)).size === 5, 'fallback search depths are distinct');
  assert(new Set(profiles.map((profile) => profile.randomPool)).size === 5, 'random pools are distinct');
  assert(profiles.every((profile) => profile.fallbackDepth === profile.level), 'fallback depth increases once per level');
  assert(profiles[0].timeMs <= 300, 'novice profile is capped at 300ms');
}

async function testDifferentLevelsOnSamePosition(): Promise<void> {
  const levels = [1, 2, 3, 4, 5] as const;
  const decisions: Decision[] = [];
  for (const level of levels) {
    decisions.push(await decide(engine.initial().fen, level, 100, () => 0.75));
  }
  const moves = decisions.map((decision) => moveToUci(decision.move));
  assert(new Set(moves).size === levels.length, 'same opening and random source selects different fallback moves at all five levels');
  console.log('B9 level moves @100ms: ' + moves.join(', '));
}

async function testEasyLevelRandomness(): Promise<void> {
  const randoms = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
  const moves: string[] = [];
  for (const random of randoms) {
    const decision = await decide(engine.initial().fen, 1, 60, () => random);
    moves.push(moveToUci(decision.move));
  }
  assert(new Set(moves).size >= 3, 'novice level has visible random variation inside its ranked pool');
}

async function testHardLevelQuality(): Promise<void> {
  const mates: string[] = [];
  const captures: string[] = [];
  for (const level of [4, 5] as const) {
    const mateDecision = await decide(MATE_IN_ONE_FEN, level, 250, () => 0.75);
    assert(isCheckmate(mateDecision.position, mateDecision.move), 'level ' + level + ' finds a checkmate in one');
    mates.push(moveToUci(mateDecision.move));

    const captureDecision = await decide(FREE_ROOK_FEN, level, 250, () => 0.75);
    assert(moveToUci(captureDecision.move) === 'a3a7', 'level ' + level + ' takes the free high-value rook');
    const target = captureDecision.position.pieces.find((piece) => piece.sq === captureDecision.move.to);
    assert(
      target !== undefined && target.kind === 'R' && target.side === 1 && captureDecision.move.capture === target.id,
      'level ' + level + ' records the high-value rook capture id',
    );
    captures.push(moveToUci(captureDecision.move));
  }
  assert(mates.every((move) => move.length === 4), 'both hard levels return a mate move');
  assert(captures.every((move) => move === 'a3a7'), 'both hard levels return the high-value capture');

  const riskDecision = await decide(DEFENDED_PAWN_FEN, 5, 250, () => 0.75);
  assert(moveToUci(riskDecision.move) !== 'a3a6', 'hard level avoids losing a rook to recapture a defended pawn');
}

function midgameFen(): string {
  let position = engine.initial();
  for (let ply = 0; ply < 12; ply += 1) {
    const moves = engine.legalMoves(position);
    if (moves.length === 0) {
      break;
    }
    position = engine.apply(position, moves[(ply * 7 + 3) % moves.length]);
  }
  return position.fen;
}

async function testAllLevelsLegal(): Promise<void> {
  const fens = [engine.initial().fen, midgameFen(), MATE_IN_ONE_FEN, FREE_ROOK_FEN];
  for (const fen of fens) {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const decision = await decide(fen, level, 50, () => 0.5);
      assert(decision.elapsedMs >= 0, 'level ' + level + ' reports a non-negative decision delay');
    }
  }
}

async function testSlowAvailabilityProbeBudget(): Promise<void> {
  let probeStarted = false;
  const ai = new SimpleAi(engine, {
    random: () => 0.5,
    loadResources: async () => {
      probeStarted = true;
      await new Promise<void>((resolve) => setTimeout(resolve, 250));
      return null;
    },
    createTransport: () => {
      throw new Error('slow probe must not create a transport');
    },
  });
  const position = engine.initial();
  const startedAt = Date.now();
  const move = await ai.bestMove(position, { level: 5, timeMs: 60 });
  const elapsedMs = Date.now() - startedAt;
  assert(probeStarted, 'slow availability test starts the Pikafish probe');
  assert(elapsedMs <= 110, 'a stalled Pikafish probe does not consume the fallback decision budget');
  assert(isLegal(position, move), 'slow availability probe still returns a legal fallback move');
  assert(ai.processId === null, 'slow unavailable probe starts no Pikafish process');
  ai.dispose();
  await ai.whenClosed();
}

async function testTimeBudgets(): Promise<void> {
  const budgets = [60, 80, 100, 120, 140] as const;
  const levels = [1, 2, 3, 4, 5] as const;
  const timings: string[] = [];
  for (let index = 0; index < levels.length; index += 1) {
    const level = levels[index];
    const budget = budgets[index];
    const decision = await decide(engine.initial().fen, level, budget, () => 0.5);
    timings.push('L' + level + '=' + decision.elapsedMs + '/' + budget + 'ms');
    assert(decision.elapsedMs <= budget + 50, 'level ' + level + ' respects the ' + budget + 'ms decision budget');
    assert(isLegal(decision.position, decision.move), 'level ' + level + ' stays legal under a tight time budget');
  }
  console.log('B9 tight-budget timings: ' + timings.join(', '));
}

async function testMissingAbortControllerFallback(): Promise<void> {
  const host = globalThis as unknown as { AbortController?: typeof AbortController };
  const originalAbortController = host.AbortController;
  let ai: SimpleAi | null = null;
  try {
    delete host.AbortController;
    assert(host.AbortController === undefined, 'test removes the host AbortController');

    const position = engine.initial();
    ai = new SimpleAi(engine, { random: () => 0.5 });
    const move = await ai.bestMove(position, { level: 3, timeMs: 80 });
    assert(isLegal(position, move), 'SimpleAi still returns a legal fallback move without AbortController');
    assert(ai.processId === null, 'missing AbortController does not start a Pikafish process');
  } finally {
    if (ai !== null) {
      ai.dispose();
      await ai.whenClosed();
    }
    if (originalAbortController === undefined) {
      delete host.AbortController;
    } else {
      host.AbortController = originalAbortController;
    }
  }
}

async function main(): Promise<void> {
  testProfiles();
  await testMissingAbortControllerFallback();
  await testDifferentLevelsOnSamePosition();
  await testEasyLevelRandomness();
  await testHardLevelQuality();
  await testSlowAvailabilityProbeBudget();
  await testAllLevelsLegal();
  await testTimeBudgets();
  console.log('B9 five AI difficulties: PASS (' + checks + ' checks, no-Pikafish fallback)');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exitCode = 1;
});
