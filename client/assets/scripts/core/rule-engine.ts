/**
 * Placeholder xq-core rule engine (P2).
 *
 * The frozen interface lives in ./types.ts. This file only provides an empty,
 * deterministic implementation so the 40-step fake-data smoke path can run.
 * Real xiangqi rules land in B1-B4/B6-B7 without changing these signatures.
 *
 * Fake semantics:
 * - every piece slides like a rook (any distance, blocked by pieces);
 * - isInCheck() is always false and result() is always "none";
 * - toChinese() emits a debug token, not real Chinese notation.
 */
import type { GameResult, Move, Piece, PieceKind, Position, RuleEngine, Side } from './types.ts';

const FILES = 9;
const RANKS = 10;

/** Standard starting FEN (red to move). */
export const INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

const LETTER_TO_KIND: Record<string, PieceKind> = {
  k: 'K',
  a: 'A',
  b: 'B',
  n: 'N',
  r: 'R',
  c: 'C',
  p: 'P',
};

const KIND_TO_LETTER: Record<PieceKind, string> = {
  K: 'K',
  A: 'A',
  B: 'B',
  N: 'N',
  R: 'R',
  C: 'C',
  P: 'P',
};

const ROOK_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];

export function fileOf(sq: number): number {
  return sq % FILES;
}

export function rankOf(sq: number): number {
  return Math.floor(sq / FILES);
}

export function squareAt(file: number, rank: number): number {
  return rank * FILES + file;
}

export function onBoard(file: number, rank: number): boolean {
  return file >= 0 && file < FILES && rank >= 0 && rank < RANKS;
}

export function clonePosition(p: Position): Position {
  return {
    pieces: p.pieces.map((piece) => ({ ...piece })),
    side: p.side,
    ply: p.ply,
    halfmoveClock: p.halfmoveClock,
    fen: p.fen,
  };
}

function piecesFromRows(rows: string[], topRank: number): Piece[] {
  const pieces: Piece[] = [];
  let id = 0;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const rank = topRank - rowIndex;
    const row = rows[rowIndex];
    let file = 0;
    for (const ch of row) {
      if (ch === ' ') {
        file += 1;
        continue;
      }
      if (ch >= '1' && ch <= '9') {
        file += Number(ch);
        continue;
      }
      const kind = LETTER_TO_KIND[ch.toLowerCase()];
      if (!kind) {
        throw new Error(`invalid FEN piece '${ch}' on rank row '${row}'`);
      }
      const side: Side = ch === ch.toUpperCase() ? 0 : 1;
      pieces.push({ id: id + 1, kind, side, sq: squareAt(file, rank) });
      id += 1;
      file += 1;
    }
    if (file !== FILES) {
      throw new Error(`invalid FEN rank width ${file}: '${row}'`);
    }
  }
  return pieces;
}

/** Parse a xiangqi FEN into a Position. Throws on malformed input. */
export function parseFen(fen: string): Position {
  const fields = fen.trim().split(/\s+/);
  if (fields.length < 2) {
    throw new Error(`invalid FEN '${fen}': expected at least board and side`);
  }
  const rows = fields[0].split('/');
  if (rows.length !== RANKS) {
    throw new Error(`invalid FEN '${fen}': expected ${RANKS} ranks, got ${rows.length}`);
  }
  const pieces = piecesFromRows(rows, RANKS - 1);
  const turn = fields[1].toLowerCase();
  let side: Side;
  if (turn === 'w' || turn === 'r' || turn === '0') {
    side = 0;
  } else if (turn === 'b' || turn === '1') {
    side = 1;
  } else {
    throw new Error(`invalid FEN '${fen}': unknown side '${fields[1]}'`);
  }
  const halfmoveClock = fields.length > 4 ? Number(fields[4]) : 0;
  const fullmove = fields.length > 5 ? Number(fields[5]) : 1;
  if (!Number.isFinite(halfmoveClock) || halfmoveClock < 0) {
    throw new Error(`invalid FEN '${fen}': bad halfmove clock`);
  }
  if (!Number.isFinite(fullmove) || fullmove < 1) {
    throw new Error(`invalid FEN '${fen}': bad fullmove number`);
  }
  const ply = (Math.floor(fullmove) - 1) * 2 + (side === 1 ? 1 : 0);
  const position: Position = {
    pieces,
    side,
    ply,
    halfmoveClock: Math.floor(halfmoveClock),
    fen: '',
  };
  position.fen = serializeFen(position);
  return position;
}

/** Serialize a Position to standard xiangqi FEN. */
export function serializeFen(p: Position): string {
  const grid: Array<Array<string | null>> = [];
  for (let rank = 0; rank < RANKS; rank += 1) {
    grid.push(new Array<string | null>(FILES).fill(null));
  }
  for (const piece of p.pieces) {
    const file = fileOf(piece.sq);
    const rank = rankOf(piece.sq);
    if (!onBoard(file, rank)) {
      throw new Error(`piece ${piece.id} sits off-board at square ${piece.sq}`);
    }
    const letter = KIND_TO_LETTER[piece.kind];
    grid[rank][file] = piece.side === 0 ? letter : letter.toLowerCase();
  }
  const rows: string[] = [];
  for (let rank = RANKS - 1; rank >= 0; rank -= 1) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < FILES; file += 1) {
      const cell = grid[rank][file];
      if (cell === null) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        row += String(empty);
        empty = 0;
      }
      row += cell;
    }
    if (empty > 0) {
      row += String(empty);
    }
    rows.push(row);
  }
  const turn = p.side === 0 ? 'w' : 'b';
  const fullmove = Math.floor(p.ply / 2) + 1;
  return `${rows.join('/')} ${turn} - - ${p.halfmoveClock} ${fullmove}`;
}

function squareLabel(sq: number): string {
  return `${fileOf(sq) + 1}${rankOf(sq)}`;
}

/**
 * Empty RuleEngine implementation: fake moves, no check/result logic.
 */
export class FakeRuleEngine implements RuleEngine {
  initial(): Position {
    return parseFen(INITIAL_FEN);
  }

  legalMoves(p: Position, from?: number): Move[] {
    const bySquare = new Map<number, Piece>();
    for (const piece of p.pieces) {
      bySquare.set(piece.sq, piece);
    }
    const moves: Move[] = [];
    for (const piece of p.pieces) {
      if (piece.side !== p.side) {
        continue;
      }
      if (from !== undefined && piece.sq !== from) {
        continue;
      }
      for (const [df, dr] of ROOK_DIRECTIONS) {
        let file = fileOf(piece.sq) + df;
        let rank = rankOf(piece.sq) + dr;
        while (onBoard(file, rank)) {
          const target = squareAt(file, rank);
          const occupant = bySquare.get(target);
          if (!occupant) {
            moves.push({ from: piece.sq, to: target });
          } else {
            if (occupant.side !== piece.side) {
              moves.push({ from: piece.sq, to: target, capture: occupant.id });
            }
            break;
          }
          file += df;
          rank += dr;
        }
      }
    }
    return moves;
  }

  apply(p: Position, m: Move): Position {
    if (!Number.isInteger(m.from) || !Number.isInteger(m.to)) {
      throw new Error('invalid move: from/to must be integers');
    }
    if (!onBoard(fileOf(m.from), rankOf(m.from)) || !onBoard(fileOf(m.to), rankOf(m.to))) {
      throw new Error(`invalid move: square out of range ${m.from}->${m.to}`);
    }
    const mover = p.pieces.find((piece) => piece.sq === m.from);
    if (!mover) {
      throw new Error(`invalid move: no piece at square ${m.from}`);
    }
    if (mover.side !== p.side) {
      throw new Error(`invalid move: side ${p.side} cannot move side ${mover.side}`);
    }
    const occupant = p.pieces.find((piece) => piece.sq === m.to);
    if (occupant && occupant.side === mover.side) {
      throw new Error(`invalid move: destination ${m.to} holds own piece`);
    }
    const pieces = p.pieces
      .filter((piece) => piece.sq !== m.to && piece.sq !== m.from)
      .map((piece) => ({ ...piece }));
    pieces.push({ id: mover.id, kind: mover.kind, side: mover.side, sq: m.to });
    pieces.sort((a, b) => a.id - b.id);
    const next: Position = {
      pieces,
      side: (mover.side === 0 ? 1 : 0) as Side,
      ply: p.ply + 1,
      halfmoveClock: occupant ? 0 : p.halfmoveClock + 1,
      fen: '',
    };
    next.fen = serializeFen(next);
    return next;
  }

  isInCheck(_p: Position, _side: Side): boolean {
    // Placeholder: real check detection is B3.
    return false;
  }

  result(_p: Position, _history: string[]): GameResult {
    // Placeholder: checkmate/stalemate/repetition are B4/B6.
    return { type: 'none' };
  }

  toChinese(m: Move, _before: Position): string {
    // Placeholder for B7 real notation ("炮二平五"). Debug token only.
    return `${squareLabel(m.from)}-${squareLabel(m.to)}`;
  }

  toFen(p: Position): string {
    return serializeFen(p);
  }

  fromFen(fen: string): Position {
    return parseFen(fen);
  }
}