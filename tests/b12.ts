import { MapStorage } from '../client/assets/scripts/data/save-store';
import {
  CrashLogStore,
  installCrashDiagnostics,
} from '../client/assets/scripts/data/diagnostics';
import type {
  CrashDiagnosticsTarget,
  CrashRecord,
} from '../client/assets/scripts/data/diagnostics';

let checks = 0;

function assert(condition: boolean, message: string): void {
  checks += 1;
  if (!condition) {
    throw new Error('assertion failed: ' + message);
  }
}

class FakeCrashTarget implements CrashDiagnosticsTarget {
  private readonly listeners = new Map<'error' | 'unhandledrejection', EventListener[]>();

  addEventListener(type: 'error' | 'unhandledrejection', listener: EventListener): void {
    const current = this.listeners.get(type) ?? [];
    if (!current.includes(listener)) {
      current.push(listener);
      this.listeners.set(type, current);
    }
  }

  removeEventListener(type: 'error' | 'unhandledrejection', listener: EventListener): void {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((item) => item !== listener));
  }

  dispatch(type: 'error' | 'unhandledrejection', event: unknown): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) {
      listener(event as Event);
    }
  }

  listenerCount(): number {
    return Array.from(this.listeners.values()).reduce((total, listeners) => total + listeners.length, 0);
  }
}

function parseExport(value: string): { format: string; version: number; records: CrashRecord[] } {
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('crash export must be an object');
  }
  const object = parsed as Record<string, unknown>;
  if (
    object.format !== 'xq-crash-log'
    || object.version !== 1
    || !Array.isArray(object.records)
  ) {
    throw new Error('crash export envelope is invalid');
  }
  return {
    format: object.format,
    version: object.version,
    records: object.records as CrashRecord[],
  };
}

function main(): void {
  const storage = new MapStorage();
  let now = 100;
  const store = new CrashLogStore({
    storage,
    storageKey: 'test:crash',
    maxEntries: 3,
    now: () => now++,
    appVersion: '0.1.0-test',
  });

  const first = store.capture(new Error('first failure'), {
    kind: 'error',
    source: 'game.ts',
    line: 12,
    column: 4,
  });
  assert(first.version === 1, 'captured record has the current version');
  assert(first.kind === 'error' && first.message === 'first failure', 'captured error keeps kind and message');
  assert(first.stack !== undefined && first.stack.length > 0, 'captured Error keeps a bounded stack');
  assert(first.source === 'game.ts' && first.line === 12 && first.column === 4, 'captured location is retained');
  assert(first.appVersion === '0.1.0-test', 'configured app version is attached');
  assert(store.list().length === 1, 'first crash is retained');

  store.capture('manual failure', { kind: 'manual' });
  store.capture({ message: 'third failure' }, { kind: 'unhandledrejection' });
  store.capture('fourth failure', { kind: 'manual' });
  const capped = store.list();
  assert(capped.length === 3, 'ring buffer enforces maxEntries');
  assert(capped.map((record) => record.message).join('|') === 'manual failure|third failure|fourth failure', 'ring buffer drops the oldest record');

  const reopened = new CrashLogStore({ storage, storageKey: 'test:crash', maxEntries: 3 });
  assert(reopened.list().length === 3, 'records survive a new store instance');
  assert(reopened.list()[2].message === 'fourth failure', 'persisted order is stable');

  const exported = parseExport(reopened.exportJson());
  assert(exported.format === 'xq-crash-log' && exported.version === 1, 'export has a versioned envelope');
  assert(exported.records.length === 3, 'export contains the bounded records');
  const mutable = reopened.list();
  (mutable[0] as { message: string }).message = 'mutated copy';
  assert(reopened.list()[0].message === 'manual failure', 'list returns defensive copies');

  reopened.clear();
  assert(reopened.list().length === 0, 'clear empties memory');
  assert(storage.getItem('test:crash') === null, 'clear removes persisted crash data');
  assert(new CrashLogStore({ storage, storageKey: 'test:crash' }).list().length === 0, 'clear survives reopen');

  storage.setItem('malformed', '{not-json');
  assert(new CrashLogStore({ storage, storageKey: 'malformed' }).list().length === 0, 'malformed JSON is ignored');
  storage.setItem(
    'partial',
    JSON.stringify({
      format: 'xq-crash-log',
      version: 1,
      records: [
        { version: 1, timestamp: 1, kind: 'error', message: 'valid' },
        { version: 1, timestamp: -1, kind: 'error', message: 'invalid timestamp' },
        { version: 1, timestamp: 2, kind: 'other', message: 'invalid kind' },
        null,
      ],
    }),
  );
  const partial = new CrashLogStore({ storage, storageKey: 'partial' });
  assert(partial.list().length === 1 && partial.list()[0].message === 'valid', 'invalid persisted records are filtered');

  const target = new FakeCrashTarget();
  const installedStore = new CrashLogStore({ storage: new MapStorage(), maxEntries: 10 });
  const uninstall = installCrashDiagnostics({ store: installedStore, target });
  assert(target.listenerCount() === 2, 'installation registers both browser listeners');
  target.dispatch('error', {
    error: new Error('browser crash'),
    filename: 'main.js',
    lineno: 44,
    colno: 7,
  });
  target.dispatch('unhandledrejection', { reason: 'rejected promise' });
  const browserRecords = installedStore.list();
  assert(browserRecords.length === 2, 'browser listeners capture both crash kinds');
  assert(browserRecords[0].source === 'main.js' && browserRecords[0].line === 44, 'error listener keeps browser location');
  assert(browserRecords[1].kind === 'unhandledrejection' && browserRecords[1].message === 'rejected promise', 'rejection listener keeps reason');

  uninstall();
  uninstall();
  assert(target.listenerCount() === 0, 'uninstall is idempotent and removes listeners');
  target.dispatch('error', { message: 'after uninstall' });
  assert(installedStore.list().length === 2, 'uninstalled listeners cannot capture more records');

  const throwingStorage = {
    getItem(): string | null { return null; },
    setItem(): void { throw new Error('quota'); },
    removeItem(): void { throw new Error('denied'); },
  };
  const fullStore = new CrashLogStore({ storage: throwingStorage });
  const fullRecord = fullStore.capture('quota failure');
  assert(fullRecord.message === 'quota failure' && fullStore.list().length === 1, 'storage quota failures do not escape or lose memory data');
  fullStore.clear();
  assert(fullStore.list().length === 0, 'clear succeeds even when storage removal fails');

  console.log('B12 local crash diagnostics: PASS (' + checks + ' checks)');
}

main();