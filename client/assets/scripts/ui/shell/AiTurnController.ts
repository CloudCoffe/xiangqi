/**
 * PvE AI turn coordinator.
 *
 * The player is always Red and the local AI is always Black. This controller
 * owns only request lifetime, cancellation and the thinking presentation flag;
 * accepted AI moves still enter through GameHudModel.playMove so the canonical
 * session, HUD history, replay save and terminal result stay consistent.
 */
import type { AiEngine, AiOptions, Move, Position } from '../../core/types';
import { createAbortController, type AbortControllerLike } from '../../ai/abort-controller';
import { difficultyProfile } from '../../ai/simple-ai';
import type { CoreMoveOutcome } from './CoreGameAdapter';
import type { GameHudModel } from './GameHudModel';

export type AiTurnLevel = AiOptions['level'];
export type AiTurnCancelReason =
  | 'undo'
  | 'resign'
  | 'restart'
  | 'menu'
  | 'replay'
  | 'endgame'
  | 'draw-offer'
  | 'finished'
  | 'route-change'
  | 'dispose';

export interface AiTurnState {
  readonly thinking: boolean;
  /** Last recoverable AI failure, cleared by cancel/retry or a fresh turn. */
  readonly error: string | null;
  /** Most recently committed AI move, useful for diagnostics and tests. */
  readonly lastMove: Move | null;
  /** Monotonic request generation. Stale generations can never commit. */
  readonly generation: number;
}

export interface AiTurnControllerOptions {
  readonly hud: Pick<GameHudModel, 'legalMoves' | 'playMove' | 'state'>;
  readonly ai: Pick<AiEngine, 'bestMove'>;
  readonly level: () => AiTurnLevel;
  /** Derive the search budget from the same selected level by default. */
  readonly timeMs?: (level: AiTurnLevel) => number;
  /** Minimum visible thinking delay before the AI starts its search. */
  readonly minThinkMs?: number;
  readonly enabled?: boolean;
  /** Route boundary shared by every request entry point. */
  readonly canStart?: () => boolean;
  readonly onMoveCommitted?: (outcome: CoreMoveOutcome) => void;
  readonly logger?: Pick<Console, 'warn'>;
}

/**
 * Absolute safety ceiling for one turn. The selected difficulty profile owns
 * the real budget; this only prevents an injected/buggy caller from freezing
 * the UI indefinitely. The native Pikafish path can spend the full 2-3 seconds
 * used by the upper levels, while SimpleAi separately caps its synchronous
 * offline fallback.
 */
export const AI_TURN_MAX_TIME_MS = 6_000;
/** Prevent a nearly instant reply from hiding the human move animation. */
export const AI_TURN_MIN_THINK_MS = 700;

const IDLE_STATE: AiTurnState = Object.freeze({
  thinking: false,
  error: null,
  lastMove: null,
  generation: 0,
});

function cloneMove(move: Move): Move {
  return move.capture === undefined
    ? { from: move.from, to: move.to }
    : { from: move.from, to: move.to, capture: move.capture };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isSquare(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 90;
}

export class AiTurnController {
  private readonly hud: Pick<GameHudModel, 'legalMoves' | 'playMove' | 'state'>;
  private readonly ai: Pick<AiEngine, 'bestMove'>;
  private readonly level: () => AiTurnLevel;
  private readonly timeMs: (level: AiTurnLevel) => number;
  private readonly minThinkMs: number;
  private readonly enabled: boolean;
  private readonly canStart: () => boolean;
  private readonly onMoveCommitted: ((outcome: CoreMoveOutcome) => void) | undefined;
  private readonly logger: Pick<Console, 'warn'>;
  private readonly listeners = new Set<(state: AiTurnState) => void>();
  private stateValue: AiTurnState = IDLE_STATE;
  private generation = 0;
  private activeGeneration: number | null = null;
  private abortController: AbortControllerLike | null = null;
  private disposed = false;

  constructor(options: AiTurnControllerOptions) {
    this.hud = options.hud;
    this.ai = options.ai;
    this.level = options.level;
    this.timeMs = options.timeMs ?? ((level) => difficultyProfile(level).timeMs);
    this.minThinkMs = Math.max(0, Math.floor(options.minThinkMs ?? AI_TURN_MIN_THINK_MS));
    this.enabled = options.enabled ?? true;
    this.canStart = options.canStart ?? (() => true);
    this.onMoveCommitted = options.onMoveCommitted;
    this.logger = options.logger ?? console;
  }

  get state(): AiTurnState {
    return this.stateValue;
  }

  subscribe(listener: (state: AiTurnState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Called exactly once after the shell accepts a human move. The guard makes
   * repeated calls (including update/render re-entry) harmless.
   */
  notifyHumanMove(outcome: CoreMoveOutcome): void {
    if (
      !this.enabled ||
      this.disposed ||
      !outcome.ok ||
      outcome.before.side !== 0 ||
      outcome.result.type !== 'none'
    ) {
      return;
    }
    this.requestIfReady();
  }

  /** Retry the current Black turn after a recoverable AI failure. */
  retry(): void {
    if (this.disposed || this.stateValue.error === null) {
      return;
    }
    this.clearError();
    this.requestIfReady();
  }

  /** Start one AI turn when the canonical HUD is active on Black to move. */
  requestIfReady(): void {
    if (!this.enabled || this.disposed || !this.canStart() || this.stateValue.thinking) {
      return;
    }
    if (this.activeGeneration !== null) {
      return;
    }
    const hudState = this.hud.state;
    if (hudState.phase !== 'active' || hudState.sideToMove !== 1) {
      return;
    }

    const level = this.level();
    const timeMs = Math.max(
      1,
      Math.min(AI_TURN_MAX_TIME_MS, Math.floor(this.timeMs(level))),
    );
    const token = ++this.generation;
    const controller = createAbortController();
    this.activeGeneration = token;
    this.abortController = controller;
    this.updateState({ thinking: true, error: null, lastMove: null });
    void this.runTurn(token, controller, hudState.position, level, timeMs);
  }

  /** Invalidate the current request and clear the board-lock state. */
  cancel(_reason: AiTurnCancelReason): void {
    if (this.disposed) {
      return;
    }
    const hadTurn = this.activeGeneration !== null || this.stateValue.thinking;
    this.generation += 1;
    this.activeGeneration = null;
    this.abortController?.abort();
    this.abortController = null;
    if (hadTurn || this.stateValue.error !== null || this.stateValue.lastMove !== null) {
      this.stateValue = {
        thinking: false,
        error: null,
        lastMove: null,
        generation: this.generation,
      };
      this.publish();
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.cancel('dispose');
    this.disposed = true;
    this.listeners.clear();
  }

  private async runTurn(
    token: number,
    controller: AbortControllerLike,
    position: Position,
    level: AiTurnLevel,
    timeMs: number,
  ): Promise<void> {
    let failure: string | null = null;
    let committed: Move | null = null;
    try {
      if (this.minThinkMs > 0) {
        await this.waitForThinking(this.minThinkMs, controller);
        if (!this.isCurrent(token, controller, position)) {
          return;
        }
      }
      const candidate = await this.ai.bestMove(position, {
        level,
        timeMs,
        signal: controller.signal as unknown as AbortSignal,
      });
      if (!this.isCurrent(token, controller, position)) {
        return;
      }

      const legal = this.resolveLegalMove(candidate, position);
      if (legal === null) {
        throw new Error(
          `AI returned an illegal move: ${String(candidate.from)}->${String(candidate.to)}`,
        );
      }

      const outcome = this.hud.playMove(legal);
      if (!outcome.ok) {
        throw new Error('AI move was rejected by the canonical game session');
      }
      if (!this.isTokenActive(token, controller)) {
        return;
      }
      committed = cloneMove(legal);
      this.onMoveCommitted?.(outcome);
    } catch (error) {
      if (!this.isTokenActive(token, controller)) {
        return;
      }
      failure = messageOf(error);
      this.logger.warn(`[AiTurnController] ${failure}`);
    } finally {
      if (this.activeGeneration === token && this.abortController === controller) {
        this.activeGeneration = null;
        this.abortController = null;
        this.stateValue = {
          thinking: false,
          error: failure,
          lastMove: committed,
          generation: this.generation,
        };
        this.publish();
      }
    }
  }

  private resolveLegalMove(candidate: Move, position: Position): Move | null {
    if (!isSquare(candidate.from) || !isSquare(candidate.to)) {
      return null;
    }
    if (
      candidate.capture !== undefined &&
      (!Number.isInteger(candidate.capture) || candidate.capture < 0)
    ) {
      return null;
    }
    if (this.hud.state.position.fen !== position.fen || this.hud.state.sideToMove !== 1) {
      return null;
    }
    const legal = this.hud
      .legalMoves(candidate.from)
      .find(
        (move) =>
          move.to === candidate.to &&
          (candidate.capture === undefined || move.capture === candidate.capture),
      );
    return legal === undefined ? null : cloneMove(legal);
  }

  private isTokenActive(token: number, controller: AbortControllerLike): boolean {
    return (
      !this.disposed &&
      this.generation === token &&
      this.activeGeneration === token &&
      this.abortController === controller &&
      !controller.signal.aborted
    );
  }

  private isCurrent(token: number, controller: AbortControllerLike, position: Position): boolean {
    return (
      this.isTokenActive(token, controller) &&
      this.hud.state.position.fen === position.fen
    );
  }

  private waitForThinking(milliseconds: number, controller: AbortControllerLike): Promise<void> {
    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = (): void => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        controller.signal.removeEventListener('abort', onAbort);
        resolve();
      };
      const onAbort = (): void => finish();
      const timer = setTimeout(finish, milliseconds);
      controller.signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  private clearError(): void {
    if (this.stateValue.error === null) {
      return;
    }
    this.stateValue = {
      ...this.stateValue,
      error: null,
    };
    this.publish();
  }

  private updateState(next: Pick<AiTurnState, 'thinking' | 'error' | 'lastMove'>): void {
    this.stateValue = {
      ...next,
      generation: this.generation,
    };
    this.publish();
  }

  private publish(): void {
    const state = this.stateValue;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
