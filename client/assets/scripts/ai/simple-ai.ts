/**
 * xq-ai facade.
 *
 * Pikafish is used when the host supplies resources and a UCI transport. The
 * public AiEngine methods stay exactly as frozen in core/types.ts. Any missing
 * resource, startup failure, search timeout or invalid engine move falls back
 * to a deadline-bounded local search; only an AbortSignal rejection is
 * propagated without a fallback.
 */
import type { AiEngine, AiOptions, Move, Position, RuleEngine } from '../core/types';
import { FakeRuleEngine } from '../core/rule-engine';
import {
  PikafishEngine,
  isAbortError,
  makeAbortError,
} from './pikafish-engine';
import type {
  PikafishResourceLoader,
  PikafishTransportFactory,
} from './uci-transport';
import { selectFallbackMove } from './fallback-search';
import { createAbortController } from './abort-controller';

export interface AiDifficultyProfile {
  level: 1 | 2 | 3 | 4 | 5;
  timeMs: number;
  depth: number;
  fallbackDepth: number;
  randomPool: number;
}

/** Five progressively stronger and slower fallback profiles. */
export const AI_DIFFICULTIES: Readonly<Record<1 | 2 | 3 | 4 | 5, AiDifficultyProfile>> = {
  1: { level: 1, timeMs: 300, depth: 1, fallbackDepth: 1, randomPool: 12 },
  2: { level: 2, timeMs: 600, depth: 4, fallbackDepth: 2, randomPool: 8 },
  3: { level: 3, timeMs: 1200, depth: 8, fallbackDepth: 3, randomPool: 5 },
  4: { level: 4, timeMs: 2000, depth: 12, fallbackDepth: 4, randomPool: 3 },
  5: { level: 5, timeMs: 3000, depth: 20, fallbackDepth: 5, randomPool: 1 },
};

/**
 * The heuristic fallback searches synchronously on the UI thread. Keep that
 * path bounded even when a stronger Pikafish profile is selected; the native
 * engine remains free to use the full profile budget.
 */
export const AI_FALLBACK_MAX_TIME_MS = 600;

export function difficultyProfile(level: 1 | 2 | 3 | 4 | 5): AiDifficultyProfile {
  return AI_DIFFICULTIES[level];
}
export interface SimpleAiOptions {
  loadResources?: PikafishResourceLoader;
  createTransport?: PikafishTransportFactory;
  startupTimeoutMs?: number;
  random?: () => number;
}

/**
 * Convert the project's 0..89 board coordinates to standard Xiangqi UCI.
 * Square 0 is the black-left square on FEN rank 9; UCI rank 0 is red's side.
 */
export function squareToUci(square: number): string {
  if (!Number.isInteger(square) || square < 0 || square >= 90) {
    throw new Error(`invalid square for UCI: ${String(square)}`);
  }
  const file = String.fromCharCode('a'.charCodeAt(0) + (square % 9));
  const rank = 9 - Math.floor(square / 9);
  return file + String(rank);
}

export function parseUciSquare(text: string): number {
  const match = /^([a-i])([0-9])$/.exec(text);
  if (match === null) {
    throw new Error(`invalid UCI square: ${text}`);
  }
  const file = match[1].charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(match[2]);
  if (rank < 0 || rank > 9) {
    throw new Error(`invalid UCI square: ${text}`);
  }
  return (9 - rank) * 9 + file;
}

export function moveToUci(move: Pick<Move, 'from' | 'to'>): string {
  return squareToUci(move.from) + squareToUci(move.to);
}

export function parseUciMove(text: string): Move {
  const match = /^([a-i][0-9])([a-i][0-9])$/.exec(text.trim().toLowerCase());
  if (match === null) {
    throw new Error(`invalid UCI move: ${text}`);
  }
  return { from: parseUciSquare(match[1]), to: parseUciSquare(match[2]) };
}

function cloneMove(move: Move): Move {
  return move.capture === undefined
    ? { from: move.from, to: move.to }
    : { from: move.from, to: move.to, capture: move.capture };
}

function matchingLegalMove(candidate: Move, legalMoves: readonly Move[]): Move | null {
  for (const legal of legalMoves) {
    if (legal.from === candidate.from && legal.to === candidate.to) {
      return cloneMove(legal);
    }
  }
  return null;
}

/**
 * Default AI implementation. With no injected Pikafish factory it ranks legal
 * moves and searches within the caller's time budget, so offline play still
 * has five meaningfully different difficulty levels.
 */
export class SimpleAi implements AiEngine {
  private readonly engine: RuleEngine;
  private readonly pikafishOptions: SimpleAiOptions;
  private readonly random: () => number;
  private readonly shutdownController = createAbortController();
  private pikafish: PikafishEngine | null = null;
  private initPromise: Promise<void> | null = null;
  private pendingBestMoves = new Set<Promise<void>>();
  private disposed = false;

  constructor(engine: RuleEngine = new FakeRuleEngine(), options: SimpleAiOptions = {}) {
    this.engine = engine;
    this.pikafishOptions = options;
    this.random = options.random ?? Math.random;
  }

  async init(): Promise<void> {
    await this.raceWithShutdown(() => this.ensureInitialized());
  }

  bestMove(p: Position, o: AiOptions): Promise<Move> {
    const result = this.runBestMove(p, o);
    const settled = result.then(
      () => undefined,
      () => undefined,
    );
    this.pendingBestMoves.add(settled);
    void settled.then(() => this.pendingBestMoves.delete(settled));
    return result;
  }

  private async runBestMove(p: Position, o: AiOptions): Promise<Move> {
    if (o.signal !== undefined && o.signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('AI engine has been disposed');
    }

    const profile = difficultyProfile(o.level);
    const startedAt = Date.now();
    const requestedMs = Number.isFinite(o.timeMs)
      ? Math.max(0, Math.floor(o.timeMs))
      : (o.timeMs === Number.POSITIVE_INFINITY ? profile.timeMs : 0);
    const timeMs = Math.min(profile.timeMs, requestedMs);
    const deadline = startedAt + timeMs;

    const initialized = await this.initializeForDecision(o.signal, Math.max(0, deadline - Date.now()));
    if (o.signal !== undefined && o.signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('AI engine has been disposed');
    }

    const legalMoves = this.engine.legalMoves(p);
    if (legalMoves.length === 0) {
      throw new Error('no legal moves available');
    }

    const backend = initialized ? this.pikafish : null;
    const backendTimeMs = Math.max(0, deadline - Date.now());
    if (backend !== null && backend.available && backendTimeMs > 0) {
      try {
        const uci = await backend.bestMove(p.fen, backendTimeMs, o.signal, profile.depth);
        if (o.signal !== undefined && o.signal.aborted) {
          throw makeAbortError();
        }
        if (this.disposed) {
          throw new Error('AI engine has been disposed');
        }
        if (uci !== null) {
          const parsed = parseUciMove(uci);
          const legal = matchingLegalMove(parsed, legalMoves);
          if (legal !== null) {
            return legal;
          }
        }
      } catch (error) {
        if (isAbortError(error)) {
          throw error;
        }
        if (this.disposed) {
          throw new Error('AI engine has been disposed');
        }
        // Timeout, malformed output and process loss all use the legal fallback.
      }
    }

    const fallback = selectFallbackMove(this.engine, p, legalMoves, {
      profile,
      timeMs: Math.min(
        AI_FALLBACK_MAX_TIME_MS,
        Math.max(0, deadline - Date.now()),
      ),
      random: this.random,
      signal: o.signal,
    });
    if (o.signal !== undefined && o.signal.aborted) {
      throw makeAbortError();
    }
    if (this.disposed) {
      throw new Error('AI engine has been disposed');
    }
    return fallback.move;
  }

  /** Synchronous interface method; cleanup continues in the background. */
  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.shutdownController.abort();
    this.pikafish?.dispose();
  }

  /** Process id for diagnostics and residue tests; null without a live engine. */
  get processId(): number | null {
    return this.pikafish?.processId ?? null;
  }

  /** Waits for all entered bestMove calls, then the backend close barrier. */
  async whenClosed(): Promise<void> {
    const pendingBestMoves = Array.from(this.pendingBestMoves);
    if (pendingBestMoves.length > 0) {
      await Promise.all(pendingBestMoves);
    }
    await (this.pikafish?.whenClosed() ?? Promise.resolve());
  }

  private initializeForDecision(signal: AbortSignal | undefined, timeoutMs: number): Promise<boolean> {
    if (timeoutMs <= 0) {
      return Promise.resolve(false);
    }
    if (signal !== undefined && signal.aborted) {
      return Promise.reject(makeAbortError());
    }

    const initialization = this.raceWithShutdown(() => this.ensureInitialized(signal));
    return new Promise<boolean>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = (): void => {
        if (timer !== null) {
          clearTimeout(timer);
        }
        signal?.removeEventListener('abort', onAbort);
      };
      const finish = (): boolean => {
        if (settled) {
          return false;
        }
        settled = true;
        cleanup();
        return true;
      };
      const succeed = (value: boolean): void => {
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
      initialization.then(
        () => succeed(true),
        (error) => {
          if (isAbortError(error)) {
            fail(error);
            return;
          }
          if (this.disposed) {
            fail(new Error('AI engine has been disposed'));
            return;
          }
          // A failed or unavailable startup simply selects the local fallback.
          succeed(false);
        },
      );
      timer = setTimeout(() => succeed(false), timeoutMs);
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  private async ensureInitialized(signal?: AbortSignal): Promise<void> {
    if (this.disposed) {
      throw new Error('AI engine has been disposed');
    }
    const backend = this.pikafish ?? new PikafishEngine({
      loadResources: this.pikafishOptions.loadResources,
      createTransport: this.pikafishOptions.createTransport,
      startupTimeoutMs: this.pikafishOptions.startupTimeoutMs,
    });
    this.pikafish = backend;
    if (backend.available) {
      return;
    }

    if (this.initPromise !== null) {
      await backend.init(signal);
      return;
    }

    const attempt = (async (): Promise<void> => {
      await backend.init(signal);
    })();
    this.initPromise = attempt;
    try {
      await attempt;
    } finally {
      if (this.initPromise === attempt) {
        this.initPromise = null;
      }
    }
  }

  private raceWithShutdown<T>(start: () => Promise<T>): Promise<T> {
    const signal = this.shutdownController.signal;
    if (signal.aborted) {
      return Promise.reject(new Error('AI engine has been disposed'));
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
          reject(new Error('AI engine has been disposed'));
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

}
