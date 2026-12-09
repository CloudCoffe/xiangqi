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
import type { PikafishResources, UciTransport } from '../client/assets/scripts/ai/uci-transport';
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

async function withTimeout<T>(operation: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      operation,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('assertion failed: ' + label + ' timed out')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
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
    ai.dispose();
    await ai.whenClosed();
    assert(!isPidRunning(pid), 'startup cancellation cleanup is reclaimed on engine dispose');
  } finally {
    forceKill(pid);
    ai.dispose();
    await ai.whenClosed();
  }
}

async function testSharedInitializationCancellation(): Promise<void> {
  const initial = engine.initial();
  const expectedMoves = engine.legalMoves(initial).slice(0, 2);
  assert(expectedMoves.length === 2, 'shared-startup fixture has two legal replies');
  const ai = new SimpleAi(engine, {
    loadResources: async () => fakeResources({
      B5_UCI_MOVES: expectedMoves.map(moveToUci).join(','),
      B5_UCI_STARTUP_DELAY_MS: '150',
      B5_UCI_DELAY_MS: '2',
    }),
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 2000,
  });
  const controller = new AbortController();
  const cancelled = ai.bestMove(initial, {
    level: 1,
    timeMs: 1000,
    signal: controller.signal,
  });
  const survivor = ai.bestMove(initial, { level: 1, timeMs: 1000 });
  const pid = await waitForPid(ai, 'shared initialization fixture');
  try {
    controller.abort();
    await expectAbort(cancelled, 'one shared initialization waiter cancellation');
    const survivorMove = await survivor;
    assert(survivorMove.from === expectedMoves[0].from && survivorMove.to === expectedMoves[0].to, 'other shared initialization waiter still returns UCI move');
    assert(isLegal(initial, survivorMove), 'surviving concurrent caller gets a legal move');
    const laterMove = await ai.bestMove(initial, { level: 1, timeMs: 1000 });
    assert(laterMove.from === expectedMoves[1].from && laterMove.to === expectedMoves[1].to, 'later call still uses the same live backend after one waiter cancels');
    assert(ai.processId === pid && isPidRunning(pid), 'canceled waiter does not dispose the shared backend process');
  } finally {
    ai.dispose();
    await ai.whenClosed();
    forceKill(pid);
  }
  assert(!isPidRunning(pid), 'shared backend process is reaped after explicit dispose');
}

async function testStartupDeadlineRestart(): Promise<void> {
  const initial = engine.initial();
  const expected = engine.legalMoves(initial)[0];
  const pids: number[] = [];
  let attempt = 0;
  const backend = new PikafishEngine({
    loadResources: async () => {
      attempt += 1;
      return fakeResources(attempt === 1
        ? { B5_UCI_STARTUP_DELAY_MS: '2500' }
        : { B5_UCI_MOVES: moveToUci(expected), B5_UCI_DELAY_MS: '2' });
    },
    createTransport: (resources) => {
      const transport = createNodePikafishTransport(resources);
      if (transport.pid !== null) {
        pids.push(transport.pid);
      }
      return transport;
    },
    startupTimeoutMs: 1000,
  });
  try {
    const startedAt = Date.now();
    assert(!(await backend.init()), 'startup handshake deadline reports unavailable');
    assert(Date.now() - startedAt < 2000, 'startup handshake deadline does not wait for the delayed engine');
    assert(await backend.init(), 'engine starts normally after a startup deadline');
    assert((await backend.bestMove(initial.fen, 1000)) === moveToUci(expected), 'restarted engine returns the fixed UCI move');
  } finally {
    backend.dispose();
    await backend.whenClosed();
  }
  assert(pids.length === 2, 'startup deadline restart created two tracked processes');
  assert(pids.every((pid) => !isPidRunning(pid)), 'startup deadline restart leaves no residual processes');
}

async function testResourceLoadTimeout(): Promise<void> {
  const initial = engine.initial();
  const expected = engine.legalMoves(initial)[0];
  let attempt = 0;
  let lateLoadResolved = false;
  const backend = new PikafishEngine({
    loadResources: async () => {
      attempt += 1;
      if (attempt === 1) {
        await delay(1000);
        lateLoadResolved = true;
        return fakeResources({ B5_UCI_MOVES: moveToUci(expected) });
      }
      return fakeResources({ B5_UCI_MOVES: moveToUci(expected), B5_UCI_DELAY_MS: '2' });
    },
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 500,
  });
  try {
    assert(!(await backend.init()), 'resource loader timeout reports unavailable');
    assert(!lateLoadResolved, 'resource loader timeout returns before the late loader resolves');
    await delay(1050);
    assert(lateLoadResolved, 'late resource loader settles after the timeout');
    assert(await backend.init(), 'engine restarts after a resource loader timeout');
    assert((await backend.bestMove(initial.fen, 1000)) === moveToUci(expected), 'resource-timeout restart returns the fixed UCI move');
  } finally {
    backend.dispose();
    await backend.whenClosed();
  }
  assert(backend.processId === null, 'resource-timeout restart is fully closed');
}

async function testDelayedFactoryClose(): Promise<void> {
  const initial = engine.initial();
  let factoryStarted = false;
  let factoryResolved = false;
  let latePid: number | null = null;
  const backend = new PikafishEngine({
    loadResources: async () => fakeResources({ B5_UCI_MOVES: moveToUci(engine.legalMoves(initial)[0]) }),
    createTransport: async (resources) => {
      factoryStarted = true;
      await delay(180);
      const transport = createNodePikafishTransport(resources);
      latePid = transport.pid;
      factoryResolved = true;
      return transport;
    },
    startupTimeoutMs: 70,
  });
  assert(!(await backend.init()), 'delayed transport factory hits startup deadline');
  assert(factoryStarted, 'delayed transport factory started before the deadline');
  assert(!factoryResolved, 'transport factory remains pending after the startup deadline');
  backend.dispose();
  const closeStartedAt = Date.now();
  await backend.whenClosed();
  const closeElapsed = Date.now() - closeStartedAt;
  assert(closeElapsed >= 80, 'cleanupAtCloseResolved waits for the delayed transport factory');
  assert(factoryResolved, 'delayed transport factory completed before whenClosed resolved');
  assert(latePid !== null, 'delayed transport factory reports its eventual process id');
  assert(latePid !== null && !isPidRunning(latePid), 'late factory process is terminated before whenClosed resolves');
}

async function waitForPidExit(pid: number, label: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (Date.now() < deadline) {
    if (!isPidRunning(pid)) {
      return;
    }
    await delay(10);
  }
  throw new Error('assertion failed: ' + label + ' process exits');
}

async function testNeverResolvingFactoryClose(): Promise<void> {
  let resolveFactory: (transport: UciTransport) => void = () => undefined;
  const factoryPromise = new Promise<UciTransport>((resolve) => {
    resolveFactory = resolve;
  });
  let factoryStarted = false;
  let factoryResolved = false;
  let latePid: number | null = null;
  const backend = new PikafishEngine({
    loadResources: async () => fakeResources({}),
    createTransport: async () => {
      factoryStarted = true;
      return factoryPromise;
    },
    startupTimeoutMs: 5000,
  });
  const initSettled = backend.init().then(
    () => null,
    (error: unknown) => error,
  );
  const factoryDeadline = Date.now() + 1000;
  while (!factoryStarted && Date.now() < factoryDeadline) {
    await delay(5);
  }
  assert(factoryStarted, 'never-resolving factory starts before dispose');

  try {
    backend.dispose();
    const closeStartedAt = Date.now();
    await withTimeout(backend.whenClosed(), 1500, 'never-resolving factory whenClosed');
    const closeElapsed = Date.now() - closeStartedAt;
    assert(closeElapsed < 1200, 'never-resolving transport factory does not hang whenClosed');
    assert(!factoryResolved, 'whenClosed returns while the transport factory is still unresolved');

    const lateTransport = createNodePikafishTransport(fakeResources({}));
    latePid = lateTransport.pid;
    factoryResolved = true;
    resolveFactory(lateTransport);
    const initError = await initSettled;
    assert(initError instanceof Error, 'late factory resolution observes the closed generation');

    assert(latePid !== null, 'late factory created a process after whenClosed returned');
    if (latePid !== null) {
      await waitForPidExit(latePid, 'late factory');
    }
    assert(latePid !== null && !isPidRunning(latePid), 'late factory process is reclaimed after the closed generation resolves');
  } finally {
    if (latePid !== null) {
      forceKill(latePid);
    }
  }
}

async function testQueuedBestMovesSettleOnDispose(): Promise<void> {
  const initial = engine.initial();
  const expected = engine.legalMoves(initial)[0];
  const ai = makeAi(fakeResources({
    B5_UCI_MODE: 'slow',
    B5_UCI_DELAY_MS: '5000',
    B5_UCI_MOVES: moveToUci(expected),
  }));
  await ai.init();
  const pid = ai.processId;
  assert(pid !== null, 'queued bestMove fixture exposes a process id');

  const pending = [
    ai.bestMove(initial, { level: 1, timeMs: 5000 }),
    ai.bestMove(initial, { level: 1, timeMs: 5000 }),
    ai.bestMove(initial, { level: 1, timeMs: 5000 }),
    ai.bestMove(initial, { level: 1, timeMs: 5000 }),
  ];
  let settledCount = 0;
  for (const call of pending) {
    void call.then(
      () => { settledCount += 1; },
      () => { settledCount += 1; },
    );
  }
  const settled = Promise.allSettled(pending);
  await delay(30);
  const closeStartedAt = Date.now();
  ai.dispose();
  await withTimeout(ai.whenClosed(), 1500, 'queued bestMove whenClosed');
  const closeElapsed = Date.now() - closeStartedAt;
  assert(settledCount === pending.length, 'all queued bestMove promises are already settled when whenClosed returns');
  const outcomes = await settled;
  assert(closeElapsed < 1000, 'whenClosed does not wait for queued search timeouts');
  assert(outcomes.length === pending.length && outcomes.every((outcome) => outcome.status === 'rejected'), 'all queued bestMove promises reject before close completes');
  assert(pid !== null && !isPidRunning(pid), 'queued bestMove cleanup leaves no engine process');
}

async function testSimpleAiInitializationShutdown(): Promise<void> {
  const initial = engine.initial();
  let resolveResources: (resources: PikafishResources) => void = () => undefined;
  const resourcesPromise = new Promise<PikafishResources>((resolve) => {
    resolveResources = resolve;
  });
  const ai = new SimpleAi(engine, {
    loadResources: () => resourcesPromise,
    createTransport: createNodePikafishTransport,
    startupTimeoutMs: 5000,
  });
  const pending = [
    ai.bestMove(initial, { level: 1, timeMs: 1000 }),
    ai.bestMove(initial, { level: 1, timeMs: 1000 }),
    ai.bestMove(initial, { level: 1, timeMs: 1000 }),
    ai.bestMove(initial, { level: 1, timeMs: 1000 }),
  ];
  let settledCount = 0;
  for (const call of pending) {
    void call.then(
      () => { settledCount += 1; },
      () => { settledCount += 1; },
    );
  }
  const outcomesPromise = Promise.allSettled(pending);
  await delay(0);
  try {
    const closeStartedAt = Date.now();
    ai.dispose();
    await withTimeout(ai.whenClosed(), 1500, 'SimpleAi initialization whenClosed');
    const closeElapsed = Date.now() - closeStartedAt;
    assert(settledCount === pending.length, 'all SimpleAi bestMove initialization waits are settled when whenClosed returns');
    const outcomes = await outcomesPromise;
    assert(outcomes.every((outcome) => outcome.status === 'rejected'), 'SimpleAi initialization waits reject after dispose');
    assert(closeElapsed < 1000, 'SimpleAi close does not wait for a never-resolving resource loader');
  } finally {
    resolveResources(fakeResources({}));
    await delay(0);
    ai.dispose();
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
  await testSharedInitializationCancellation();
  await testStartupDeadlineRestart();
  await testResourceLoadTimeout();
  await testDelayedFactoryClose();
  await testNeverResolvingFactoryClose();
  await testQueuedBestMovesSettleOnDispose();
  await testSimpleAiInitializationShutdown();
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
