/**
 * xq-ai facade.
 *
 * Pikafish is used when the host supplies resources and a UCI transport. The
 * public AiEngine methods stay exactly as frozen in core/types.ts. Any missing
 * resource, startup failure, search timeout or invalid engine move falls back
 * to a random legal move; only an AbortSignal rejection is propagated without a
 * fallback.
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

export interface AiDifficultyProfile {
  level: 1 | 2 | 3 | 4 | 5;
  timeMs: number;
  depth: number;
  randomPool: number;
}

/** Five progressively stronger and slower fallback profiles. */
export const AI_DIFFICULTIES: Readonly<Record<1 | 2 | 3 | 4 | 5, AiDifficultyProfile>> = {
  1: { level: 1, timeMs: 300, depth: 1, randomPool: 12 },
  2: { level: 2, timeMs: 600, depth: 4, randomPool: 8 },
  3: { level: 3, timeMs: 1200, depth: 8, randomPool: 5 },
  4: { level: 4, timeMs: 2000, depth: 12, randomPool: 3 },
  5: { level: 5, timeMs: 3000, depth: 20, randomPool: 1 },
};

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
 * Default AI implementation. With no injected Pikafish factory it behaves as a
 * valid random legal-move engine, which also makes tests and offline startup
 * deterministic and non-blocking.
 */
export class SimpleAi implements AiEngine {
  private readonly engine: RuleEngine;
  private readonly pikafishOptions: SimpleAiOptions;
  private readonly random: () => number;
  private readonly shutdownController = new AbortController();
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
    await this.raceWithShutdown(() => this.ensureInitialized(o.signal));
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

    const profile = difficultyProfile(o.level);
    const timeMs = Math.min(profile.timeMs, o.timeMs > 0 ? Math.floor(o.timeMs) : profile.timeMs);
    const backend = this.pikafish;
    if (backend !== null && backend.available) {
      try {
        const uci = await backend.bestMove(p.fen, timeMs, o.signal, profile.depth);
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

    return this.randomLegalMove(legalMoves, profile.randomPool);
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

  private randomLegalMove(legalMoves: readonly Move[], randomPool: number): Move {
    const poolSize = Math.max(1, Math.min(legalMoves.length, Math.floor(randomPool)));
    const raw = this.random();
    const bounded = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
    const index = Math.min(poolSize - 1, Math.floor(bounded * poolSize));
    return cloneMove(legalMoves[index]);
  }
}
