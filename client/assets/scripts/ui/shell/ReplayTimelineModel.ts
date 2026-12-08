/**
 * Pure F5 replay timeline controller.
 *
 * The persisted recording and frame access stay on the frozen v1 SaveGame and
 * Replay contracts. This model adds only UI cursor state, notation rows and
 * deterministic navigation; it never stores a second board representation.
 */
import type { CoreGameAdapter } from './CoreGameAdapter';
import type { HudMoveRecord } from './GameHudModel';
import type {
  Move,
  Position,
  Replay,
  SaveGame,
  Side,
} from '../../core/types';

export type ReplayCommand = 'first' | 'previous' | 'next' | 'last';

export interface ReplayTimelineState {
  /** Number of plies currently applied; 0 is the recorded initial frame. */
  readonly step: number;
  readonly total: number;
  readonly position: Position;
  readonly sideToMove: Side;
  readonly currentMove: HudMoveRecord | null;
  readonly moves: readonly HudMoveRecord[];
  /** Latest notation rows up to and including the selected replay step. */
  readonly notationText: string;
  readonly statusText: string;
  readonly turnLabel: string;
  readonly canStepBack: boolean;
  readonly canStepForward: boolean;
}

function cloneMove(move: Move): Move {
  const copy: Move = { from: move.from, to: move.to };
  if (move.capture !== undefined) {
    copy.capture = move.capture;
  }
  return copy;
}

function clonePosition(position: Position): Position {
  return {
    pieces: position.pieces.map((piece) => ({ ...piece })),
    side: position.side,
    ply: position.ply,
    halfmoveClock: position.halfmoveClock,
    fen: position.fen,
  };
}

function cloneRecord(record: SaveGame): SaveGame {
  const copy: SaveGame = {
    version: 1,
    id: record.id,
    mode: record.mode,
    position: clonePosition(record.position),
    moves: record.moves.map(cloneMove),
    elapsedMs: record.elapsedMs,
    createdAt: record.createdAt,
  };
  if (record.level !== undefined) {
    copy.level = record.level;
  }
  return copy;
}

function cloneHudRecord(record: HudMoveRecord): HudMoveRecord {
  return {
    index: record.index,
    side: record.side,
    move: cloneMove(record.move),
    notation: record.notation,
    fen: record.fen,
  };
}

function formatReplayNotation(records: readonly HudMoveRecord[], maxRows = 4): string {
  if (records.length === 0) {
    return '回放开始';
  }

  const rows = new Map<number, { red?: string; black?: string }>();
  for (const record of records) {
    const rowNumber = Math.floor((record.index - 1) / 2) + 1;
    const row = rows.get(rowNumber) ?? {};
    if (record.side === 0) {
      row.red = record.notation;
    } else {
      row.black = record.notation;
    }
    rows.set(rowNumber, row);
  }

  const lines: string[] = [];
  const rowNumbers = [...rows.keys()];
  for (const rowNumber of rowNumbers.slice(-maxRows)) {
    const row = rows.get(rowNumber);
    if (row === undefined) {
      continue;
    }
    lines.push(`${rowNumber}. ${row.red ?? '……'}${row.black === undefined ? '' : `  ${row.black}`}`);
  }
  return lines.join('\n');
}

export class ReplayTimelineModel {
  readonly record: SaveGame;
  readonly replay: Replay;
  private readonly adapter: CoreGameAdapter;
  private readonly listeners = new Set<(state: ReplayTimelineState) => void>();
  private readonly records: readonly HudMoveRecord[];
  private indexValue = 0;
  private positionValue: Position;

  constructor(record: SaveGame, adapter: CoreGameAdapter) {
    this.record = cloneRecord(record);
    this.adapter = adapter;
    this.replay = adapter.createReplay(this.record);

    const recordedMoves = this.record.moves.length;
    const replayMoves = this.replay.total();
    if (replayMoves !== recordedMoves) {
      throw new Error(
        `replay contract mismatch: SaveGame.moves=${recordedMoves}, Replay.total()=${replayMoves}`,
      );
    }

    const before = this.replay.step(0);
    const initialPosition = clonePosition(before);
    const records: HudMoveRecord[] = [];
    let previous = before;
    for (let index = 1; index <= replayMoves; index += 1) {
      const move = this.record.moves[index - 1];
      if (move === undefined) {
        throw new Error(`replay contract mismatch: missing Move at index ${index - 1}`);
      }
      const after = this.replay.step(index);
      records.push({
        index,
        side: previous.side,
        move: cloneMove(move),
        notation: this.adapter.toChinese(move, previous),
        fen: after.fen,
      });
      previous = after;
    }

    const finalPosition = this.replay.step(replayMoves);
    if (finalPosition.fen !== this.record.position.fen) {
      throw new Error(
        `replay contract mismatch: final Replay FEN ${finalPosition.fen} != SaveGame.position.fen ${this.record.position.fen}`,
      );
    }
    this.replay.step(0);
    this.records = records;
    this.positionValue = initialPosition;
  }

  get step(): number {
    return this.indexValue;
  }

  get total(): number {
    return this.records.length;
  }

  get state(): ReplayTimelineState {
    const position = clonePosition(this.positionValue);
    const currentRecord = this.indexValue === 0 ? null : this.records[this.indexValue - 1] ?? null;
    const currentMove = currentRecord === null ? null : cloneHudRecord(currentRecord);
    const currentNotation = currentRecord?.notation ?? null;
    const turnLabel = position.side === 0 ? '红方行棋' : '黑方行棋';
    const statusText =
      this.indexValue === 0
        ? `回放开始 · 第 0 / ${this.total} 步 · ${turnLabel}`
        : this.indexValue === this.total
          ? `第 ${this.indexValue} / ${this.total} 步 · 回放结束`
          : `第 ${this.indexValue} / ${this.total} 步 · ${currentNotation ?? ''} · ${turnLabel}`;

    return {
      step: this.indexValue,
      total: this.total,
      position,
      sideToMove: position.side,
      currentMove,
      moves: this.records.map(cloneHudRecord),
      notationText: formatReplayNotation(this.records.slice(0, this.indexValue)),
      statusText,
      turnLabel: this.indexValue === this.total && this.total > 0 ? '回放结束' : turnLabel,
      canStepBack: this.indexValue > 0,
      canStepForward: this.indexValue < this.total,
    };
  }

  subscribe(listener: (state: ReplayTimelineState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  execute(command: ReplayCommand): boolean {
    switch (command) {
      case 'first':
        return this.first();
      case 'previous':
        return this.previous();
      case 'next':
        return this.next();
      case 'last':
        return this.last();
    }
  }

  first(): boolean {
    return this.moveTo(0);
  }

  previous(): boolean {
    if (this.indexValue === 0) {
      return false;
    }
    const position = this.replay.prev();
    if (position === null) {
      return false;
    }
    this.indexValue -= 1;
    this.positionValue = position;
    this.publish();
    return true;
  }

  next(): boolean {
    if (this.indexValue === this.total) {
      return false;
    }
    const position = this.replay.next();
    if (position === null) {
      return false;
    }
    this.indexValue += 1;
    this.positionValue = position;
    this.publish();
    return true;
  }

  last(): boolean {
    return this.moveTo(this.total);
  }

  /** Jump to a step, clamping to the replay bounds. */
  moveTo(step: number): boolean {
    if (!Number.isFinite(step)) {
      return false;
    }
    const requested = Math.floor(step);
    const clamped = Math.max(0, Math.min(this.total, requested));
    if (clamped === this.indexValue) {
      return false;
    }
    this.positionValue = this.replay.step(clamped);
    this.indexValue = clamped;
    this.publish();
    return true;
  }

  private publish(): void {
    const state = this.state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}