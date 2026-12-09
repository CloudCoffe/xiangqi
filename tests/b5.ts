import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import type { Move, Position } from '../client/assets/scripts/core/types';
import { PikafishEngine, UciTimeoutError } from '../client/assets/scripts/ai/pikafish-engine';
import {
  moveToUci,
  SimpleAi,
} from '../client/assets/scripts/ai/simple-ai';
import {
  createNodePikafishTransport,
  loadNodePikafishResources,
} from '../client/assets/scripts/ai/node-pikafish';
import type { PikafishResources } from '../client/assets/scripts/ai/uci-transport';
import * as path from 'node:path';

const engine = new FakeRuleEngine();
const projectRoot = path.resolve(__dirname, '..', '..', '..');
const fixturePath = path.join(projectRoot, 'tests', 'fixtures', 'fake-uci-engine.js');
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

function isLegal(position: Position, move: Move): boolean {
  return engine.legalMoves(position).some(
    (candidate) =>
      candidate.from === move.from &&
      candidate.to === move.to &&
      candidate.capture === move.capture,
  );
}

function fakeResources(extraEnv: Record<string, string>): PikafishResources {
  return {
    executablePath: process.execPath,
    args: [fixturePath],
    cwd: projectRoot,
    env: { ...process.env, ...extraEnv },
  };
}

function makeAi(resources: PikafishResources): SimpleAi {
  return new SimpleAi(engine, {
    loadResources: async () => resources,
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 2000,
  });
}

function isPidRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as { code?: string }).code !== 'ESRCH';
  }
}

async function waitForPid(ai: SimpleAi, label: string): Promise<number> {
  const deadline = Date.now() + 1000;
  while (Date.now() < deadline) {
    const pid = ai.processId;
    if (pid !== null) {
      return pid;
    }
    await delay(10);
  }
  throw new Error('assertion failed: ' + label + ' starts a process');
}

function forceKill(pid: number): void {
  if (!isPidRunning(pid)) {
    return;
  }
  try {
    process.kill(pid, 'SIGKILL');
  } catch {
    // The test is already finished with this process if it exited in a race.
  }
}

async function expectAbort(promise: Promise<unknown>, label: string): Promise<void> {
  let caught: unknown = null;
  try {
    await promise;
  } catch (error) {
    caught = error;
  }
  assert(
    caught !== null && (caught as { name?: string }).name === 'AbortError',
    label + ' rejects with AbortError',
  );
}

function fixedPositions(): Position[] {
  const positions: Position[] = [];
  let current = engine.initial();
  positions.push(current);
  for (let index = 0; index < 4; index += 1) {
    const replies = engine.legalMoves(current);
    assert(replies.length > 0, 'fixed fixture position ' + index + ' has a reply');
    current = engine.apply(current, replies[0]);
    positions.push(current);
  }
  return positions;
}

async function testFiveFixedPositions(): Promise<void> {
  const positions = fixedPositions();
  const expectedMoves = positions.map((position) => engine.legalMoves(position)[0]);
  const ai = makeAi(fakeResources({
    B5_UCI_MOVES: expectedMoves.map(moveToUci).join(','),
    B5_UCI_DELAY_MS: '2',
  }));
  await ai.init();
  const pid = ai.processId;
  assert(pid !== null, 'UCI test engine exposes a process id');

  for (let index = 0; index < positions.length; index += 1) {
    const position = positions[index];
    const move = await ai.bestMove(position, { level: 1, timeMs: 1000 });
    assert(moveToUci(move) === moveToUci(expectedMoves[index]), 'fixed position ' + index + ' gets UCI bestmove (expected ' + moveToUci(expectedMoves[index]) + ', got ' + moveToUci(move) + ')');
    assert(isLegal(position, move), 'fixed position ' + index + ' returns a RuleEngine-legal move');
  }

  ai.dispose();
  await ai.whenClosed();
  assert(pid !== null && !isPidRunning(pid), 'fixed-position engine process is reaped after dispose');
}

async function testTimeout(): Promise<void> {
  const backend = new PikafishEngine({
    loadResources: async () => fakeResources({ B5_UCI_MODE: 'timeout' }),
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 2000,
  });
  assert(await backend.init(), 'timeout fixture completes UCI startup');
  const pid = backend.processId;
  assert(pid !== null, 'timeout fixture exposes a process id');

  let timeoutError: unknown = null;
  const startedAt = Date.now();
  try {
    await backend.bestMove(engine.initial().fen, 80);
  } catch (error) {
    timeoutError = error;
  }
  const elapsed = Date.now() - startedAt;
  assert(timeoutError instanceof UciTimeoutError, 'silent search raises UciTimeoutError');
  assert(elapsed < 2000, 'timeout path returns without deadlocking');
  assert(pid !== null && !isPidRunning(pid), 'timed-out process is terminated and reaped');

  backend.dispose();
  await backend.whenClosed();
}

async function testAbort(): Promise<void> {
  const ai = makeAi(fakeResources({
    B5_UCI_MODE: 'slow',
    B5_UCI_DELAY_MS: '5000',
  }));
  await ai.init();
  const pid = ai.processId;
  assert(pid !== null, 'abort fixture exposes a process id');

  const controller = new AbortController();
  const startedAt = Date.now();
  const pending = ai.bestMove(engine.initial(), {
    level: 1,
    timeMs: 10000,
    signal: controller.signal,
  });
  setTimeout(() => controller.abort(), 40);
  await expectAbort(pending, 'AbortSignal cancellation');
  const elapsed = Date.now() - startedAt;
  assert(elapsed < 2000, 'abort path waits for cleanup without deadlocking');
  assert(pid !== null && !isPidRunning(pid), 'cancelled process is terminated and reaped');

  ai.dispose();
  await ai.whenClosed();
}

async function testAbortDuringStartup(): Promise<void> {
  const ai = makeAi(fakeResources({
    B5_UCI_STARTUP_DELAY_MS: '5000',
  }));
  const controller = new AbortController();
  const pending = ai.bestMove(engine.initial(), {
    level: 1,
    timeMs: 10000,
    signal: controller.signal,
  });
  const pid = await waitForPid(ai, 'startup abort fixture');
  try {
    controller.abort();
    await expectAbort(pending, 'AbortSignal during UCI startup');
    assert(!isPidRunning(pid), 'startup cancellation terminates and reaps the process');
  } finally {
    forceKill(pid);
    ai.dispose();
    await ai.whenClosed();
  }
}

async function testRepeatedSearchCleanup(): Promise<void> {
  const backend = new PikafishEngine({
    loadResources: async () => fakeResources({
      B5_UCI_MODE: 'slow',
      B5_UCI_DELAY_MS: '5000',
    }),
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 2000,
  });
  const pids: number[] = [];
  try {
    assert(await backend.init(), 'repeat fixture completes first UCI startup');
    const firstPid = backend.processId;
    assert(firstPid !== null, 'repeat fixture exposes its first process id');
    if (firstPid !== null) {
      pids.push(firstPid);
    }

    let timeoutError: unknown = null;
    try {
      await backend.bestMove(engine.initial().fen, 60);
    } catch (error) {
      timeoutError = error;
    }
    assert(timeoutError instanceof UciTimeoutError, 'first search times out');
    assert(firstPid !== null && !isPidRunning(firstPid), 'first timed-out process is reaped');

    assert(await backend.init(), 'engine restarts after a timed-out search');
    const secondPid = backend.processId;
    assert(secondPid !== null, 'repeat fixture exposes its second process id');
    if (secondPid !== null) {
      pids.push(secondPid);
    }

    const controller = new AbortController();
    const pending = backend.bestMove(engine.initial().fen, 5000, controller.signal);
    setTimeout(() => controller.abort(), 40);
    await expectAbort(pending, 'abort after an engine restart');
    assert(secondPid !== null && !isPidRunning(secondPid), 'restarted process is reaped after abort');
  } finally {
    backend.dispose();
    await backend.whenClosed();
    for (const pid of pids) {
      forceKill(pid);
    }
  }
}

async function testDispose(): Promise<void> {
  const ai = makeAi(fakeResources({
    B5_UCI_MODE: 'slow',
    B5_UCI_DELAY_MS: '5000',
  }));
  await ai.init();
  const pid = ai.processId;
  assert(pid !== null, 'dispose fixture exposes a process id');
  ai.dispose();
  await ai.whenClosed();
  assert(pid !== null && !isPidRunning(pid), 'dispose terminates and reaps the process');
}

async function testUnavailableFallback(): Promise<void> {
  const missingExecutable = path.join(projectRoot, '.orca-tmp', 'b5-missing-pikafish');
  const missingResources = loadNodePikafishResources({
    executablePath: missingExecutable,
    env: {},
  });
  assert(missingResources === null, 'resource loader reports missing Pikafish as unavailable');

  const missingEval = loadNodePikafishResources({
    executablePath: process.execPath,
    evalFilePath: path.join(projectRoot, '.orca-tmp', 'b5-missing.nnue'),
    env: {},
  });
  assert(missingEval === null, 'resource loader reports missing NNUE as unavailable');

  const ai = new SimpleAi(engine, {
    loadResources: async () => missingResources,
    createTransport: createNodePikafishTransport,
    random: () => 0.5,
  });
  await ai.init();
  const move = await ai.bestMove(engine.initial(), { level: 1, timeMs: 25 });
  assert(isLegal(engine.initial(), move), 'AI unavailable falls back to a random legal move');
  assert(ai.processId === null, 'random fallback starts no process');
  ai.dispose();
  await ai.whenClosed();
}

async function main(): Promise<void> {
  await testFiveFixedPositions();
  await testTimeout();
  await testAbort();
  await testAbortDuringStartup();
  await testRepeatedSearchCleanup();
  await testDispose();
  await testUnavailableFallback();
  await delay(0);
  console.log('B5 Pikafish/UCI: PASS (' + checks + ' checks, 5 fixed positions)');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exitCode = 1;
});
