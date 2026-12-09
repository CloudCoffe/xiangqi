import type { Move, Position, RuleEngine, Side } from '../core/types';
import { makeAbortError } from './pikafish-engine';

export interface FallbackSearchProfile {
  level: 1 | 2 | 3 | 4 | 5;
  fallbackDepth: number;
  randomPool: number;
}

export interface FallbackSearchOptions {
  profile: FallbackSearchProfile;
  timeMs: number;
  random: () => number;
  signal?: AbortSignal;
}

export interface FallbackSearchResult {
  move: Move;
  depth: number;
  nodes: number;
  score: number;
  elapsedMs: number;
  timedOut: boolean;
}

interface RootCandidate {
  move: Move;
  score: number;
  captureGain: number;
  order: number;
}

interface SearchContext {
  engine: RuleEngine;
  rootSide: Side;
  deadline: number;
  nodes: number;
  nodeLimit: number;
  signal?: AbortSignal;
}

class SearchStopped extends Error {
  constructor() {
    super('fallback search budget exhausted');
    this.name = 'SearchStopped';
  }
}

const MATE_SCORE = 1_000_000;
const INFINITY = 10_000_000;
const NODE_LIMITS: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: 800,
  2: 4_000,
  3: 10_000,
  4: 18_000,
  5: 28_000,
};
const PIECE_VALUES: Readonly<Record<string, number>> = {
  K: 100_000,
  R: 900,
  C: 450,
  N: 400,
  B: 200,
  A: 200,
  P: 100,
};

function cloneMove(move: Move): Move {
  return move.capture === undefined
    ? { from: move.from, to: move.to }
    : { from: move.from, to: move.to, capture: move.capture };
}

function normalizeBudget(timeMs: number): number {
  if (!Number.isFinite(timeMs)) {
    return timeMs === Number.POSITIVE_INFINITY ? 5_000 : 0;
  }
  return Math.max(0, Math.floor(timeMs));
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal !== undefined && signal.aborted) {
    throw makeAbortError();
  }
}

function shouldStop(context: SearchContext): boolean {
  throwIfAborted(context.signal);
  return context.nodes >= context.nodeLimit || Date.now() >= context.deadline;
}

function fileOf(square: number): number {
  return square % 9;
}

function rankOf(square: number): number {
  return Math.floor(square / 9);
}

function pieceValueAt(position: Position, square: number): number {
  const piece = position.pieces.find((candidate) => candidate.sq === square);
  return piece === undefined ? 0 : PIECE_VALUES[piece.kind];
}

function captureGain(position: Position, move: Move): number {
  return move.capture === undefined ? 0 : pieceValueAt(position, move.to);
}

function positionalValue(square: number, kind: string, side: Side): number {
  const file = fileOf(square);
  const rank = rankOf(square);
  const center = 4 - Math.abs(file - 4);
  switch (kind) {
    case 'R':
      return center * 3 + (side === 0 ? (9 - rank) * 2 : rank * 2);
    case 'C':
      return center * 4;
    case 'N':
      return center * 5;
    case 'P': {
      const advancement = side === 0 ? Math.max(0, 6 - rank) : Math.max(0, rank - 3);
      const crossedRiver = side === 0 ? rank <= 4 : rank >= 5;
      return advancement * 12 + (crossedRiver ? 38 : 0) + (file >= 3 && file <= 5 ? 6 : 0);
    }
    case 'A':
    case 'B':
      return center * 2;
    case 'K':
      return 0;
    default:
      return 0;
  }
}

function evaluatePosition(engine: RuleEngine, position: Position, rootSide: Side): number {
  let score = 0;
  for (const piece of position.pieces) {
    const value = PIECE_VALUES[piece.kind] + positionalValue(piece.sq, piece.kind, piece.side);
    score += piece.side === rootSide ? value : -value;
  }
  const opponent: Side = rootSide === 0 ? 1 : 0;
  if (engine.isInCheck(position, rootSide)) {
    score -= 70;
  }
  if (engine.isInCheck(position, opponent)) {
    score += 55;
  }
  score += position.side === rootSide ? 9 : -9;
  return score;
}

function moveOrderValue(position: Position, move: Move): number {
  const capture = captureGain(position, move);
  const file = fileOf(move.to);
  const rank = rankOf(move.to);
  const center = 4 - Math.abs(file - 4);
  const forward = position.side === 0 ? 9 - rank : rank;
  return capture * 100 + center * 3 + forward;
}

function orderMoves(position: Position, moves: readonly Move[]): Move[] {
  return moves
    .map((move, index) => ({ move, index, value: moveOrderValue(position, move) }))
    .sort((left, right) => right.value - left.value || left.index - right.index)
    .map((entry) => entry.move);
}

function search(
  context: SearchContext,
  position: Position,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
): number {
  if (shouldStop(context)) {
    throw new SearchStopped();
  }
  context.nodes += 1;

  if (depth <= 0) {
    return evaluatePosition(context.engine, position, context.rootSide);
  }

  const moves = context.engine.legalMoves(position);
  if (moves.length === 0) {
    const sign = position.side === context.rootSide ? -1 : 1;
    return sign * (MATE_SCORE - ply);
  }

  const ordered = orderMoves(position, moves);
  if (position.side === context.rootSide) {
    let best = -INFINITY;
    for (const move of ordered) {
      const next = context.engine.apply(position, move);
      const score = search(context, next, depth - 1, alpha, beta, ply + 1);
      if (score > best) {
        best = score;
      }
      if (best > alpha) {
        alpha = best;
      }
      if (alpha >= beta) {
        break;
      }
    }
    return best;
  }

  let best = INFINITY;
  for (const move of ordered) {
    const next = context.engine.apply(position, move);
    const score = search(context, next, depth - 1, alpha, beta, ply + 1);
    if (score < best) {
      best = score;
    }
    if (best < beta) {
      beta = best;
    }
    if (alpha >= beta) {
      break;
    }
  }
  return best;
}

function quickCandidates(position: Position, legalMoves: readonly Move[]): RootCandidate[] {
  return legalMoves
    .map((move, order) => ({
      move,
      score: moveOrderValue(position, move),
      captureGain: captureGain(position, move),
      order,
    }))
    .sort((left, right) => right.score - left.score || left.order - right.order);
}

function scoreRootAtDepth(
  context: SearchContext,
  position: Position,
  orderedCandidates: readonly RootCandidate[],
  depth: number,
): RootCandidate[] | null {
  const scored: RootCandidate[] = [];
  try {
    for (let order = 0; order < orderedCandidates.length; order += 1) {
      if (shouldStop(context)) {
        return null;
      }
      context.nodes += 1;
      const candidate = orderedCandidates[order];
      const next = context.engine.apply(position, candidate.move);
      const score = depth <= 1
        ? evaluatePosition(context.engine, next, context.rootSide)
        : search(context, next, depth - 1, -INFINITY, INFINITY, 1);
      scored.push({
        move: candidate.move,
        score,
        captureGain: candidate.captureGain,
        order,
      });
    }
  } catch (error) {
    if (error instanceof SearchStopped) {
      return null;
    }
    throw error;
  }
  return scored.sort((left, right) =>
    right.score - left.score ||
    right.captureGain - left.captureGain ||
    left.order - right.order,
  );
}

function shouldForceBest(candidates: readonly RootCandidate[]): boolean {
  const best = candidates[0];
  if (best === undefined) {
    return false;
  }
  if (best.score >= MATE_SCORE - 1_000) {
    return true;
  }
  const runnerUp = candidates[1];
  return best.captureGain >= 400 &&
    (runnerUp === undefined || best.score - runnerUp.score >= 120);
}

function pickCandidate(
  candidates: readonly RootCandidate[],
  legalMoves: readonly Move[],
  randomPool: number,
  random: () => number,
  forceBest: boolean,
): RootCandidate {
  if (candidates.length === 0) {
    const raw = random();
    const bounded = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
    const index = Math.min(legalMoves.length - 1, Math.floor(bounded * legalMoves.length));
    return {
      move: legalMoves[index],
      score: 0,
      captureGain: 0,
      order: index,
    };
  }
  const poolSize = forceBest && shouldForceBest(candidates)
    ? 1
    : Math.max(1, Math.min(candidates.length, Math.floor(randomPool)));
  const raw = random();
  const bounded = Number.isFinite(raw) ? Math.min(0.999999999, Math.max(0, raw)) : 0;
  return candidates[Math.min(poolSize - 1, Math.floor(bounded * poolSize))];
}

/**
 * Rank and search legal moves when Pikafish is unavailable.
 *
 * Level 1 ranks one-ply material/positional moves and samples a wide pool.
 * Level 2 adds an opponent-reply check, levels 3-5 deepen iterative alpha-beta
 * search, and the selected pool narrows until level 5 always plays the best
 * completed score. Every loop checks the shared decision deadline.
 */
export function selectFallbackMove(
  engine: RuleEngine,
  position: Position,
  legalMoves: readonly Move[],
  options: FallbackSearchOptions,
): FallbackSearchResult {
  throwIfAborted(options.signal);
  if (legalMoves.length === 0) {
    throw new Error('no legal moves available');
  }

  const startedAt = Date.now();
  const budgetMs = normalizeBudget(options.timeMs);
  const targetDepth = Math.max(1, Math.min(8, Math.floor(options.profile.fallbackDepth)));
  const context: SearchContext = {
    engine,
    rootSide: position.side,
    deadline: startedAt + budgetMs,
    nodes: 0,
    nodeLimit: NODE_LIMITS[options.profile.level],
    signal: options.signal,
  };

  if (budgetMs < 2) {
    const selected = pickCandidate([], legalMoves, options.profile.randomPool, options.random, false);
    return {
      move: cloneMove(selected.move),
      depth: 0,
      nodes: 0,
      score: 0,
      elapsedMs: Date.now() - startedAt,
      timedOut: true,
    };
  }

  const quick = quickCandidates(position, legalMoves);
  let candidates: RootCandidate[] = quick;
  let achievedDepth = 0;
  let timedOut = false;

  const first = scoreRootAtDepth(context, position, quick, 1);
  if (first === null) {
    timedOut = true;
  } else {
    candidates = first;
    achievedDepth = 1;
    for (let depth = 2; depth <= targetDepth; depth += 1) {
      if (shouldStop(context)) {
        timedOut = true;
        break;
      }
      const next = scoreRootAtDepth(context, position, candidates, depth);
      if (next === null) {
        timedOut = true;
        break;
      }
      candidates = next;
      achievedDepth = depth;
    }
  }

  throwIfAborted(options.signal);
  const selected = pickCandidate(
    candidates,
    legalMoves,
    options.profile.randomPool,
    options.random,
    options.profile.level >= 4,
  );
  return {
    move: cloneMove(selected.move),
    depth: achievedDepth,
    nodes: context.nodes,
    score: selected.score,
    elapsedMs: Date.now() - startedAt,
    timedOut: timedOut || achievedDepth < targetDepth,
  };
}
