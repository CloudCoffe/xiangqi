/**
 * Local-only crash diagnostics (B12).
 *
 * No crash data leaves the device. The app boot layer owns event installation;
 * the data layer owns bounded serialization and retention.
 */
import type { KeyValueStorage } from './save-store';

export type CrashKind = 'error' | 'unhandledrejection' | 'manual';

export interface CrashRecord {
  readonly version: 1;
  readonly timestamp: number;
  readonly kind: CrashKind;
  readonly message: string;
  readonly stack?: string;
  readonly source?: string;
  readonly line?: number;
  readonly column?: number;
  readonly appVersion?: string;
}

export interface CrashLogStoreOptions {
  storage?: KeyValueStorage;
  storageKey?: string;
  maxEntries?: number;
  now?: () => number;
  appVersion?: string;
}

export interface CrashDiagnosticsTarget {
  addEventListener(type: 'error' | 'unhandledrejection', listener: EventListener): void;
  removeEventListener(type: 'error' | 'unhandledrejection', listener: EventListener): void;
}

export interface CrashDiagnosticsOptions {
  store: CrashLogStore;
  target?: CrashDiagnosticsTarget;
}

interface StoredCrashLog {
  format: 'xq-crash-log';
  version: 1;
  records: CrashRecord[];
}

class MemoryStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeString(value: unknown, maximum = 16384): string | undefined {
  if (typeof value !== 'string' || value.length === 0) {
    return undefined;
  }
  return value.slice(0, maximum);
}

function safeInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

function normalizeRecord(value: unknown): CrashRecord | null {
  if (!isRecord(value)) {
    return null;
  }
  const kind = value.kind;
  if (kind !== 'error' && kind !== 'unhandledrejection' && kind !== 'manual') {
    return null;
  }
  const timestamp = safeInteger(value.timestamp);
  const message = safeString(value.message, 1024);
  if (timestamp === undefined || message === undefined) {
    return null;
  }
  const record: CrashRecord = { version: 1, timestamp, kind, message };
  const stack = safeString(value.stack);
  const source = safeString(value.source, 2048);
  const line = safeInteger(value.line);
  const column = safeInteger(value.column);
  const appVersion = safeString(value.appVersion, 128);
  if (stack !== undefined) {
    (record as { stack?: string }).stack = stack;
  }
  if (source !== undefined) {
    (record as { source?: string }).source = source;
  }
  if (line !== undefined) {
    (record as { line?: number }).line = line;
  }
  if (column !== undefined) {
    (record as { column?: number }).column = column;
  }
  if (appVersion !== undefined) {
    (record as { appVersion?: string }).appVersion = appVersion;
  }
  return record;
}

function browserStorage(): KeyValueStorage {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // Access can be denied in private/sandboxed contexts; retain in memory.
  }
  return new MemoryStorage();
}

function recordValue(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

function defaultTarget(): CrashDiagnosticsTarget | null {
  const candidate = globalThis as unknown as Partial<CrashDiagnosticsTarget>;
  return typeof candidate.addEventListener === 'function' && typeof candidate.removeEventListener === 'function'
    ? (candidate as CrashDiagnosticsTarget)
    : null;
}

/** Bounded crash store; storage failures never escape an error handler. */
export class CrashLogStore {
  private readonly storage: KeyValueStorage;
  private readonly storageKey: string;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly appVersion: string | undefined;
  private records: CrashRecord[];

  constructor(options: CrashLogStoreOptions = {}) {
    this.storage = options.storage ?? browserStorage();
    this.storageKey = options.storageKey ?? 'xq:crash-log';
    const requestedMaximum = options.maxEntries ?? 20;
    this.maxEntries = Number.isSafeInteger(requestedMaximum)
      ? Math.max(1, requestedMaximum)
      : 20;
    this.now = options.now ?? (() => Date.now());
    this.appVersion = options.appVersion;
    this.records = this.load();
  }

  capture(error: unknown, context: {
    kind?: CrashKind;
    source?: string;
    line?: number;
    column?: number;
    timestamp?: number;
  } = {}): CrashRecord {
    const details = recordValue(error);
    const rawMessage = details?.message ?? (typeof error === 'string' ? error : error instanceof Error ? error.message : '');
    const message = safeString(rawMessage, 1024) ?? 'Unknown crash';
    const rawStack = details?.stack ?? (error instanceof Error ? error.stack : undefined);
    const timestamp = safeInteger(context.timestamp ?? this.now()) ?? Date.now();
    const record: CrashRecord = {
      version: 1,
      timestamp,
      kind: context.kind ?? 'manual',
      message,
    };
    const stack = safeString(rawStack);
    const source = safeString(context.source, 2048);
    const line = safeInteger(context.line);
    const column = safeInteger(context.column);
    if (stack !== undefined) {
      (record as { stack?: string }).stack = stack;
    }
    if (source !== undefined) {
      (record as { source?: string }).source = source;
    }
    if (line !== undefined) {
      (record as { line?: number }).line = line;
    }
    if (column !== undefined) {
      (record as { column?: number }).column = column;
    }
    if (this.appVersion !== undefined) {
      (record as { appVersion?: string }).appVersion = this.appVersion;
    }
    this.records.push(record);
    if (this.records.length > this.maxEntries) {
      this.records.splice(0, this.records.length - this.maxEntries);
    }
    this.persist();
    return { ...record };
  }

  list(): CrashRecord[] {
    return this.records.map((record) => ({ ...record }));
  }

  clear(): void {
    this.records = [];
    try {
      this.storage.removeItem(this.storageKey);
    } catch {
      // Clearing is best-effort; the in-memory log is already empty.
    }
  }

  exportJson(): string {
    const payload: StoredCrashLog = {
      format: 'xq-crash-log',
      version: 1,
      records: this.list(),
    };
    return JSON.stringify(payload);
  }

  private load(): CrashRecord[] {
    try {
      const text = this.storage.getItem(this.storageKey);
      if (text === null || text.length === 0) {
        return [];
      }
      const parsed: unknown = JSON.parse(text);
      const values = Array.isArray(parsed) ? parsed : isRecord(parsed) && Array.isArray(parsed.records) ? parsed.records : [];
      const loaded: CrashRecord[] = [];
      for (const value of values) {
        const record = normalizeRecord(value);
        if (record !== null) {
          loaded.push(record);
        }
      }
      return loaded.slice(-this.maxEntries);
    } catch {
      return [];
    }
  }

  private persist(): void {
    const payload: StoredCrashLog = {
      format: 'xq-crash-log',
      version: 1,
      records: this.records,
    };
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(payload));
    } catch {
      // A full/quota-denied store must not turn one crash into another.
    }
  }
}

/**
 * Install local error handlers and return an idempotent uninstall function.
 * No crash data leaves the device; callers may pass an explicit target in tests.
 */
export function installCrashDiagnostics(options: CrashDiagnosticsOptions): () => void {
  const target = options.target ?? defaultTarget();
  if (target === null) {
    return () => {};
  }

  const onError: EventListener = (event) => {
    const details = recordValue(event);
    const error = details?.error;
    if (error !== undefined) {
      options.store.capture(error, {
        kind: 'error',
        source: typeof details?.filename === 'string' ? details.filename : undefined,
        line: safeInteger(details?.lineno),
        column: safeInteger(details?.colno),
      });
      return;
    }
    options.store.capture(details?.message ?? 'Unknown error', { kind: 'error' });
  };

  const onRejection: EventListener = (event) => {
    const details = recordValue(event);
    options.store.capture(details?.reason ?? event, { kind: 'unhandledrejection' });
  };

  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);

  let installed = true;
  return () => {
    if (!installed) {
      return;
    }
    installed = false;
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}