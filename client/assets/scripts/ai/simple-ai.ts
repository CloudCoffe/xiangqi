/**
 * Placeholder xq-ai implementation (P2).
 *
 * The frozen interfaces live in ../core/types.ts. This engine is intentionally
 * trivial: it returns the first legal move (or throws when none exist) so the
 * 40-step fake-data path has a valid, cancellable AI surface. Pikafish/UCI
 * lands in B5 without changing any signature.
 */
import type { AiEngine, AiOptions, Move, Position, RuleEngine } from '../core/types';
import { FakeRuleEngine } from '../core/rule-engine';

function makeAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('aborted', 'AbortError');
  }
  const error = new Error('aborted');
  error.name = 'AbortError';
  return error;
}

/**
 * Deterministic placeholder AI: legal-move legality is delegated to the
 * supplied RuleEngine, so it keeps working once the real engine arrives.
 */
export class SimpleAi implements AiEngine {
  private readonly engine: RuleEngine;

  constructor(engine: RuleEngine = new FakeRuleEngine()) {
    this.engine = engine;
  }

  async init(): Promise<void> {
    // Nothing to initialise for the placeholder engine.
  }

  async bestMove(p: Position, o: AiOptions): Promise<Move> {
    if (o.signal !== undefined && o.signal.aborted) {
      throw makeAbortError();
    }
    const moves = this.engine.legalMoves(p);
    if (moves.length === 0) {
      throw new Error('no legal moves available');
    }
    const chosen = moves[0];
    return { from: chosen.from, to: chosen.to, ...(chosen.capture !== undefined ? { capture: chosen.capture } : {}) };
  }

  dispose(): void {
    // Nothing to release for the placeholder engine.
  }
}