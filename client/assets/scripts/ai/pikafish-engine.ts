import type {
  PikafishResourceLoader,
  PikafishTransportFactory,
  UciTransport,
} from './uci-transport';
import { createAbortController } from './abort-controller';

export interface PikafishEngineOptions {
  loadResources?: PikafishResourceLoader;
  createTransport?: PikafishTransportFactory;
  /** UCI startup handshake budget (not the per-move search budget). */
  startupTimeoutMs?: number;
  /** Maximum time close waits for in-flight cleanup before returning. */
  shutdownGraceMs?: number;
}

export class UciTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Pikafish did not answer within ${timeoutMs}ms`);
    this.name = 'UciTimeoutError';
  }
}

export class UciClosedError extends Error {
  constructor(message = 'Pikafish process closed unexpectedly') {
    super(message);
    this.name = 'UciClosedError';
  }
}

export function makeAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('aborted', 'AbortError');
  }
  const error = new Error('aborted');
  error.name = 'AbortError';
  return error;
}

export function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
}

function positiveTimeout(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return Math.max(1, Math.floor(value));
}

function sanitizeUciValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal !== undefined && signal.aborted) {
    throw makeAbortError();
  }
}

function remainingMs(deadline: number): number {
  return positiveTimeout(deadline - Date.now(), 1);
}

/** Race a host promise against one shared startup deadline and AbortSignal. */
function withDeadline<T>(
  operation: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  if (signal !== undefined && signal.aborted) {
    return Promise.reject(makeAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cleanup = (): void => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      if (signal !== undefined) {
        signal.removeEventListener('abort', onAbort);
      }
    };
    const finish = (): boolean => {
      if (settled) {
        return false;
      }
      settled = true;
      cleanup();
      return true;
    };
    const succeed = (value: T): void => {
      if (finish()) {
        resolve(value);
      }
    };
    const fail = (error: unknown): void => {
      if (finish()) {
        reject(error);
      }
    };
    const onAbort = (): void => fail(makeAbortError());
    operation.then(succeed, fail);
    timer = setTimeout(() => fail(new UciTimeoutError(timeoutMs)), timeoutMs);
    if (signal !== undefined) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

type LineListener = (line: string) => void;
type ExitListener = (error?: Error) => void;

/**
 * Small UCI protocol adapter. It owns at most one engine transport and returns
 * `null` when Pikafish is unavailable, leaving policy/fallback choice to the
 * caller. Abort and timeout paths terminate and await the transport before
 * rejecting so callers cannot leave an engine process behind by accident.
 */
export class PikafishEngine {
  private readonly options: PikafishEngineOptions;
  private readonly shutdownGraceMs: number;
  private readonly shutdownController = createAbortController();
  private transport: UciTransport | null = null;
  private lineListeners = new Set<LineListener>();
  private exitListeners = new Set<ExitListener>();
  private removeLineListener: (() => void) | null = null;
  private removeExitListener: (() => void) | null = null;
  private initPromise: Promise<boolean> | null = null;
  private closePromise: Promise<void> | null = null;
  private finalClosePromise: Promise<void> | null = null;
  private pendingOperations = new Set<Promise<void>>();
  private pendingTransportClosers = new Set<() => void>();
  private pendingBestMoves = new Set<Promise<void>>();
  private operationQueue: Promise<void> = Promise.resolve();
  private lifecycleGeneration = 0;
  private ready = false;
  private disposed = false;

  constructor(options: PikafishEngineOptions) {
    this.options = options;
    this.shutdownGraceMs = positiveTimeout(options.shutdownGraceMs ?? 500, 500);
  }

  get available(): boolean {
    return this.ready && this.transport !== null && !this.disposed;
  }

  get processId(): number | null {
    return this.transport?.pid ?? null;
  }

  async init(signal?: AbortSignal): Promise<boolean> {
    throwIfAborted(signal);
    if (this.disposed) {
      throw new Error('Pikafish engine has been disposed');
    }
    if (this.ready) {
      return true;
    }

    let initialization = this.initPromise;
    if (initialization === null) {
      const attempt = this.initialize();
      this.initPromise = attempt;
      initialization = attempt;
      void attempt.then(
        () => {
          if (this.initPromise === attempt) {
            this.initPromise = null;
          }
        },
        () => {
          if (this.initPromise === attempt) {
            this.initPromise = null;
          }
        },
      );
    }
    // The engine owns the shared backend lifecycle. A caller's signal only
    // cancels that caller's wait; it must not dispose an initialization that
    // another bestMove may still need.
    return signal === undefined
      ? initialization
      : this.waitForInitialization(initialization, signal);
  }

  async bestMove(fen: string, timeMs: number, signal?: AbortSignal, depth = 0): Promise<string | null> {
    if (signal !== undefined && signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('Pikafish engine has been disposed');
    }
    const operation = () => this.raceWithShutdown(() => this.search(fen, timeMs, signal, depth));
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    const settled = result.then(
      () => undefined,
      () => undefined,
    );
    this.pendingBestMoves.add(settled);
    void settled.then(() => this.pendingBestMoves.delete(settled));
    return result;
  }

  /** Synchronous interface method: starts cleanup without blocking the caller. */
  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.ready = false;
    this.lifecycleGeneration += 1;
    this.shutdownController.abort();
    for (const abandon of Array.from(this.pendingTransportClosers)) {
      abandon();
    }
    this.finalClosePromise = this.closeTransport();
  }

  /** Completion hook bounded by shutdownGraceMs for external host resources. */
  async whenClosed(): Promise<void> {
    if (!this.disposed) {
      await (this.closePromise ?? Promise.resolve());
      return;
    }

    // Every public bestMove call races the internal shutdown signal, so these
    // promises are already settling and must not remain pending past close.
    const pendingBestMoves = Array.from(this.pendingBestMoves);
    if (pendingBestMoves.length > 0) {
      await Promise.all(pendingBestMoves);
    }

    const deadline = Date.now() + this.shutdownGraceMs;
    const cleanup: Promise<void>[] = [];
    const initialization = this.initPromise;
    if (initialization !== null) {
      cleanup.push(initialization.then(
        () => undefined,
        () => undefined,
      ));
    }
    const close = this.finalClosePromise ?? this.closePromise;
    if (close !== null) {
      cleanup.push(close);
    }
    if (this.pendingOperations.size > 0) {
      cleanup.push(Promise.all(Array.from(this.pendingOperations)).then(
        () => undefined,
        () => undefined,
      ));
    }
    if (cleanup.length > 0) {
      await this.waitWithin(deadline, Promise.all(cleanup));
    }
  }

  private async initialize(): Promise<boolean> {
    const generation = this.lifecycleGeneration;
    if (this.closePromise !== null) {
      await this.closePromise;
    }
    if (this.disposed || generation !== this.lifecycleGeneration) {
      throw new Error('Pikafish engine has been disposed');
    }
    const loadResources = this.options.loadResources;
    const createTransport = this.options.createTransport;
    if (loadResources === undefined || createTransport === undefined) {
      return false;
    }

    const startupTimeout = positiveTimeout(this.options.startupTimeoutMs ?? 3000, 3000);
    const deadline = Date.now() + startupTimeout;
    const resourcesPromise = Promise.resolve().then(() => loadResources());
    let resources;
    try {
      resources = await withDeadline(resourcesPromise, remainingMs(deadline));
    } catch {
      return false;
    }
    if (resources === null) {
      return false;
    }
    if (this.disposed || generation !== this.lifecycleGeneration) {
      throw new Error('Pikafish engine has been disposed');
    }

    const transportPromise = Promise.resolve().then(() => createTransport(resources));
    let decisionMade = false;
    let resolveDecision: (adopted: boolean) => void = () => undefined;
    const decision = new Promise<boolean>((resolve) => {
      resolveDecision = resolve;
    });
    let closeAttempt: () => void = () => undefined;
    const abandon = (): void => {
      if (decisionMade) {
        return;
      }
      decisionMade = true;
      this.pendingTransportClosers.delete(closeAttempt);
      resolveDecision(false);
    };
    const adopt = (): boolean => {
      if (this.disposed || generation !== this.lifecycleGeneration) {
        abandon();
        return false;
      }
      if (decisionMade) {
        return false;
      }
      decisionMade = true;
      this.pendingTransportClosers.delete(closeAttempt);
      resolveDecision(true);
      return true;
    };
    closeAttempt = abandon;
    this.pendingTransportClosers.add(closeAttempt);
    this.trackPendingOperation(transportPromise.then(
      async (lateTransport) => {
        const adopted = await decision;
        if (!adopted || this.disposed || generation !== this.lifecycleGeneration) {
          await this.terminateTransport(lateTransport);
        }
      },
      () => abandon(),
    ));

    let transport: UciTransport;
    try {
      transport = await withDeadline(transportPromise, remainingMs(deadline));
    } catch {
      abandon();
      return false;
    }
    if (!adopt()) {
      throw new Error('Pikafish engine has been disposed');
    }

    this.attachTransport(transport);
    try {
      transport.write('uci');
      await this.waitForLine((line) => line.trim() === 'uciok', remainingMs(deadline));
      if (this.disposed || generation !== this.lifecycleGeneration) {
        throw new Error('Pikafish engine has been disposed');
      }
      if (resources.evalFilePath !== undefined && resources.evalFilePath.length > 0) {
        transport.write('setoption name EvalFile value ' + sanitizeUciValue(resources.evalFilePath));
      }
      transport.write('isready');
      await this.waitForLine((line) => line.trim() === 'readyok', remainingMs(deadline));
      if (this.disposed || generation !== this.lifecycleGeneration) {
        throw new Error('Pikafish engine has been disposed');
      }
      transport.write('ucinewgame');
      this.ready = true;
      return true;
    } catch {
      await this.closeTransport();
      if (this.disposed || generation !== this.lifecycleGeneration) {
        throw new Error('Pikafish engine has been disposed');
      }
      return false;
    }
  }

  private async search(fen: string, timeMs: number, signal?: AbortSignal, depth = 0): Promise<string | null> {
    if (signal !== undefined && signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('Pikafish engine has been disposed');
    }
    if (!this.available) {
      const initialized = await this.init(signal);
      if (!initialized) {
        return null;
      }
    }
    if (signal !== undefined && signal.aborted) {
      throw makeAbortError();
    }

    const transport = this.transport;
    if (transport === null || !this.ready) {
      return null;
    }
    const timeoutMs = positiveTimeout(timeMs, 1000);
    const response = this.waitForLine(
      (line) => /^bestmove(?:\s|$)/.test(line.trim()),
      timeoutMs,
      signal,
    );
    try {
      transport.write('position fen ' + sanitizeUciValue(fen));
      const depthClause = depth > 0 ? ' depth ' + Math.floor(depth) : '';
      transport.write('go movetime ' + timeoutMs + depthClause);
    } catch {
      await this.closeTransport();
      if (this.disposed) {
        throw new Error('Pikafish engine has been disposed');
      }
      return null;
    }

    try {
      const line = await response;
      const rest = line.trim().slice('bestmove'.length).trim();
      if (rest.length === 0 || rest === '(none)') {
        return null;
      }
      return rest.split(/\s+/)[0];
    } catch (error) {
      if (isAbortError(error)) {
        this.safeWrite('stop');
        await this.closeTransport();
        throw error;
      }
      if (error instanceof UciTimeoutError) {
        this.safeWrite('stop');
        await this.closeTransport();
        throw error;
      }
      this.ready = false;
      await this.closeTransport();
      if (this.disposed) {
        throw new Error('Pikafish engine has been disposed');
      }
      return null;
    }
  }

  private trackPendingOperation(operation: Promise<unknown>): void {
    const settled = operation.then(
      () => undefined,
      () => undefined,
    );
    this.pendingOperations.add(settled);
    void settled.then(() => this.pendingOperations.delete(settled));
  }

  private async waitWithin(deadline: number, operation: Promise<unknown>): Promise<void> {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      return;
    }
    try {
      await withDeadline(operation, remaining);
    } catch {
      // Shutdown is bounded even when a host factory or reaper never settles.
    }
  }

  private raceWithShutdown<T>(start: () => Promise<T>): Promise<T> {
    const signal = this.shutdownController.signal;
    if (signal.aborted) {
      return Promise.reject(new Error('Pikafish engine has been disposed'));
    }
    const operation = start();
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const cleanup = (): void => signal.removeEventListener('abort', onAbort);
      const finish = (): boolean => {
        if (settled) {
          return false;
        }
        settled = true;
        cleanup();
        return true;
      };
      const onAbort = (): void => {
        if (finish()) {
          reject(new Error('Pikafish engine has been disposed'));
        }
      };
      operation.then(
        (value) => {
          if (finish()) {
            resolve(value);
          }
        },
        (error) => {
          if (finish()) {
            reject(error);
          }
        },
      );
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  private async terminateTransport(transport: UciTransport): Promise<void> {
    try {
      await transport.terminate();
    } catch {
      // The host reported a cleanup failure; do not deadlock shutdown.
    }
  }

  private attachTransport(transport: UciTransport): void {
    this.transport = transport;
    this.ready = false;
    this.removeLineListener = transport.onLine((line) => {
      for (const listener of Array.from(this.lineListeners)) {
        listener(line);
      }
    });
    this.removeExitListener = transport.onExit((error) => {
      this.ready = false;
      const reported = error ?? new UciClosedError();
      for (const listener of Array.from(this.exitListeners)) {
        listener(reported);
      }
    });
  }

  private waitForLine(
    predicate: (line: string) => boolean,
    timeoutMs: number,
    signal?: AbortSignal,
  ): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = (): void => {
        this.lineListeners.delete(onLine);
        this.exitListeners.delete(onExit);
        if (timer !== null) {
          clearTimeout(timer);
        }
        if (signal !== undefined) {
          signal.removeEventListener('abort', onAbort);
        }
      };
      const finish = (error: Error | null, line?: string): void => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        if (error !== null) {
          reject(error);
        } else {
          resolve(line ?? '');
        }
      };
      const onLine = (line: string): void => {
        if (predicate(line)) {
          finish(null, line);
        }
      };
      const onExit = (error?: Error): void => {
        finish(error ?? new UciClosedError());
      };
      const onAbort = (): void => {
        finish(makeAbortError());
      };

      this.lineListeners.add(onLine);
      this.exitListeners.add(onExit);
      timer = setTimeout(() => finish(new UciTimeoutError(timeoutMs)), timeoutMs);
      if (signal !== undefined) {
        if (signal.aborted) {
          onAbort();
          return;
        }
        signal.addEventListener('abort', onAbort, { once: true });
      }
    });
  }

  private safeWrite(command: string): void {
    const transport = this.transport;
    if (transport === null || !transport.running) {
      return;
    }
    try {
      transport.write(command);
    } catch {
      // Cleanup below is the authoritative path.
    }
  }

  private closeTransport(): Promise<void> {
    if (this.closePromise !== null) {
      return this.closePromise;
    }
    const transport = this.transport;
    this.transport = null;
    this.ready = false;
    const pendingExitListeners = Array.from(this.exitListeners);
    this.lineListeners.clear();
    this.exitListeners.clear();
    for (const listener of pendingExitListeners) {
      listener(new UciClosedError('Pikafish engine is closing'));
    }
    const closing = (async (): Promise<void> => {
      if (transport !== null) {
        try {
          await transport.terminate();
        } catch {
          // The host reported a cleanup failure; do not deadlock the AI call.
        }
      }
      this.removeLineListener?.();
      this.removeExitListener?.();
      this.removeLineListener = null;
      this.removeExitListener = null;
    })();
    const holder: { promise: Promise<void> | null } = { promise: null };
    const tracked = closing.finally(() => {
      if (this.closePromise === holder.promise) {
        this.closePromise = null;
      }
    });
    holder.promise = tracked;
    this.closePromise = tracked;
    return tracked;
  }

  private waitForInitialization(initialization: Promise<boolean>, signal: AbortSignal): Promise<boolean> {
    if (signal.aborted) {
      return Promise.reject(makeAbortError());
    }
    return new Promise<boolean>((resolve, reject) => {
      let settled = false;
      const cleanup = (): void => signal.removeEventListener('abort', onAbort);
      const finish = (): boolean => {
        if (settled) {
          return false;
        }
        settled = true;
        cleanup();
        return true;
      };
      const onAbort = (): void => {
        if (finish()) {
          reject(makeAbortError());
        }
      };
      initialization.then(
        (value) => {
          if (finish()) {
            resolve(value);
          }
        },
        (error) => {
          if (finish()) {
            reject(error);
          }
        },
      );
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
}
