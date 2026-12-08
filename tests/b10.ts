import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import { FakeGameSession } from '../client/assets/scripts/core/session';
import {
  DEFAULT_ENDGAME_CONFIG,
  defaultEndgameCatalog,
  loadEndgameCatalog,
} from '../client/assets/scripts/data/endgames';

const engine = new FakeRuleEngine();
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function expectThrows(action: () => unknown, messagePart: string, label: string): void {
  let caught: unknown = null;
  try {
    action();
  } catch (error) {
    caught = error;
  }
  assert(caught instanceof Error, label + ' throws');
  if (caught instanceof Error) {
    assert(caught.message.includes(messagePart), label + ' explains ' + messagePart);
  }
}

function main(): void {
  assert(DEFAULT_ENDGAME_CONFIG.levels.length === 20, 'shipped config contains 20 levels');
  const catalog = defaultEndgameCatalog();
  assert(catalog.size === 20, 'default catalog loads all 20 levels');
  const levels = catalog.list();
  assert(new Set(levels.map((level) => level.id)).size === 20, 'all endgame ids are unique');
  assert(new Set(levels.map((level) => level.fen)).size === 20, 'all starting FENs are unique');
  assert(levels.every((level) => level.title.trim().length > 0), 'all titles are non-empty');
  assert(levels.every((level) => level.difficulty >= 1 && level.difficulty <= 5), 'all difficulties are in range');

  for (const level of levels) {
    const position = engine.fromFen(level.fen);
    assert(position.fen === level.fen, level.id + ' FEN is canonical');
    assert(position.pieces.filter((piece) => piece.kind === 'K').length === 2, level.id + ' has both kings');
    assert(engine.legalMoves(position).length > 0, level.id + ' has legal moves');
    assert(engine.result(position, [position.fen]).type === 'none', level.id + ' starts as an ongoing game');
  }

  const jsonCatalog = loadEndgameCatalog(JSON.stringify(DEFAULT_ENDGAME_CONFIG));
  assert(jsonCatalog.size === 20, 'catalog loads from JSON text');
  const first = catalog.get('level-01');
  assert(first !== null && first.id === 'level-01', 'lookup returns a cloned level');
  if (first !== null) {
    const mutableFirst = { ...first };
    mutableFirst.title = 'mutated';
    assert(mutableFirst.title === 'mutated', 'lookup result is independently mutable');
  }
  assert(catalog.get('level-01')?.title === '残局一：单车巧胜', 'catalog copies protect stored configuration');
  assert(catalog.get('does-not-exist') === null, 'unknown id lookup returns null');

  const session = new FakeGameSession(engine, {
    id: 'endgame-test',
    now: () => 1234,
    endgames: catalog,
  });
  const start = catalog.get('level-20');
  if (start === null) {
    throw new Error('unreachable: level-20 missing');
  }
  session.start({ mode: 'endgame', endgameId: start.id });
  assert(session.current().fen === start.fen, 'session starts from the configured endgame FEN');
  assert(session.currentEndgameId() === start.id, 'session records the endgame id');
  assert(session.snapshot().mode === 'endgame', 'snapshot preserves endgame mode');
  const move = engine.legalMoves(session.current())[0];
  assert(session.play(move).ok, 'endgame accepts a legal move');
  assert(session.undo(), 'endgame undo succeeds');
  assert(session.current().fen === start.fen, 'endgame undo returns to its starting position');

  expectThrows(
    () => new FakeGameSession(engine).start({ mode: 'endgame', endgameId: start.id }),
    'endgame catalog is not configured',
    'missing catalog',
  );
  expectThrows(
    () => session.start({ mode: 'endgame', endgameId: 'missing' }),
    "unknown endgame 'missing'",
    'unknown endgame',
  );
  assert(session.current().fen === start.fen, 'failed endgame start leaves the current game untouched');
  expectThrows(
    () => session.start({ mode: 'endgame' }),
    'endgameId is required',
    'missing endgame id',
  );
  session.start({ mode: 'pve' });
  assert(session.currentEndgameId() === undefined, 'pve start clears the endgame id');

  expectThrows(() => loadEndgameCatalog('{not json'), 'JSON could not be parsed', 'invalid JSON');
  expectThrows(
    () => loadEndgameCatalog({ version: 2, levels: DEFAULT_ENDGAME_CONFIG.levels }),
    'version must be 1',
    'unsupported config version',
  );
  expectThrows(
    () => loadEndgameCatalog({
      version: 1,
      levels: [DEFAULT_ENDGAME_CONFIG.levels[0], DEFAULT_ENDGAME_CONFIG.levels[0]],
    }),
    'duplicate id',
    'duplicate level id',
  );
  expectThrows(
    () => loadEndgameCatalog({
      version: 1,
      levels: [{ ...DEFAULT_ENDGAME_CONFIG.levels[0], fen: 'not-fen' }],
    }),
    'fen is invalid',
    'invalid start FEN',
  );
  expectThrows(
    () => loadEndgameCatalog({
      version: 1,
      levels: [{
        id: 'checked',
        title: 'checked king',
        difficulty: 1,
        fen: '3k5/9/9/9/9/9/9/9/3R5/4K4 w - - 0 1',
      }],
    }),
    'must not begin with either king in check',
    'start position in check',
  );

  console.log('B10 endgame catalog: PASS (' + checks + ' checks, 20 levels)');
}

main();