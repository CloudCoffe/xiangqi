/**
 * Static endgame catalog and strict loader (B10).
 *
 * The catalog is data-only and is validated through the same FEN/rule engine
 * used by live games. The frozen GameSession interface accepts only an endgame
 * id; FakeGameSession receives an EndgameCatalog through constructor injection.
 */
import { FakeRuleEngine } from '../core/rule-engine';
import type { Position } from '../core/types';

export interface EndgameLevel {
  readonly id: string;
  readonly title: string;
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly fen: string;
}

export interface EndgameCatalogSource {
  get(id: string): EndgameLevel | null;
}

export interface EndgameCatalogConfig {
  readonly version: 1;
  readonly levels: readonly EndgameLevel[];
}

/** The shipped 20-level catalog. Keep this list stable for save references. */
export const DEFAULT_ENDGAME_CONFIG: EndgameCatalogConfig = Object.freeze({
  version: 1,
  levels: Object.freeze([
    { id: 'level-01', title: '残局一：单车巧胜', difficulty: 1, fen: '3k5/9/9/9/9/9/9/9/R8/4K4 w - - 0 1' },
    { id: 'level-02', title: '残局二：炮马争先', difficulty: 1, fen: '5k3/9/9/9/9/9/9/2N5C/9/4K4 w - - 0 1' },
    { id: 'level-03', title: '残局三：车兵配合', difficulty: 1, fen: '3k5/9/9/p8/9/9/9/9/8R/5K3 w - - 0 1' },
    { id: 'level-04', title: '残局四：马炮联防', difficulty: 1, fen: '5k3/9/7n1/9/9/9/9/1N5C1/9/3K5 w - - 0 1' },
    { id: 'level-05', title: '残局五：单车制胜', difficulty: 2, fen: '4k4/9/9/9/9/9/9/9/R8/3K5 w - - 0 1' },
    { id: 'level-06', title: '残局六：炮马争锋', difficulty: 2, fen: '4k4/9/9/9/9/9/9/2N5C/9/5K3 w - - 0 1' },
    { id: 'level-07', title: '残局七：车兵推进', difficulty: 2, fen: '4k4/9/9/p8/9/9/9/9/8R/3K5 w - - 0 1' },
    { id: 'level-08', title: '残局八：马炮合击', difficulty: 2, fen: '4k4/9/7n1/9/9/9/9/1N5C1/9/5K3 w - - 0 1' },
    { id: 'level-09', title: '残局九：单车攻营', difficulty: 3, fen: '3k5/9/9/9/9/9/9/9/R8/5K3 w - - 0 1' },
    { id: 'level-10', title: '残局十：炮马协同', difficulty: 3, fen: '5k3/9/9/9/9/9/9/2N5C/9/3K5 w - - 0 1' },
    { id: 'level-11', title: '残局十一：车兵争先', difficulty: 3, fen: '3k5/9/9/p8/9/9/9/9/8R/4K4 w - - 0 1' },
    { id: 'level-12', title: '残局十二：马炮残局', difficulty: 3, fen: '5k3/9/7n1/9/9/9/9/1N5C1/9/4K4 w - - 0 1' },
    { id: 'level-13', title: '残局十三：单车入宫', difficulty: 4, fen: '4k4/9/9/9/9/9/9/9/1R7/3K5 w - - 0 1' },
    { id: 'level-14', title: '残局十四：炮马攻势', difficulty: 4, fen: '4k4/9/9/9/9/9/9/3N4C/9/3K5 w - - 0 1' },
    { id: 'level-15', title: '残局十五：车兵合围', difficulty: 4, fen: '4k4/9/9/p8/9/9/9/9/7R1/5K3 w - - 0 1' },
    { id: 'level-16', title: '残局十六：马炮联手', difficulty: 4, fen: '4k4/9/6n2/9/9/9/9/1N5C1/9/3K5 w - - 0 1' },
    { id: 'level-17', title: '残局十七：单车定局', difficulty: 5, fen: '3k5/9/9/9/9/9/9/9/9/3AK4 w - - 0 1' },
    { id: 'level-18', title: '残局十八：炮马收官', difficulty: 5, fen: '5k3/9/9/9/9/9/9/2N5C/9/3AK4 w - - 0 1' },
    { id: 'level-19', title: '残局十九：车兵终局', difficulty: 5, fen: '3k5/9/9/1p7/9/9/9/9/8R/4K4 w - - 0 1' },
    { id: 'level-20', title: '残局二十：马炮绝杀', difficulty: 5, fen: '5k3/9/6n2/9/9/9/9/1N5C1/9/4K4 w - - 0 1' },
  ]) as readonly EndgameLevel[],
});

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(context: string, message: string): never {
  throw new Error(`invalid endgame config (${context}): ${message}`);
}

function requiredString(value: unknown, context: string, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(context, `${field} must be a non-empty string`);
  }
  return value.trim();
}

function parseInput(input: unknown): unknown {
  if (typeof input !== 'string') {
    return input;
  }
  try {
    return JSON.parse(input) as unknown;
  } catch (error) {
    fail('input', `JSON could not be parsed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function parseLevel(value: unknown, index: number, engine: FakeRuleEngine): EndgameLevel {
  const context = `levels[${index}]`;
  if (!isObject(value)) {
    fail(context, 'level must be an object');
  }
  const id = requiredString(value.id, context, 'id');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    fail(context, "id must contain lowercase letters, digits and '-' only");
  }
  const title = requiredString(value.title, context, 'title');
  if (value.difficulty !== 1 && value.difficulty !== 2 && value.difficulty !== 3 && value.difficulty !== 4 && value.difficulty !== 5) {
    fail(context, 'difficulty must be an integer from 1 to 5');
  }
  const fen = requiredString(value.fen, context, 'fen');
  let position: Position;
  try {
    position = engine.fromFen(fen);
  } catch (error) {
    fail(context, `fen is invalid: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (engine.isInCheck(position, 0) || engine.isInCheck(position, 1)) {
    fail(context, 'start position must not begin with either king in check');
  }
  if (engine.legalMoves(position).length === 0) {
    fail(context, 'start position must have at least one legal move');
  }
  if (engine.result(position, [position.fen]).type !== 'none') {
    fail(context, 'start position must be an ongoing game');
  }
  return {
    id,
    title,
    difficulty: value.difficulty,
    fen: position.fen,
  };
}

/** Validated, immutable-by-copy endgame catalog. */
export class EndgameCatalog implements EndgameCatalogSource {
  private readonly byId: ReadonlyMap<string, EndgameLevel>;
  private readonly ordered: readonly EndgameLevel[];

  constructor(levels: readonly EndgameLevel[]) {
    const byId = new Map<string, EndgameLevel>();
    for (const level of levels) {
      if (byId.has(level.id)) {
        throw new Error(`invalid endgame config: duplicate id '${level.id}'`);
      }
      byId.set(level.id, level);
    }
    this.byId = byId;
    this.ordered = Object.freeze(levels.map((level) => Object.freeze({ ...level })));
  }

  get(id: string): EndgameLevel | null {
    const level = this.byId.get(id);
    return level === undefined ? null : { ...level };
  }

  list(): readonly EndgameLevel[] {
    return this.ordered.map((level) => ({ ...level }));
  }

  get size(): number {
    return this.ordered.length;
  }
}

/** Parse, validate and index an endgame configuration (JSON object or JSON text). */
export function loadEndgameCatalog(input: unknown = DEFAULT_ENDGAME_CONFIG): EndgameCatalog {
  const parsed = parseInput(input);
  if (!isObject(parsed)) {
    fail('root', 'configuration must be an object');
  }
  if (parsed.version !== 1) {
    fail('root', 'version must be 1');
  }
  if (!Array.isArray(parsed.levels)) {
    fail('root', 'levels must be an array');
  }
  if (parsed.levels.length === 0) {
    fail('root', 'levels must not be empty');
  }
  const engine = new FakeRuleEngine();
  const levels = parsed.levels.map((value, index) => parseLevel(value, index, engine));
  const catalog = new EndgameCatalog(levels);
  if (catalog.size !== levels.length) {
    fail('root', 'level ids must be unique');
  }
  return catalog;
}

/** Convenience alias used by hosts that only need the shipped catalog. */
export function defaultEndgameCatalog(): EndgameCatalog {
  return loadEndgameCatalog(DEFAULT_ENDGAME_CONFIG);
}