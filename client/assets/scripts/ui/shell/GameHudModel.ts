/**
 * Pure, session-backed F3 game HUD model.
 *
 * The canonical RuleEngine/GameSession remain the authority for moves, legal
 * results, position history and undo. This module adds only the presentation
 * state that the frozen v1 contracts do not expose directly: notation records,
 * elapsed time, draw-offer negotiation and UI commands.
 */
import { clonePosition } from '../../core/rule-engine';
import { FakeGameSession } from '../../core/session';
import type {
  EndReason,
  GameResult,
  GameSession,
  Move,
  Position,
  RuleEngine,
  Side,
} from '../../core/types';

export type StartGameConfig = Parameters<GameSession['start']>[0];
export type GameHudPhase = 'active' | 'draw-offer' | 'finished';
export type GameEndSource = 'rules' | 'resign' | 'agreement' | null;
export type GameHudCommand =
  | 'undo-three'
  | 'resign'
  | 'offer-draw'
  | 'accept-draw'
  | 'decline-draw'
  | 'restart';

export interface HudMoveRecord {
  /** One-based ply number. */
  readonly index: number;
  readonly side: Side;
  readonly move: Move;
  readonly notation: string;
  /** Canonical FEN after this move. */
  readonly fen: string;
}

export interface GameResultPresentation {
  readonly headline: string;
  readonly detail: string;
}

export interface GameHudState {
  readonly phase: GameHudPhase;
  readonly position: Position;
  readonly sideToMove: Side;
  readonly moveCount: number;
  readonly elapsedMs: number;
  readonly moves: readonly HudMoveRecord[];
  readonly notationText: string;
  readonly turnLabel: string;
  readonly statusText: string;
  readonly result: GameResult;
  readonly resultPresentation: GameResultPresentation | null;
  readonly endSource: GameEndSource;
  readonly canUndo: boolean;
  readonly canResign: boolean;
  readonly canOfferDraw: boolean;
  readonly drawOfferPending: boolean;
}

export interface GameHudModelOptions {
  /** Inject the concrete session used by the shell/tests. */
  readonly session?: GameSession;
  /** Clock injection for deterministic timers. */
  readonly now?: () => number;
}

const DEFAULT_START: StartGameConfig = { mode: 'pve' };
const DEFAULT_UNDO_STEPS = 3;

export function sideLabel(side: Side): string {
  return side === 0 ? '红方' : '黑方';
}

export function formatElapsedMs(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pair = (value: number): string => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pair(minutes)}:${pair(seconds)}` : `${pair(minutes)}:${pair(seconds)}`;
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

function reasonDetail(reason: EndReason | undefined, winner: Side | undefined): string {
  const loser: Side | undefined = winner === undefined ? undefined : winner === 0 ? 1 : 0;
  switch (reason) {
    case 'checkmate':
      return loser === undefined ? '将死' : `${sideLabel(loser)}被将死`;
    case 'stalemate':
      return loser === undefined ? '无棋可走' : `${sideLabel(loser)}无棋可走`;
    case 'perpetual':
      return '长将判和';
    case 'sixty':
      return '六十回合无吃子';
    case 'repetition':
      return '重复局面判和';
    case 'resign':
      return loser === undefined ? '认输' : `${sideLabel(loser)}认输`;
    case 'timeout':
      return loser === undefined ? '超时' : `${sideLabel(loser)}超时`;
    case undefined:
      return '对局结束';
  }
}

/** Convert one canonical GameResult into deterministic settlement copy. */
export function presentGameResult(
  result: GameResult,
  endSource: GameEndSource = null,
): GameResultPresentation | null {
  if (result.type === 'none') {
    return null;
  }
  if (result.type === 'draw') {
    return {
      headline: '和棋',
      detail: endSource === 'agreement' ? '双方同意和棋' : reasonDetail(result.reason, undefined),
    };
  }
  if (result.winner === undefined) {
    return { headline: '对局结束', detail: reasonDetail(result.reason, undefined) };
  }
  return {
    headline: `${sideLabel(result.winner)}胜`,
    detail: reasonDetail(result.reason, result.winner),
  };
}

/** Latest fullmove rows, one row per Red/Black pair. */
export function formatNotationText(records: readonly HudMoveRecord[], maxRows = 4): string {
  if (records.length === 0) {
    return '尚无着法';
  }
  const rows = new Map<number, { red?: string; black?: string }>();
  for (const record of records) {
    const fullmove = Math.floor((record.index - 1) / 2) + 1;
    const row = rows.get(fullmove) ?? {};
    if (record.side === 0) {
      row.red = record.notation;
    } else {
      row.black = record.notation;
    }
    rows.set(fullmove, row);
  }
  const all = [...rows.entries()].sort((left, right) => left[0] - right[0]);
  const visible = all.slice(Math.max(0, all.length - Math.max(1, Math.floor(maxRows))));
  const lines = visible.map(([fullmove, row]) => {
    const red = row.red ?? '…';
    const black = row.black ?? '';
    return `${fullmove}. ${red}${black.length > 0 ? `   ${black}` : ''}`;
  });
  if (visible.length < all.length) {
    lines.unshift('…');
  }
  return lines.join('\n');
}

function cloneRecords(records: readonly HudMoveRecord[]): HudMoveRecord[] {
  return records.map((record) => ({
    index: record.index,
    side: record.side,
    move: cloneMove(record.move),
    notation: record.notation,
    fen: record.fen,
  }));
}

/**
 * Session-backed HUD controller used by both the runtime shell and Vitest.
 *
 * F2 can call playMove(move) after BoardInteraction resolves a legal move;
 * every other player action is also available as an explicit command.
 */
export class GameHudModel {
  readonly engine: RuleEngine;
  readonly session: GameSession;
  private readonly now: () => number;
  private readonly listeners = new Set<(state: GameHudState) => void>();
  private records: HudMoveRecord[] = [];
  private position: Position;
  private initialFen: string;
  private result: GameResult = { type: 'none' };
  private phase: GameHudPhase = 'active';
  private endSource: GameEndSource = null;
  private elapsedMs = 0;
  private runningSince: number | null = null;
  private lastPublishedSecond = 0;
  private startConfig: StartGameConfig = DEFAULT_START;

  constructor(engine: RuleEngine, options: GameHudModelOptions = {}) {
    this.engine = engine;
    this.now = options.now ?? (() => Date.now());
    this.session = options.session ?? new FakeGameSession(engine, { now: this.now });
    this.position = engine.initial();
    this.initialFen = this.position.fen;
    this.start(DEFAULT_START);
  }

  /** Reset through the canonical session and publish a fresh HUD state. */
  start(config: StartGameConfig = DEFAULT_START): void {
    this.startConfig = { ...config };
    this.session.start(this.startConfig);
    const snapshot = this.session.snapshot();
    this.position = clonePosition(snapshot.position);
    this.initialFen = this.position.fen;
    this.records = [];
    this.result = { type: 'none' };
    this.phase = 'active';
    this.endSource = null;
    this.elapsedMs = 0;
    this.runningSince = this.now();
    this.lastPublishedSecond = 0;
    this.publish(true);
  }

  restart(): void {
    this.start(this.startConfig);
  }

  get state(): GameHudState {
    const resultPresentation = presentGameResult(this.result, this.endSource);
    return {
      phase: this.phase,
      position: clonePosition(this.position),
      sideToMove: this.position.side,
      moveCount: this.records.length,
      elapsedMs: this.elapsedMs,
      moves: cloneRecords(this.records),
      notationText: formatNotationText(this.records),
      turnLabel:
        this.phase === 'finished'
          ? '对局结束'
          : this.phase === 'draw-offer'
            ? '求和确认'
            : `${sideLabel(this.position.side)}行棋`,
      statusText:
        this.phase === 'finished' && resultPresentation !== null
          ? `${resultPresentation.headline} · ${resultPresentation.detail}`
          : this.phase === 'draw-offer'
            ? '求和请求等待回应'
            : `${sideLabel(this.position.side)}行棋`,
      result: cloneResult(this.result),
      resultPresentation,
      endSource: this.endSource,
      canUndo: this.phase !== 'draw-offer' && this.records.length >= DEFAULT_UNDO_STEPS,
      canResign: this.phase === 'active',
      canOfferDraw: this.phase === 'active',
      drawOfferPending: this.phase === 'draw-offer',
    };
  }

  subscribe(listener: (state: GameHudState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Advance the display clock and notify at most once per displayed second. */
  tick(): void {
    const previousSecond = Math.floor(this.elapsedMs / 1000);
    this.markElapsed();
    if (this.runningSince !== null && Math.floor(this.elapsedMs / 1000) !== previousSecond) {
      this.publish(true);
    }
  }

  /**
   * Play one canonical core Move. The session validates legality, result and
   * history; the HUD record captures the core notation before the move.
   */
  playMove(move: Move): { ok: boolean; result: GameResult; fen: string } {
    if (this.phase !== 'active') {
      return { ok: false, result: cloneResult(this.result), fen: this.position.fen };
    }
    this.markElapsed();
    const before = clonePosition(this.position);
    const outcome = this.session.play(move);
    if (!outcome.ok) {
      return { ok: false, result: cloneResult(outcome.result), fen: outcome.fen };
    }
    const snapshot = this.session.snapshot();
    const canonicalMove = snapshot.moves[snapshot.moves.length - 1];
    if (canonicalMove === undefined) {
      throw new Error('canonical session accepted a move without recording it');
    }
    const after = clonePosition(snapshot.position);
    this.position = after;
    this.records = [
      ...this.records,
      {
        index: this.records.length + 1,
        side: before.side,
        move: cloneMove(canonicalMove),
        notation: this.engine.toChinese(canonicalMove, before),
        fen: after.fen,
      },
    ];
    this.result = cloneResult(outcome.result);
    this.endSource = this.result.type === 'none' ? null : 'rules';
    if (this.result.type !== 'none') {
      this.finishClock();
      this.phase = 'finished';
    }
    this.publish(true);
    return {
      ok: true,
      result: cloneResult(this.result),
      fen: this.position.fen,
    };
  }

  /** Rewind exactly three plies, or leave the canonical session untouched. */
  undoThree(): boolean {
    if (this.phase === 'draw-offer' || this.records.length < DEFAULT_UNDO_STEPS) {
      return false;
    }
    this.markElapsed();
    if (!this.session.undo(DEFAULT_UNDO_STEPS)) {
      return false;
    }
    const snapshot = this.session.snapshot();
    this.position = clonePosition(snapshot.position);
    this.records = this.records.slice(0, Math.max(0, this.records.length - DEFAULT_UNDO_STEPS));
    const fenHistory = [this.initialFen, ...this.records.map((record) => record.fen)];
    this.result = cloneResult(this.engine.result(this.position, fenHistory));
    this.endSource = this.result.type === 'none' ? null : 'rules';
    if (this.result.type === 'none') {
      this.phase = 'active';
      if (this.runningSince === null) {
        this.runningSince = this.now();
      }
    } else {
      this.finishClock();
      this.phase = 'finished';
    }
    this.publish(true);
    return true;
  }

  /** Resign for the side to move through the canonical session. */
  resign(): GameResult {
    if (this.phase !== 'active') {
      return cloneResult(this.result);
    }
    this.markElapsed();
    this.result = cloneResult(this.session.resign());
    this.endSource = 'resign';
    this.phase = 'finished';
    this.finishClock();
    this.publish(true);
    return cloneResult(this.result);
  }

  /** Enter an explicit, testable draw-offer negotiation state. */
  offerDraw(): boolean {
    if (this.phase !== 'active') {
      return false;
    }
    this.phase = 'draw-offer';
    this.publish(true);
    return true;
  }

  /**
   * Resolve the pending draw offer. Acceptance uses the canonical GameResult
   * shape with no reason because v1 EndReason has no agreement variant.
   */
  respondToDrawOffer(accept: boolean): boolean {
    if (this.phase !== 'draw-offer') {
      return false;
    }
    if (accept) {
      this.markElapsed();
      this.result = { type: 'draw' };
      this.endSource = 'agreement';
      this.phase = 'finished';
      this.finishClock();
    } else {
      this.phase = 'active';
    }
    this.publish(true);
    return true;
  }

  /** Shared entry point for HUD buttons; keeps control behavior testable. */
  execute(command: GameHudCommand): boolean {
    switch (command) {
      case 'undo-three':
        return this.undoThree();
      case 'resign':
        if (this.phase !== 'active') {
          return false;
        }
        this.resign();
        return true;
      case 'offer-draw':
        return this.offerDraw();
      case 'accept-draw':
        return this.respondToDrawOffer(true);
      case 'decline-draw':
        return this.respondToDrawOffer(false);
      case 'restart':
        this.restart();
        return true;
    }
  }

  private markElapsed(): void {
    if (this.runningSince === null) {
      return;
    }
    const stamp = this.now();
    if (stamp > this.runningSince) {
      this.elapsedMs += stamp - this.runningSince;
    }
    this.runningSince = stamp;
  }

  private finishClock(): void {
    this.markElapsed();
    this.runningSince = null;
  }

  private publish(force = false): void {
    const displayedSecond = Math.floor(this.elapsedMs / 1000);
    if (!force && displayedSecond === this.lastPublishedSecond) {
      return;
    }
    this.lastPublishedSecond = displayedSecond;
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
