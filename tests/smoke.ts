/**
 * P2 acceptance smoke harness (dependency-free, deterministic).
 *
 * Proves: Section 5 types compile (see contract.ts), a fake/random game runs
 * for exactly 40 steps producing a valid Position/FEN sequence, and a JSON
 * save is emitted and re-loaded successfully.
 *
 * Run after compiling with tests/tsconfig.json:
 *   node .orca-tmp/p2-build/tests/smoke.js
 */
import { FakeRuleEngine, INITIAL_FEN } from '../client/assets/scripts/core/rule-engine';
import { FakeGameSession, FakeReplay, MemorySaveStore } from '../client/assets/scripts/core/session';
import { NoopOnlineSession } from '../client/assets/scripts/core/online-session';
import { SimpleAi } from '../client/assets/scripts/ai/simple-ai';
import type { Move, Position, SaveGame } from '../client/assets/scripts/core/types';

const fs: {
  mkdirSync(target: string, options?: { recursive?: boolean }): void;
  writeFileSync(target: string, data: string, encoding: string): void;
  readFileSync(target: string, encoding: string): string;
} = require('fs');
const path: { resolve(...parts: string[]): string } = require('path');

const SEED = 0xc0ffee;
const STEPS = 40;
const CAPTURE_FEN = '4k4/9/9/9/9/9/Rp7/9/9/4K4 w - - 0 1';

let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class CaptureSetupEngine extends FakeRuleEngine {
  initial(): Position {
    return this.fromFen(CAPTURE_FEN);
  }
}

interface RandomRun {
  history: string[];
  moves: Move[];
  final: Position;
}

function playRandomGame(engine: FakeRuleEngine, seed: number, steps: number): RandomRun {
  const rng = makeRng(seed);
  let position = engine.initial();
  const history: string[] = [position.fen];
  const moves: Move[] = [];
  for (let step = 0; step < steps; step += 1) {
    const legal = engine.legalMoves(position);
    assert(legal.length > 0, 'legal moves available at step ' + (step + 1));
    const pick = legal[Math.floor(rng() * legal.length)];
    const snapshot: Position = JSON.parse(JSON.stringify(position)) as Position;
    const sideBefore = position.side;
    const plyBefore = position.ply;
    const next = engine.apply(position, pick);
    assert(deepEqual(position, snapshot), 'apply() did not mutate its input at step ' + (step + 1));
    assert(next.ply === plyBefore + 1, 'ply increments at step ' + (step + 1));
    assert(next.side === (sideBefore === 0 ? 1 : 0), 'side alternates at step ' + (step + 1));
    assert(next.fen === engine.toFen(next), 'serialized FEN agrees with Position at step ' + (step + 1));
    assert(engine.fromFen(next.fen).fen === next.fen, 'FEN round-trips at step ' + (step + 1));
    const squares = new Set(next.pieces.map((piece) => piece.sq));
    assert(squares.size === next.pieces.length, 'no duplicate squares at step ' + (step + 1));
    assert(next.pieces.some((piece) => piece.kind === 'K' && piece.side === 0), 'red king present at step ' + (step + 1));
    assert(next.pieces.some((piece) => piece.kind === 'K' && piece.side === 1), 'black king present at step ' + (step + 1));
    position = next;
    moves.push(pick);
    history.push(next.fen);
  }
  assert(moves.length === steps, 'produced exactly ' + steps + ' moves');
  assert(position.ply === steps, 'final ply equals ' + steps);
  return { history, moves, final: position };
}

function playSessionGame(engine: FakeRuleEngine, seed: number, steps: number): { session: FakeGameSession; moves: Move[] } {
  const session = new FakeGameSession(engine, { id: 'p2-fixed', now: () => virtualClock });
  session.start({ mode: 'pve', level: 3 });
  const rng = makeRng(seed);
  let state = session.current();
  const moves: Move[] = [];
  for (let step = 0; step < steps; step += 1) {
    const legal = engine.legalMoves(state);
    const pick = legal[Math.floor(rng() * legal.length)];
    const outcome = session.play(pick);
    assert(outcome.ok, 'session accepted legal move ' + (step + 1));
    assert(outcome.fen === session.current().fen, 'session FEN matches its position at step ' + (step + 1));
    assert(outcome.result.type === 'none', 'fake result is none at step ' + (step + 1));
    state = session.current();
    moves.push(pick);
  }
  return { session, moves };
}

let virtualClock = 0;

async function main(): Promise<void> {
  const engine = new FakeRuleEngine();

  // 1. Initial position and square mapping.
  const initial = engine.initial();
  assert(initial.fen === INITIAL_FEN, 'initial FEN matches the standard string');
  assert(initial.side === 0 && initial.ply === 0 && initial.halfmoveClock === 0, 'initial turn/ply/clocks');
  assert(initial.pieces.length === 32, 'initial position has 32 pieces');
  const corner = initial.pieces.find((piece) => piece.sq === 0);
  assert(corner !== undefined && corner.kind === 'R' && corner.side === 1, 'square 0 is the black rook corner');

  // 2. FEN round-trip.
  assert(engine.toFen(engine.fromFen(INITIAL_FEN)) === INITIAL_FEN, 'initial FEN round-trips exactly');

  // 3. Deterministic 40-step random game with validity checks.
  const runA = playRandomGame(engine, SEED, STEPS);
  const runB = playRandomGame(engine, SEED, STEPS);
  assert(deepEqual(runA.history, runB.history), 'same seed yields the same FEN history');
  assert(deepEqual(runA.moves, runB.moves), 'same seed yields the same move list');

  // 4. Session-driven 40-step game (reuses the same deterministic sequence).
  const sessionRun = playSessionGame(engine, SEED, STEPS);
  assert(deepEqual(sessionRun.moves, runA.moves), 'session plays the deterministic 40-step game');
  virtualClock = 12345;
  const save = sessionRun.session.snapshot();
  assert(save.version === 1, 'save version is 1');
  assert(save.id === 'p2-fixed', 'fixed id is preserved by start()');
  assert(save.mode === 'pve' && save.level === 3, 'save records mode and level');
  assert(save.moves.length === STEPS, 'save contains exactly 40 moves');
  assert(save.position.ply === STEPS, 'save position is at ply 40');
  assert(save.position.fen === runA.final.fen, 'save position matches the random game');
  assert(save.createdAt === 0 && save.elapsedMs === 12345, 'clock injection drives createdAt/elapsedMs');

  // 5. Wrong capture is rejected without mutating session state.
  const capEngine = new CaptureSetupEngine();
  const capSession = new FakeGameSession(capEngine, { id: 'cap', now: () => 0 });
  capSession.start({ mode: 'pve' });
  const capBefore = capSession.snapshot();
  const capLegal = capEngine.legalMoves(capSession.current());
  const capCandidate = capLegal.find((move) => move.from === 54 && move.to === 55);
  const capPawn = capSession.current().pieces.find((piece) => piece.sq === 55 && piece.side === 1);
  assert(capPawn !== undefined, 'capture fixture has a black pawn on square 55');
  if (!capPawn) {
    throw new Error('capture fixture is missing its pawn');
  }
  const capPawnId = capPawn.id;
  assert(capCandidate !== undefined && capCandidate.capture === capPawnId, 'capture candidate carries the pawn id');
  const wrong = capSession.play({ from: 54, to: 55, capture: 99 });
  assert(wrong.ok === false, 'wrong capture is rejected');
  assert(wrong.fen === capBefore.position.fen, 'rejection returns the unchanged FEN');
  assert(capSession.undo() === false, 'rejection left no undo frame');
  const capAfterWrong = capSession.snapshot();
  assert(capAfterWrong.moves.length === 0, 'rejection recorded no move');
  assert(deepEqual(capAfterWrong.position, capBefore.position), 'rejection left the position unchanged');
  const good = capSession.play({ from: 54, to: 55, capture: capPawnId });
  assert(good.ok === true, 'correct capture is accepted');
  const capAfterGood = capSession.snapshot();
  assert(capAfterGood.moves.length === 1 && capAfterGood.moves[0].capture === capPawnId, 'canonical capture stored');
  assert(!capAfterGood.position.pieces.some((piece) => piece.sq === 55 && piece.side === 1), 'captured pawn removed');

  // 6. Undo restores position and trims history.
  const undoSession = new FakeGameSession(engine, { id: 'undo', now: () => 0 });
  undoSession.start({ mode: 'pve' });
  const undoRng = makeRng(99);
  let undoState = undoSession.current();
  for (let i = 0; i < 3; i += 1) {
    const legal = engine.legalMoves(undoState);
    const move = legal[Math.floor(undoRng() * legal.length)];
    assert(undoSession.play(move).ok, 'undo fixture move accepted');
    undoState = undoSession.current();
  }
  assert(undoSession.snapshot().position.ply === 3, 'three moves recorded before undo');
  assert(undoSession.undo(2) === true, 'undo(2) succeeds');
  assert(undoSession.snapshot().position.ply === 1, 'undo restored ply 1');
  assert(undoSession.snapshot().moves.length === 1, 'undo trimmed the move list');
  assert(undoSession.undo() === true && undoSession.snapshot().position.ply === 0, 'single undo returns to start');
  assert(undoSession.undo() === false, 'undo at the start returns false');

  // 7. SaveStore clone isolation, metadata, latest/remove.
  const store = new MemorySaveStore();
  assert(store.list().length === 0 && store.latest() === null, 'empty store');
  assert(store.save(save) === true, 'save accepted');
  const loaded = store.load('p2-fixed');
  assert(loaded !== null && deepEqual(loaded.position, save.position), 'load returns the saved position');
  assert(loaded !== null && loaded.moves.length === STEPS, 'load returns 40 moves');
  if (loaded) {
    loaded.moves.push({ from: 0, to: 1 });
  }
  const reloaded = store.load('p2-fixed');
  assert(reloaded !== null && reloaded.moves.length === STEPS, 'store clones payloads on read');
  const metaList = store.list();
  assert(
    metaList.length === 1 && metaList[0].id === 'p2-fixed' && metaList[0].ply === STEPS && metaList[0].side === save.position.side,
    'list metadata reflects the saved game',
  );
  const second: SaveGame = {
    version: 1,
    id: 'p2-second',
    mode: 'endgame',
    position: engine.initial(),
    moves: [],
    elapsedMs: 5,
    createdAt: 2,
  };
  assert(store.save(second) === true, 'second save accepted');
  const latest = store.latest();
  assert(latest !== null && latest.id === 'p2-second', 'latest returns the most recent save');
  store.remove('p2-second');
  assert(store.load('p2-second') === null, 'remove deletes the save');
  const afterRemove = store.latest();
  assert(afterRemove !== null && afterRemove.id === 'p2-fixed', 'latest falls back after remove');
  assert(store.save({ ...save, id: '' }) === false, 'empty save id is rejected');

  // 8. Replay reconstructs every frame from the save.
  const replay = new FakeReplay(engine);
  replay.load(save);
  assert(replay.total() === STEPS, 'replay total is 40');
  const firstFrame = replay.step(0);
  assert(firstFrame.ply === 0 && firstFrame.fen === engine.initial().fen, 'replay starts at the initial position');
  const endFrame = replay.step(STEPS);
  assert(endFrame.fen === save.position.fen, 'replay end matches the save');
  assert(replay.next() === null, 'next at the end returns null');
  const back = replay.prev();
  assert(back !== null && back.fen === runA.history[STEPS - 1], 'prev returns the prior frame');
  assert(replay.step(999).fen === save.position.fen, 'step clamps to the final frame');

  // 9. Placeholder AI legality and cancellation.
  const ai = new SimpleAi(engine);
  await ai.init();
  const aiMove = await ai.bestMove(engine.initial(), { level: 1, timeMs: 50 });
  const aiLegal = engine.legalMoves(engine.initial());
  assert(
    aiLegal.some((move) => move.from === aiMove.from && move.to === aiMove.to && move.capture === aiMove.capture),
    'AI returns a legal move',
  );
  const controller = new AbortController();
  controller.abort();
  let aborted = false;
  try {
    await ai.bestMove(engine.initial(), { level: 1, timeMs: 50, signal: controller.signal });
  } catch (error) {
    aborted = (error as { name?: string }).name === 'AbortError';
  }
  assert(aborted, 'aborted signal rejects with AbortError');
  ai.dispose();

  // 10. No-op online session keeps and clears its handler.
  const online = new NoopOnlineSession();
  await online.join('room-42');
  let remote: Move | null = null;
  online.onRemoteMove((move) => {
    remote = move;
  });
  assert(online.hasHandler() === true, 'online session retains the remote handler');
  online.sendMove({ from: 0, to: 1 });
  assert(remote === null, 'no-op online session never emits a remote move');
  online.leave();
  assert(online.hasHandler() === false, 'leave clears the remote handler');

  // 11. Emit and re-load the JSON save.
  const outDir = path.resolve(__dirname, '..', '..', 'p2');
  fs.mkdirSync(outDir, { recursive: true });
  const savePath = path.resolve(outDir, 'save.json');
  fs.writeFileSync(savePath, JSON.stringify(save, null, 2) + '\n', 'utf8');
  const rawText = fs.readFileSync(savePath, 'utf8');
  const parsed = JSON.parse(rawText) as SaveGame;
  assert(parsed.version === 1, 'reloaded save version is 1');
  assert(parsed.id === 'p2-fixed', 'reloaded save id');
  assert(parsed.mode === 'pve', 'reloaded save mode');
  assert(parsed.moves.length === STEPS, 'reloaded save has 40 moves');
  assert(parsed.position.ply === STEPS, 'reloaded save ply is 40');
  assert(parsed.position.fen === save.position.fen, 'reloaded save FEN matches');
  assert(parsed.position.pieces.length > 0 && parsed.position.pieces.length === save.position.pieces.length, 'reloaded piece list matches');
  assert(typeof parsed.elapsedMs === 'number' && parsed.elapsedMs >= 0, 'reloaded elapsedMs is valid');
  assert(typeof parsed.createdAt === 'number', 'reloaded createdAt is valid');

  console.log('P2 xq-core smoke: PASS (' + checks + ' checks)');
  console.log('save: ' + savePath);
  console.log('id=' + parsed.id + ' mode=' + parsed.mode + ' moves=' + parsed.moves.length + ' ply=' + parsed.position.ply);
  console.log('fen=' + parsed.position.fen);
}

main().then(
  () => {
    process.exitCode = 0;
  },
  (error: unknown) => {
    console.error('P2 xq-core smoke: FAIL');
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    process.exit(1);
  },
);
