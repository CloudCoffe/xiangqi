/**
 * xq-core rule engine.
 *
 * The frozen interface lives in ./types.ts. Board/FEN and seven-piece
 * pseudo-legal move generation are implemented without changing signatures.
 *
 * Current semantics:
 * - all seven piece movement rules and river/palace restrictions are active;
 * - check detection and self-check filtering are active; result() is still "none";
 * - toChinese() emits a debug token, not real Chinese notation.
 */
import type { GameResult, Move, Piece, PieceKind, Position, RuleEngine, Side } from './types';

const FILES = 9;
const RANKS = 10;

/** Standard starting FEN (red to move). */
export const INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

const PIECE_KINDS: ReadonlyArray<PieceKind> = ['K', 'A', 'B', 'N', 'R', 'C', 'P'];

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

export function isSide(value: unknown): value is Side {
  return value === 0 || value === 1;
}

export function isPieceKind(value: unknown): value is PieceKind {
  return typeof value === 'string' && (PIECE_KINDS as ReadonlyArray<string>).includes(value);
}

function isSquare(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < FILES * RANKS;
}

const PIECE_LIMITS: Readonly<Record<PieceKind, number>> = {
  K: 1,
  A: 2,
  B: 2,
  N: 2,
  R: 2,
  C: 2,
  P: 5,
};

function inPalace(side: Side, sq: number): boolean {
  const file = fileOf(sq);
  const rank = rankOf(sq);
  return file >= 3 && file <= 5 && (side === 0 ? rank >= 7 : rank <= 2);
}

function validatePieceSet(pieces: readonly Piece[]): void {
  if (!Array.isArray(pieces)) {
    throw new Error('invalid position: pieces must be an array');
  }
  const usedIds = new Set<number>();
  const usedSquares = new Set<number>();
  const counts: Array<Record<PieceKind, number>> = [
    { K: 0, A: 0, B: 0, N: 0, R: 0, C: 0, P: 0 },
    { K: 0, A: 0, B: 0, N: 0, R: 0, C: 0, P: 0 },
  ];

  for (const piece of pieces) {
    if (!Number.isSafeInteger(piece.id) || piece.id <= 0) {
      throw new Error(`invalid position: piece id must be a positive integer, got ${String(piece.id)}`);
    }
    if (usedIds.has(piece.id)) {
      throw new Error(`invalid position: duplicate piece id ${piece.id}`);
    }
    usedIds.add(piece.id);
    if (!isPieceKind(piece.kind)) {
      throw new Error(`invalid position: piece ${piece.id} has unknown kind ${String(piece.kind)}`);
    }
    if (!isSide(piece.side)) {
      throw new Error(`invalid position: piece ${piece.id} has invalid side ${String(piece.side)}`);
    }
    const pieceSide: Side = piece.side;
    const pieceKind: PieceKind = piece.kind;
    if (!isSquare(piece.sq)) {
      throw new Error(`invalid position: piece ${piece.id} sits off-board at square ${String(piece.sq)}`);
    }
    if (usedSquares.has(piece.sq)) {
      throw new Error(`invalid position: duplicate piece on square ${piece.sq}`);
    }
    usedSquares.add(piece.sq);
    counts[pieceSide][pieceKind] += 1;

    if ((pieceKind === 'K' || pieceKind === 'A') && !inPalace(pieceSide, piece.sq)) {
      throw new Error(`invalid position: ${pieceSide === 0 ? 'red' : 'black'} ${pieceKind} outside palace`);
    }
    if (pieceKind === 'B' && (pieceSide === 0 ? rankOf(piece.sq) < 5 : rankOf(piece.sq) > 4)) {
      throw new Error(`invalid position: ${pieceSide === 0 ? 'red' : 'black'} elephant crossed river`);
    }
    if (pieceKind === 'P' && (pieceSide === 0 ? rankOf(piece.sq) > 6 : rankOf(piece.sq) < 3)) {
      throw new Error(`invalid position: ${pieceSide === 0 ? 'red' : 'black'} pawn behind its start rank`);
    }
  }

  for (const side of [0, 1] as const) {
    if (counts[side].K !== 1) {
      throw new Error(`invalid position: side ${side} must have exactly one king`);
    }
    for (const kind of PIECE_KINDS) {
      if (counts[side][kind] > PIECE_LIMITS[kind]) {
        throw new Error(`invalid position: side ${side} has too many ${kind} pieces`);
      }
    }
  }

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

function parseIntegerField(text: string, label: string, minimum: number): number {
  if (!/^\d+$/.test(text)) {
    throw new Error(`invalid FEN: ${label} must be a decimal integer, got '${text}'`);
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`invalid FEN: ${label} must be an integer >= ${minimum}, got '${text}'`);
  }
  return value;
}

function piecesFromRows(rows: string[]): Piece[] {
  const pieces: Piece[] = [];
  let id = 0;
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const rank = rowIndex;
    const row = rows[rowIndex];
    let file = 0;
    let previousWasDigit = false;
    for (let index = 0; index < row.length; index += 1) {
      const ch = row[index];
      if (ch >= '1' && ch <= '9') {
        if (previousWasDigit) {
          throw new Error(`invalid FEN rank '${row}': consecutive empty-run digits`);
        }
        previousWasDigit = true;
        file += ch.charCodeAt(0) - 48;
      } else {
        previousWasDigit = false;
        const kind = LETTER_TO_KIND[ch.toLowerCase()];
        if (!kind) {
          throw new Error(`invalid FEN piece '${ch}' on rank row '${row}'`);
        }
        if (file >= FILES) {
          throw new Error(`invalid FEN rank overflow '${row}'`);
        }
        const side: Side = ch === ch.toUpperCase() ? 0 : 1;
        id += 1;
        pieces.push({ id, kind, side, sq: squareAt(file, rank) });
        file += 1;
      }
      if (file > FILES) {
        throw new Error(`invalid FEN rank width > ${FILES}: '${row}'`);
      }
    }
    if (file !== FILES) {
      throw new Error(`invalid FEN rank width ${file}: '${row}'`);
    }
  }
  return pieces;
}

/** Parse a xiangqi FEN into a Position. Throws on malformed input. */
export function parseFen(fen: string): Position {
  if (typeof fen !== 'string') {
    throw new Error('invalid FEN: expected a string');
  }
  const fields = fen.trim().split(/\s+/);
  if (fields.length !== 6 || fields[0].length === 0) {
    throw new Error(`invalid FEN '${fen}': expected exactly 6 fields`);
  }
  const rows = fields[0].split('/');
  if (rows.length !== RANKS) {
    throw new Error(`invalid FEN '${fen}': expected ${RANKS} ranks, got ${rows.length}`);
  }
  const pieces = piecesFromRows(rows);
  validatePieceSet(pieces);
  const turn = fields[1].toLowerCase();
  let side: Side;
  if (turn === 'w' || turn === 'r' || turn === '0') {
    side = 0;
  } else if (turn === 'b' || turn === '1') {
    side = 1;
  } else {
    throw new Error(`invalid FEN '${fen}': unknown side '${fields[1]}'`);
  }
  if (fields[2] !== '-') {
    throw new Error(`invalid FEN '${fen}': unsupported castling field '${fields[2]}'`);
  }
  if (fields[3] !== '-') {
    throw new Error(`invalid FEN '${fen}': unsupported en-passant field '${fields[3]}'`);
  }
  const halfmoveClock = parseIntegerField(fields[4], 'halfmove clock', 0);
  const fullmove = parseIntegerField(fields[5], 'fullmove number', 1);
  const ply = (fullmove - 1) * 2 + (side === 1 ? 1 : 0);
  const position: Position = {
    pieces,
    side,
    ply,
    halfmoveClock,
    fen: '',
  };
  position.fen = serializeFen(position);
  return position;
}

/** Serialize a Position to standard xiangqi FEN. */
export function serializeFen(p: Position): string {
  if (typeof p !== 'object' || p === null) {
    throw new Error('invalid position: expected an object');
  }
  if (!isSide(p.side)) {
    throw new Error(`invalid position: side must be 0 or 1, got ${String(p.side)}`);
  }
  if (!Number.isSafeInteger(p.ply) || p.ply < 0) {
    throw new Error(`invalid position: ply must be a non-negative integer, got ${String(p.ply)}`);
  }
  if (!Number.isSafeInteger(p.halfmoveClock) || p.halfmoveClock < 0) {
    throw new Error(
      `invalid position: halfmoveClock must be a non-negative integer, got ${String(p.halfmoveClock)}`,
    );
  }
  validatePieceSet(p.pieces);
  const grid: Array<Array<string | null>> = [];
  for (let rank = 0; rank < RANKS; rank += 1) {
    grid.push(new Array<string | null>(FILES).fill(null));
  }
  const usedSquares = new Set<number>();
  const usedIds = new Set<number>();
  for (const piece of p.pieces) {
    if (!Number.isSafeInteger(piece.id) || piece.id <= 0) {
      throw new Error(`invalid position: piece id must be a positive integer, got ${String(piece.id)}`);
    }
    if (usedIds.has(piece.id)) {
      throw new Error(`invalid position: duplicate piece id ${piece.id}`);
    }
    usedIds.add(piece.id);
    if (!isPieceKind(piece.kind)) {
      throw new Error(`invalid position: piece ${piece.id} has unknown kind ${String(piece.kind)}`);
    }
    if (!isSide(piece.side)) {
      throw new Error(`invalid position: piece ${piece.id} has invalid side ${String(piece.side)}`);
    }
    if (!isSquare(piece.sq)) {
      throw new Error(`invalid position: piece ${piece.id} sits off-board at square ${String(piece.sq)}`);
    }
    if (usedSquares.has(piece.sq)) {
      throw new Error(`invalid position: duplicate piece on square ${piece.sq}`);
    }
    usedSquares.add(piece.sq);
    const letter = KIND_TO_LETTER[piece.kind];
    grid[rankOf(piece.sq)][fileOf(piece.sq)] = piece.side === 0 ? letter : letter.toLowerCase();
  }
  const rows: string[] = [];
  for (let rank = 0; rank < RANKS; rank += 1) {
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

const RED_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;
const BLACK_NUMERALS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const PIECE_NAMES: Readonly<Record<Side, Readonly<Record<PieceKind, string>>>> = {
  0: { K: '帅', A: '仕', B: '相', N: '马', R: '车', C: '炮', P: '兵' },
  1: { K: '将', A: '士', B: '象', N: '马', R: '车', C: '炮', P: '卒' },
};

function notationNumber(side: Side, value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 9) {
    throw new Error(`invalid Chinese notation number: ${String(value)}`);
  }
  return side === 0 ? RED_NUMERALS[value - 1] : BLACK_NUMERALS[value - 1];
}

function notationFile(side: Side, sq: number): number {
  return side === 0 ? FILES - fileOf(sq) : fileOf(sq) + 1;
}

function sameFilePositionLabel(piece: Piece, pieces: readonly Piece[]): string | null {
  const peers = pieces
    .filter(
      (candidate) =>
        candidate.side === piece.side &&
        candidate.kind === piece.kind &&
        fileOf(candidate.sq) === fileOf(piece.sq),
    )
    .sort((left, right) =>
      piece.side === 0 ? rankOf(left.sq) - rankOf(right.sq) : rankOf(right.sq) - rankOf(left.sq),
    );
  if (peers.length <= 1) {
    return null;
  }
  const index = peers.findIndex((candidate) => candidate.id === piece.id || candidate.sq === piece.sq);
  if (index < 0) {
    return null;
  }
  if (peers.length === 2) {
    return index === 0 ? '前' : '后';
  }
  if (peers.length === 3) {
    return index === 0 ? '前' : index === 1 ? '中' : '后';
  }
  if (index === 0) {
    return '前';
  }
  if (index === peers.length - 1) {
    return '后';
  }
  return notationNumber(piece.side, index + 1);
}

function pieceNotationPrefix(piece: Piece, before: Position): string {
  const name = PIECE_NAMES[piece.side][piece.kind];
  const positionLabel = sameFilePositionLabel(piece, before.pieces);
  if (positionLabel !== null) {
    return positionLabel + name;
  }
  return name + notationNumber(piece.side, notationFile(piece.side, piece.sq));
}

function chineseMove(m: Move, before: Position): string {
  const piece = before.pieces.find((candidate) => candidate.sq === m.from);
  if (!piece) {
    throw new Error(`cannot notate move: no piece on square ${String(m.from)}`);
  }
  const fromRank = rankOf(m.from);
  const toRank = rankOf(m.to);
  const rankDelta = toRank - fromRank;
  const prefix = pieceNotationPrefix(piece, before);
  if (rankDelta === 0) {
    return prefix + '平' + notationNumber(piece.side, notationFile(piece.side, m.to));
  }
  const forward = piece.side === 0 ? rankDelta < 0 : rankDelta > 0;
  const direction = forward ? '进' : '退';
  const diagonalPiece = piece.kind === 'A' || piece.kind === 'B' || piece.kind === 'N';
  const amount = diagonalPiece ? notationFile(piece.side, m.to) : Math.abs(rankDelta);
  return prefix + direction + notationNumber(piece.side, amount);
}

const HORSE_STEPS: ReadonlyArray<readonly [number, number, number, number]> = [
  [1, 2, 0, 1],
  [-1, 2, 0, 1],
  [1, -2, 0, -1],
  [-1, -2, 0, -1],
  [2, 1, 1, 0],
  [2, -1, 1, 0],
  [-2, 1, -1, 0],
  [-2, -1, -1, 0],
];

const ELEPHANT_STEPS: ReadonlyArray<readonly [number, number]> = [
  [2, 2],
  [2, -2],
  [-2, 2],
  [-2, -2],
];

const ADVISOR_STEPS: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

function addTarget(
  piece: Piece,
  file: number,
  rank: number,
  board: ReadonlyMap<number, Piece>,
  moves: Move[],
  includeKingCapture = false,
): void {
  if (!onBoard(file, rank)) {
    return;
  }
  const target = squareAt(file, rank);
  const occupant = board.get(target);
  if (!occupant) {
    moves.push({ from: piece.sq, to: target });
  } else if (
    occupant.side !== piece.side &&
    (includeKingCapture || occupant.kind !== 'K')
  ) {
    moves.push({ from: piece.sq, to: target, capture: occupant.id });
  }
}

function generatePieceMoves(
  piece: Piece,
  board: ReadonlyMap<number, Piece>,
  includeKingCapture: boolean,
): Move[] {
  const moves: Move[] = [];
  const file = fileOf(piece.sq);
  const rank = rankOf(piece.sq);

  if (piece.kind === 'K') {
    for (const [df, dr] of ROOK_DIRECTIONS) {
      const targetFile = file + df;
      const targetRank = rank + dr;
      if (onBoard(targetFile, targetRank) && inPalace(piece.side, squareAt(targetFile, targetRank))) {
        addTarget(piece, targetFile, targetRank, board, moves, includeKingCapture);
      }
    }
    if (includeKingCapture) {
      for (const candidate of board.values()) {
        if (candidate.kind !== 'K' || candidate.side === piece.side || fileOf(candidate.sq) !== file) {
          continue;
        }
        let blocked = false;
        const low = Math.min(rank, rankOf(candidate.sq));
        const high = Math.max(rank, rankOf(candidate.sq));
        for (let scanRank = low + 1; scanRank < high; scanRank += 1) {
          if (board.has(squareAt(file, scanRank))) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          moves.push({ from: piece.sq, to: candidate.sq, capture: candidate.id });
        }
      }
    }
    return moves;
  }

  if (piece.kind === 'A') {
    for (const [df, dr] of ADVISOR_STEPS) {
      const targetFile = file + df;
      const targetRank = rank + dr;
      if (onBoard(targetFile, targetRank) && inPalace(piece.side, squareAt(targetFile, targetRank))) {
        addTarget(piece, targetFile, targetRank, board, moves, includeKingCapture);
      }
    }
    return moves;
  }

  if (piece.kind === 'B') {
    for (const [df, dr] of ELEPHANT_STEPS) {
      const targetFile = file + df;
      const targetRank = rank + dr;
      if (!onBoard(targetFile, targetRank)) {
        continue;
      }
      if (piece.side === 0 ? targetRank < 5 : targetRank > 4) {
        continue;
      }
      if (board.has(squareAt(file + df / 2, rank + dr / 2))) {
        continue;
      }
      addTarget(piece, targetFile, targetRank, board, moves, includeKingCapture);
    }
    return moves;
  }

  if (piece.kind === 'N') {
    for (const [df, dr, legFile, legRank] of HORSE_STEPS) {
      if (board.has(squareAt(file + legFile, rank + legRank))) {
        continue;
      }
      addTarget(piece, file + df, rank + dr, board, moves, includeKingCapture);
    }
    return moves;
  }

  if (piece.kind === 'P') {
    addTarget(piece, file, rank + (piece.side === 0 ? -1 : 1), board, moves, includeKingCapture);
    if (piece.side === 0 ? rank <= 4 : rank >= 5) {
      addTarget(piece, file - 1, rank, board, moves, includeKingCapture);
      addTarget(piece, file + 1, rank, board, moves, includeKingCapture);
    }
    return moves;
  }

  for (const [df, dr] of ROOK_DIRECTIONS) {
    let targetFile = file + df;
    let targetRank = rank + dr;
    let screen: Piece | null = null;
    while (onBoard(targetFile, targetRank)) {
      const occupant = board.get(squareAt(targetFile, targetRank));
      if (piece.kind === 'R') {
        if (!occupant) {
          moves.push({ from: piece.sq, to: squareAt(targetFile, targetRank) });
        } else {
          if (occupant.side !== piece.side && (includeKingCapture || occupant.kind !== 'K')) {
            moves.push({ from: piece.sq, to: occupant.sq, capture: occupant.id });
          }
          break;
        }
      } else if (!screen) {
        if (!occupant) {
          moves.push({ from: piece.sq, to: squareAt(targetFile, targetRank) });
        } else {
          screen = occupant;
        }
      } else if (occupant) {
        if (occupant.side !== piece.side && (includeKingCapture || occupant.kind !== 'K')) {
          moves.push({ from: piece.sq, to: occupant.sq, capture: occupant.id });
        }
        break;
      }
      targetFile += df;
      targetRank += dr;
    }
  }
  return moves;
}

function kingSquare(pieces: readonly Piece[], side: Side): number {
  const king = pieces.find((piece) => piece.kind === 'K' && piece.side === side);
  if (!king) {
    throw new Error(`invalid position: side ${side} has no king`);
  }
  return king.sq;
}

function piecesAfterMove(pieces: readonly Piece[], move: Move): Piece[] {
  const mover = pieces.find((piece) => piece.sq === move.from);
  if (!mover) {
    throw new Error(`invalid move: no piece on square ${move.from}`);
  }
  const next = pieces
    .filter((piece) => piece.sq !== move.to && piece.sq !== move.from)
    .map((piece) => ({ ...piece }));
  next.push({ id: mover.id, kind: mover.kind, side: mover.side, sq: move.to });
  next.sort((left, right) => left.id - right.id);
  return next;
}

function applyMoveUnchecked(p: Position, move: Move): Position {
  const mover = p.pieces.find((piece) => piece.sq === move.from);
  if (!mover) {
    throw new Error(`invalid move: no piece on square ${move.from}`);
  }
  const captured = p.pieces.some((piece) => piece.sq === move.to);
  return {
    pieces: piecesAfterMove(p.pieces, move),
    side: (p.side === 0 ? 1 : 0) as Side,
    ply: p.ply + 1,
    halfmoveClock: captured ? 0 : p.halfmoveClock + 1,
    fen: '',
  };
}



function repetitionKey(fen: string): string {
  const fields = fen.trim().split(/\s+/);
  return String(fields[0] ?? '') + ' ' + String(fields[1] ?? '');
}

function repeatedHistoryPositions(p: Position, history: readonly string[]): string[] {
  const positions = history.slice();
  if (positions.length === 0 || repetitionKey(positions[positions.length - 1]) !== repetitionKey(p.fen)) {
    positions.push(p.fen);
  }
  return positions;
}

function perpetualChecker(
  positions: readonly string[],
  from: number,
  to: number,
): Side | null {
  const checksBySide: Record<Side, boolean[]> = { 0: [], 1: [] };
  for (let index = from + 1; index <= to; index += 1) {
    const before = parseFen(positions[index - 1]);
    const after = parseFen(positions[index]);
    const movedSide = before.side;
    checksBySide[movedSide].push(isKingAttacked(after.pieces, (1 - movedSide) as Side));
  }
  const redChecks = checksBySide[0];
  const blackChecks = checksBySide[1];
  const redPerpetual = redChecks.length > 0 && redChecks.every(Boolean);
  const blackPerpetual = blackChecks.length > 0 && blackChecks.every(Boolean);
  if (redPerpetual && !blackPerpetual) {
    return 0;
  }
  if (blackPerpetual && !redPerpetual) {
    return 1;
  }
  return null;
}

function repetitionResult(p: Position, history: readonly string[]): GameResult | null {
  const positions = repeatedHistoryPositions(p, history);
  if (positions.length < 3) {
    return null;
  }
  const currentKey = repetitionKey(positions[positions.length - 1]);
  const previous: number[] = [];
  for (let index = 0; index < positions.length - 1; index += 1) {
    if (repetitionKey(positions[index]) === currentKey) {
      previous.push(index);
    }
  }
  if (previous.length < 2) {
    return null;
  }
  const cycleStart = previous[previous.length - 2];
  const checker = perpetualChecker(positions, cycleStart, positions.length - 1);
  if (checker !== null) {
    return { type: 'win', winner: (1 - checker) as Side, reason: 'perpetual' };
  }
  return { type: 'draw', reason: 'repetition' };
}

/**
 * Fast attack test used by legal-move filtering and perft. It tests the
 * destination square directly instead of generating every opponent move.
 */
function isKingAttacked(pieces: readonly Piece[], side: Side): boolean {
  const king = kingSquare(pieces, side);
  const kingFile = fileOf(king);
  const kingRank = rankOf(king);
  const board = new Map<number, Piece>();
  for (const piece of pieces) {
    board.set(piece.sq, piece);
  }

  for (const piece of pieces) {
    if (piece.side === side) {
      continue;
    }
    const file = fileOf(piece.sq);
    const rank = rankOf(piece.sq);

    if (piece.kind === 'K') {
      if (file === kingFile) {
        let blocked = false;
        const low = Math.min(rank, kingRank);
        const high = Math.max(rank, kingRank);
        for (let scanRank = low + 1; scanRank < high; scanRank += 1) {
          if (board.has(squareAt(file, scanRank))) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          return true;
        }
      }
      if (Math.abs(file - kingFile) + Math.abs(rank - kingRank) === 1) {
        return true;
      }
      continue;
    }

    if (piece.kind === 'R' || piece.kind === 'C') {
      if (file !== kingFile && rank !== kingRank) {
        continue;
      }
      const fileStep = Math.sign(kingFile - file);
      const rankStep = Math.sign(kingRank - rank);
      let screen = false;
      let scanFile = file + fileStep;
      let scanRank = rank + rankStep;
      while (onBoard(scanFile, scanRank)) {
        if (scanFile === kingFile && scanRank === kingRank) {
          if ((piece.kind === 'R' && !screen) || (piece.kind === 'C' && screen)) {
            return true;
          }
          break;
        }
        if (board.has(squareAt(scanFile, scanRank))) {
          if (screen) {
            break;
          }
          screen = true;
        }
        scanFile += fileStep;
        scanRank += rankStep;
      }
      continue;
    }

    if (piece.kind === 'N') {
      for (const [df, dr, legFile, legRank] of HORSE_STEPS) {
        if (kingFile - df !== file || kingRank - dr !== rank) {
          continue;
        }
        if (!board.has(squareAt(file + legFile, rank + legRank))) {
          return true;
        }
      }
      continue;
    }

    if (piece.kind === 'P') {
      const forward = piece.side === 0 ? -1 : 1;
      const crossedRiver = piece.side === 0 ? rank <= 4 : rank >= 5;
      if (file === kingFile && rank + forward === kingRank) {
        return true;
      }
      if (crossedRiver && rank === kingRank && Math.abs(file - kingFile) === 1) {
        return true;
      }
      continue;
    }

    if (piece.kind === 'A') {
      if (Math.abs(file - kingFile) === 1 && Math.abs(rank - kingRank) === 1) {
        return true;
      }
      continue;
    }

    if (piece.kind === 'B') {
      if (Math.abs(file - kingFile) !== 2 || Math.abs(rank - kingRank) !== 2) {
        continue;
      }
      const eyeFile = (file + kingFile) / 2;
      const eyeRank = (rank + kingRank) / 2;
      if (!board.has(squareAt(eyeFile, eyeRank))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Count legal move sequences to a fixed depth from one position.
 *
 * The standard initial-position baseline is:
 * perft(1..4) = 44, 1920, 79666, 3290240.
 */
export function perft(engine: RuleEngine, position: Position, depth: number): number {
  if (!Number.isInteger(depth) || depth < 0) {
    throw new Error(`invalid perft depth: ${String(depth)}`);
  }
  if (depth === 0) {
    return 1;
  }
  const moves = engine.legalMoves(position);
  if (depth === 1) {
    return moves.length;
  }
  let total = 0;
  for (const move of moves) {
    total += perft(engine, engine.apply(position, move), depth - 1);
  }
  return total;
}
/**
 * RuleEngine implementation with real legal move generation.
 */
export class FakeRuleEngine implements RuleEngine {
  initial(): Position {
    return parseFen(INITIAL_FEN);
  }

  legalMoves(p: Position, from?: number): Move[] {
    if (from !== undefined && !isSquare(from)) {
      return [];
    }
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
      moves.push(...generatePieceMoves(piece, bySquare, false));
    }
    return moves.filter((move) => !isKingAttacked(piecesAfterMove(p.pieces, move), p.side));
  }

  apply(p: Position, m: Move): Position {
    if (typeof m !== 'object' || m === null) {
      throw new Error('invalid move: expected an object');
    }
    if (!isSquare(m.from) || !isSquare(m.to)) {
      throw new Error(`invalid move: square out of range ${String(m.from)}->${String(m.to)}`);
    }
    const candidate = this.legalMoves(p, m.from).find((move) => move.to === m.to);
    if (!candidate) {
      throw new Error(`illegal move: ${m.from}->${m.to}`);
    }
    if (m.capture !== undefined && m.capture !== candidate.capture) {
      throw new Error(
        `illegal move: capture id ${String(m.capture)} does not match destination ${String(candidate.capture)}`,
      );
    }
    const mover = p.pieces.find((piece) => piece.sq === m.from);
    if (!mover || mover.side !== p.side) {
      // legalMoves already guarantees this, kept as a defensive invariant.
      throw new Error(`illegal move: no ${p.side} piece on square ${m.from}`);
    }
    const next = applyMoveUnchecked(p, candidate);
    next.fen = serializeFen(next);
    return next;
  }

  isInCheck(p: Position, side: Side): boolean {
    return isKingAttacked(p.pieces, side);
  }

  result(p: Position, history: string[]): GameResult {
    if (p.halfmoveClock >= 120) {
      return { type: 'draw', reason: 'sixty' };
    }
    const repeated = repetitionResult(p, history);
    if (repeated !== null) {
      return repeated;
    }
    if (this.legalMoves(p).length > 0) {
      return { type: 'none' };
    }
    const winner: Side = p.side === 0 ? 1 : 0;
    if (this.isInCheck(p, p.side)) {
      return { type: 'win', winner, reason: 'checkmate' };
    }
    // In xiangqi, a side with no legal moves loses even when it is not in check.
    return { type: 'win', winner, reason: 'stalemate' };
  }

  toChinese(m: Move, before: Position): string {
    return chineseMove(m, before);
  }

  toFen(p: Position): string {
    return serializeFen(p);
  }

  fromFen(fen: string): Position {
    return parseFen(fen);
  }
}
