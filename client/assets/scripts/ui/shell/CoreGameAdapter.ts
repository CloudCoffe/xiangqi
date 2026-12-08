/**
 * Thin frontend boundary over the frozen P2 core contracts.
 *
 * UI/scene code depends on CoreGameAdapter, never on FakeRuleEngine or
 * FakeGameSession names directly. The concrete adapter constructs the canonical
 * RuleEngine/GameSession pair and keeps the session snapshot authoritative for
 * Position, move history and undo.
 */
import { FakeRuleEngine, clonePosition } from '../../core/rule-engine';
import { FakeGameSession, FakeReplay } from '../../core/session';
import type { SessionEndgameSource } from '../../core/session';
import type {
  GameResult,
  GameSession,
  Move,
  Piece,
  Position,
  Replay,
  RuleEngine,
  SaveGame,
} from '../../core/types';

export type CoreStartConfig = Parameters<GameSession['start']>[0];

export type CoreMoveOutcome =
  | {
      readonly ok: true;
      readonly before: Position;
      readonly after: Position;
      readonly move: Move;
      readonly captured: Piece | null;
      readonly result: GameResult;
      readonly fen: string;
    }
  | {
      readonly ok: false;
      readonly before: Position;
      readonly after: Position;
      readonly move: null;
      readonly captured: null;
      readonly result: GameResult;
      readonly fen: string;
    };

export interface CoreMoveAuthority {
  readonly position: Position;
  legalMoves(from?: number): Move[];
  playMove(move: Move): CoreMoveOutcome;
}

export interface CoreGameAdapter extends CoreMoveAuthority {
  readonly initialPosition: Position;
  readonly result: GameResult;
  start(config?: CoreStartConfig): void;
  /** Instantiate the frozen v1 Replay contract for one recorded game. */
  createReplay(record: SaveGame): Replay;
  legalMoves(from?: number): Move[];
  toChinese(move: Move, before: Position): string;
  play(move: Move): CoreMoveOutcome;
  undo(n?: number): boolean;
  resign(): GameResult;
  snapshot(): SaveGame;
}

export interface CoreGameAdapterOptions {
  readonly engine?: RuleEngine;
  readonly session?: GameSession;
  /** B10 catalog injected into the canonical GameSession endgame start path. */
  readonly endgames?: SessionEndgameSource;
  readonly now?: () => number;
}

function cloneMove(move: Move): Move {
  const copy: Move = { from: move.from, to: move.to };
  if (move.capture !== undefined) {
    copy.capture = move.capture;
  }
  return copy;
}

function cloneResult(result: GameResult): GameResult {
  const copy: GameResult = { type: result.type };
  if (result.winner !== undefined) {
    copy.winner = result.winner;
  }
  if (result.reason !== undefined) {
    copy.reason = result.reason;
  }
  return copy;
}

const DEFAULT_START: CoreStartConfig = { mode: 'pve' };

export class SessionCoreGameAdapter implements CoreGameAdapter {
  readonly engine: RuleEngine;
  readonly session: GameSession;
  private readonly initialPositionValue: Position;
  private startPositionValue: Position;
  private resultValue: GameResult = { type: 'none' };

  constructor(options: CoreGameAdapterOptions = {}) {
    this.engine = options.engine ?? new FakeRuleEngine();
    this.session =
      options.session ??
      new FakeGameSession(this.engine, {
        endgames: options.endgames,
        now: options.now ?? (() => Date.now()),
      });
    this.initialPositionValue = this.engine.initial();
    this.startPositionValue = clonePosition(this.initialPositionValue);
    this.start(DEFAULT_START);
  }

  get position(): Position {
    return clonePosition(this.session.snapshot().position);
  }

  get initialPosition(): Position {
    return clonePosition(this.initialPositionValue);
  }

  get result(): GameResult {
    return cloneResult(this.resultValue);
  }

  start(config: CoreStartConfig = DEFAULT_START): void {
    this.session.start(config);
    // SaveGame intentionally has no starting Position. Keep that start frame
    // internally so undo/result recomputation can still use the one canonical
    // GameSession/RuleEngine pair without fabricating a field in the contract.
    this.startPositionValue = clonePosition(this.session.snapshot().position);
    this.resultValue = { type: 'none' };
  }

  createReplay(record: SaveGame): Replay {
    const replay = new FakeReplay(this.engine);
    replay.load(record);
    return replay;
  }

  legalMoves(from?: number): Move[] {
    return this.engine.legalMoves(this.position, from).map(cloneMove);
  }

  toChinese(move: Move, before: Position): string {
    return this.engine.toChinese(move, before);
  }

  playMove(move: Move): CoreMoveOutcome {
    return this.play(move);
  }

  play(move: Move): CoreMoveOutcome {
    const before = this.position;
    if (this.resultValue.type !== 'none') {
      return this.reject(before);
    }
    const candidate = this.engine
      .legalMoves(before, move.from)
      .find(
        (legal) =>
          legal.to === move.to &&
          (move.capture === undefined || legal.capture === move.capture),
      );
    if (candidate === undefined) {
      return this.reject(before);
    }

    const captured =
      candidate.capture === undefined
        ? null
        : before.pieces.find((piece) => piece.id === candidate.capture) ?? null;
    const outcome = this.session.play(candidate);
    if (!outcome.ok) {
      this.resultValue = cloneResult(outcome.result);
      return this.reject(before);
    }

    const after = this.position;
    this.resultValue = cloneResult(outcome.result);
    return {
      ok: true,
      before,
      after,
      move: cloneMove(candidate),
      captured: captured === null ? null : { ...captured },
      result: cloneResult(this.resultValue),
      fen: after.fen,
    };
  }

  undo(n = 1): boolean {
    if (!this.session.undo(n)) {
      return false;
    }
    this.recomputeResult();
    return true;
  }

  resign(): GameResult {
    this.resultValue = cloneResult(this.session.resign());
    return cloneResult(this.resultValue);
  }

  snapshot(): SaveGame {
    return this.session.snapshot();
  }

  private reject(before: Position): CoreMoveOutcome {
    const unchanged = clonePosition(before);
    return {
      ok: false,
      before: unchanged,
      after: clonePosition(unchanged),
      move: null,
      captured: null,
      result: cloneResult(this.resultValue),
      fen: unchanged.fen,
    };
  }

  private recomputeResult(): void {
    const snapshot = this.session.snapshot();
    let replay = clonePosition(this.startPositionValue);
    const history = [replay.fen];
    for (const move of snapshot.moves) {
      replay = this.engine.apply(replay, move);
      history.push(replay.fen);
    }
    if (replay.fen !== snapshot.position.fen) {
      throw new Error('session undo position diverged from canonical rule replay');
    }
    this.resultValue = this.engine.result(replay, history);
  }
}

export function createCoreGameAdapter(options: CoreGameAdapterOptions = {}): CoreGameAdapter {
  return new SessionCoreGameAdapter(options);
}