import { FakeGameSession } from '../client/assets/scripts/core/session';
import { FakeRuleEngine, INITIAL_FEN } from '../client/assets/scripts/core/rule-engine';
import type { SaveGame } from '../client/assets/scripts/core/types';
import {
  DurableSaveStore,
  MapStorage,
  migrateSaveGame,
} from '../client/assets/scripts/data/save-store';

const engine = new FakeRuleEngine();
let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

function makeGame(id: string, ply: number): SaveGame {
  return {
    version: 1,
    id,
    mode: 'pve',
    position: engine.initial(),
    moves: [],
    elapsedMs: ply,
    createdAt: ply + 1,
  };
}

function main(): void {
  const storage = new MapStorage();
  let clock = 1000;
  const store = new DurableSaveStore({ storage, now: () => clock++ });
  for (let index = 0; index < 20; index += 1) {
    assert(store.save(makeGame('slot-' + index, index)), 'saves slot ' + index);
  }
  assert(store.size === 20, 'store reaches exactly 20 slots');
  assert(store.list().length === 20, 'all 20 save slots remain listed');
  assert(!store.save(makeGame('slot-20', 20)), 'a 21st new slot is rejected instead of evicting data');
  assert(store.load('slot-19') !== null, 'last occupied slot remains readable');

  const reopened = new DurableSaveStore({ storage, now: () => clock++ });
  assert(reopened.size === 20, 'all 20 slots survive a new store instance');
  for (let index = 0; index < 20; index += 1) {
    const loaded = reopened.load('slot-' + index);
    assert(loaded !== null && loaded.id === 'slot-' + index, 'slot ' + index + ' survives persistence');
  }

  reopened.remove('slot-19');
  assert(reopened.load('slot-19') === null, 'remove frees a persistent slot');

  const session = new FakeGameSession(engine, { id: 'undo-session', now: () => clock++ });
  session.start({ mode: 'pve', level: 2 });
  const firstMove = engine.legalMoves(session.current())[0];
  assert(session.play(firstMove).ok, 'session accepts a move before save');
  const afterMove = session.snapshot();
  assert(reopened.save(afterMove), 'save after move');
  assert(session.undo(1), 'undo succeeds');
  const afterUndo = session.snapshot();
  assert(reopened.save(afterUndo), 'save after undo overwrites the same slot');
  const persistedUndo = new DurableSaveStore({ storage, now: () => clock++ }).load('undo-session');
  assert(persistedUndo !== null, 'undo save is readable');
  if (persistedUndo === null) { throw new Error('unreachable: undo save missing'); }
  assert(persistedUndo.position.ply === 0, 'undo save persists the rolled-back position');
  assert(
    persistedUndo.moves.length === 0,
    'undo save persists the rolled-back move list',
  );

  const legacyStorage = new MapStorage();
  legacyStorage.setItem(
    'xq:saves',
    JSON.stringify({
      version: 0,
      games: [
        {
          version: 0,
          id: 'legacy',
          mode: 'pve',
          position: INITIAL_FEN,
          moves: [],
          elapsedMs: 7,
          createdAt: 11,
        },
      ],
    }),
  );
  const migrated = new DurableSaveStore({ storage: legacyStorage });
  const legacy = migrated.load('legacy');
  assert(legacy !== null, 'legacy payload is readable');
  if (legacy === null) { throw new Error('unreachable: legacy save missing'); }
  assert(legacy.version === 1, 'legacy payload migrates to SaveGame version 1');
  assert(legacy.id === 'legacy' && legacy.position.ply === 0, 'legacy fields are preserved');
  assert(migrateSaveGame({ id: 'bad', position: 'not-fen' }) === null, 'malformed legacy payload is rejected');

  console.log('B8 durable saves/migration: PASS (' + checks + ' checks, 20 slots)');
}

main();