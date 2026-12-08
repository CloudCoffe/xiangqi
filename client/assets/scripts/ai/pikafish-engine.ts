import type {
  PikafishResourceLoader,
  PikafishTransportFactory,
  UciTransport,
} from './uci-transport';

export interface PikafishEngineOptions {
  loadResources?: PikafishResourceLoader;
  createTransport?: PikafishTransportFactory;
  /** UCI startup handshake budget (not the per-move search budget). */
  startupTimeoutMs?: number;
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
  private transport: UciTransport | null = null;
  private lineListeners = new Set<LineListener>();
  private exitListeners = new Set<ExitListener>();
  private removeLineListener: (() => void) | null = null;
  private removeExitListener: (() => void) | null = null;
  private initPromise: Promise<boolean> | null = null;
  private closePromise: Promise<void> | null = null;
  private finalClosePromise: Promise<void> | null = null;
  private operationQueue: Promise<void> = Promise.resolve();
  private ready = false;
  private disposed = false;

  constructor(options: PikafishEngineOptions) {
    this.options = options;
  }

  get available(): boolean {
    return this.ready && this.transport !== null && !this.disposed;
  }

  get processId(): number | null {
    return this.transport?.pid ?? null;
  }

  async init(): Promise<boolean> {
    if (this.disposed) {
      throw new Error('Pikafish engine has been disposed');
    }
    if (this.ready) {
      return true;
    }
    if (this.initPromise !== null) {
      return this.initPromise;
    }
    const attempt = this.initialize();
    this.initPromise = attempt;
    try {
      return await attempt;
    } finally {
      if (this.initPromise === attempt) {
        this.initPromise = null;
      }
    }
  }

  async bestMove(fen: string, timeMs: number, signal?: AbortSignal, depth = 0): Promise<string | null> {
    if (signal !== undefined && signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('Pikafish engine has been disposed');
    }
    const operation = () => this.search(fen, timeMs, signal, depth);
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  /** Synchronous interface method: starts cleanup without blocking the caller. */
  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.ready = false;
    this.finalClosePromise = this.closeTransport();
  }

  /** Completion hook used by tests and graceful host shutdown. */
  whenClosed(): Promise<void> {
    if (this.finalClosePromise !== null) {
      return this.finalClosePromise;
    }
    if (this.closePromise !== null) {
      return this.closePromise;
    }
    return Promise.resolve();
  }

  private async initialize(): Promise<boolean> {
    if (this.closePromise !== null) {
      await this.closePromise;
    }
    const loadResources = this.options.loadResources;
    const createTransport = this.options.createTransport;
    if (loadResources === undefined || createTransport === undefined) {
      return false;
    }

    let resources;
    try {
      resources = await loadResources();
    } catch {
      return false;
    }
    if (resources === null) {
      return false;
    }

    let transport: UciTransport;
    try {
      transport = await createTransport(resources);
    } catch {
      return false;
    }
    if (this.disposed) {
      try {
        await transport.terminate();
      } catch {
        // The engine is already gone; disposal still owns cleanup.
      }
      throw new Error('Pikafish engine has been disposed');
    }

    this.attachTransport(transport);
    const startupTimeout = positiveTimeout(this.options.startupTimeoutMs ?? 3000, 3000);
    try {
      transport.write('uci');
      await this.waitForLine((line) => line.trim() === 'uciok', startupTimeout);
      if (resources.evalFilePath !== undefined && resources.evalFilePath.length > 0) {
        transport.write('setoption name EvalFile value ' + sanitizeUciValue(resources.evalFilePath));
      }
      transport.write('isready');
      await this.waitForLine((line) => line.trim() === 'readyok', startupTimeout);
      transport.write('ucinewgame');
      this.ready = true;
      return true;
    } catch {
      await this.closeTransport();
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
      const initialized = await this.init();
      if (!initialized) {
        return null;
      }
    }
    if (signal !== undefined && signal.aborted) {
      await this.closeTransport();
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
      return null;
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
    this.lineListeners.clear();
    this.exitListeners.clear();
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
    this.closePromise = closing.finally(() => {
      if (this.closePromise === closing) {
        this.closePromise = null;
      }
    });
    return this.closePromise;
  }
}
