/**
 * Compile-time conformance checks for the frozen Section 5 contract in
 * docs/00-architecture.md.
 *
 * This file has no runtime assertions: it compiles only when every type-level
 * expectation below holds. If `tsc -p tests/tsconfig.json` succeeds, the
 * interfaces (names, required/optional fields, parameter lists and return
 * types) match Section 5 exactly, and the concrete implementations satisfy
 * their interfaces. `smoke.ts` is the file that is actually executed.
 */
import { FakeRuleEngine } from '../client/assets/scripts/core/rule-engine';
import { FakeGameSession, FakeReplay, MemorySaveStore } from '../client/assets/scripts/core/session';
import { NoopOnlineSession } from '../client/assets/scripts/core/online-session';
import { SimpleAi } from '../client/assets/scripts/ai/simple-ai';
import type {
  AiEngine,
  AiOptions,
  EndReason,
  GameResult,
  GameSession,
  Move,
  OnlineSession,
  Piece,
  PieceKind,
  Position,
  Replay,
  RuleEngine,
  SaveGame,
  SaveMeta,
  SaveStore,
  Side,
} from '../client/assets/scripts/core/types';

// Exact type equality (distinguishes any/unknown and literal unions).
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;

// {} is intentional here: it matches every non-nullish value, which is the
// standard conditional-type test for an optional property.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- preserve optional-key semantics
type RequiredKeys<T> = { [K in keyof T]-?: {} extends Pick<T, K> ? never : K }[keyof T];
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- preserve optional-key semantics
type OptionalKeys<T> = { [K in keyof T]-?: {} extends Pick<T, K> ? K : never }[keyof T];

// ---- xq-core: primitive aliases ----
type _Side = Expect<Equals<Side, 0 | 1>>;
type _PieceKind = Expect<Equals<PieceKind, 'K' | 'A' | 'B' | 'N' | 'R' | 'C' | 'P'>>;
type _EndReason = Expect<
  Equals<EndReason, 'checkmate' | 'stalemate' | 'perpetual' | 'sixty' | 'repetition' | 'resign' | 'timeout'>
>;

// ---- Piece ----
type _PieceKeys = Expect<Equals<keyof Piece, 'id' | 'kind' | 'side' | 'sq'>>;
type _PieceRequired = Expect<Equals<RequiredKeys<Piece>, 'id' | 'kind' | 'side' | 'sq'>>;
type _PieceValues = Expect<Equals<[Piece['id'], Piece['kind'], Piece['side'], Piece['sq']], [number, PieceKind, Side, number]>>;

// ---- Position ----
type _PositionKeys = Expect<Equals<keyof Position, 'pieces' | 'side' | 'ply' | 'halfmoveClock' | 'fen'>>;
type _PositionRequired = Expect<Equals<RequiredKeys<Position>, 'pieces' | 'side' | 'ply' | 'halfmoveClock' | 'fen'>>;
type _PositionValues = Expect<
  Equals<[Position['pieces'], Position['side'], Position['ply'], Position['halfmoveClock'], Position['fen']], [Piece[], Side, number, number, string]>
>;

// ---- Move ----
type _MoveKeys = Expect<Equals<keyof Move, 'from' | 'to' | 'capture'>>;
type _MoveRequired = Expect<Equals<RequiredKeys<Move>, 'from' | 'to'>>;
type _MoveOptional = Expect<Equals<OptionalKeys<Move>, 'capture'>>;
type _MoveValues = Expect<Equals<[Move['from'], Move['to'], Move['capture']], [number, number, number | undefined]>>;

// ---- GameResult ----
type _GameResultKeys = Expect<Equals<keyof GameResult, 'type' | 'winner' | 'reason'>>;
type _GameResultRequired = Expect<Equals<RequiredKeys<GameResult>, 'type'>>;
type _GameResultOptional = Expect<Equals<OptionalKeys<GameResult>, 'winner' | 'reason'>>;
type _GameResultValues = Expect<
  Equals<[GameResult['type'], GameResult['winner'], GameResult['reason']], ['none' | 'win' | 'draw', Side | undefined, EndReason | undefined]>
>;

// ---- RuleEngine ----
type _RuleEngineKeys = Expect<
  Equals<keyof RuleEngine, 'initial' | 'legalMoves' | 'apply' | 'isInCheck' | 'result' | 'toChinese' | 'toFen' | 'fromFen'>
>;
type _RuleInitial = Expect<Equals<RuleEngine['initial'], () => Position>>;
type _RuleLegalMoves = Expect<Equals<RuleEngine['legalMoves'], (p: Position, from?: number) => Move[]>>;
type _RuleApply = Expect<Equals<RuleEngine['apply'], (p: Position, m: Move) => Position>>;
type _RuleIsInCheck = Expect<Equals<RuleEngine['isInCheck'], (p: Position, side: Side) => boolean>>;
type _RuleResult = Expect<Equals<RuleEngine['result'], (p: Position, history: string[]) => GameResult>>;
type _RuleToChinese = Expect<Equals<RuleEngine['toChinese'], (m: Move, before: Position) => string>>;
type _RuleToFen = Expect<Equals<RuleEngine['toFen'], (p: Position) => string>>;
type _RuleFromFen = Expect<Equals<RuleEngine['fromFen'], (fen: string) => Position>>;

// ---- xq-ai ----
type _AiOptionsKeys = Expect<Equals<keyof AiOptions, 'level' | 'timeMs' | 'signal'>>;
type _AiOptionsRequired = Expect<Equals<RequiredKeys<AiOptions>, 'level' | 'timeMs'>>;
type _AiOptionsOptional = Expect<Equals<OptionalKeys<AiOptions>, 'signal'>>;
type _AiOptionsValues = Expect<Equals<[AiOptions['level'], AiOptions['timeMs'], AiOptions['signal']], [1 | 2 | 3 | 4 | 5, number, AbortSignal | undefined]>>;

type _AiEngineKeys = Expect<Equals<keyof AiEngine, 'init' | 'bestMove' | 'dispose'>>;
type _AiInit = Expect<Equals<AiEngine['init'], () => Promise<void>>>;
type _AiBestMove = Expect<Equals<AiEngine['bestMove'], (p: Position, o: AiOptions) => Promise<Move>>>;
type _AiDispose = Expect<Equals<AiEngine['dispose'], () => void>>;

// ---- xq-data ----
type _SaveMetaKeys = Expect<Equals<keyof SaveMeta, 'id' | 'title' | 'updatedAt' | 'side' | 'ply'>>;
type _SaveMetaRequired = Expect<Equals<RequiredKeys<SaveMeta>, 'id' | 'title' | 'updatedAt' | 'side' | 'ply'>>;
type _SaveMetaValues = Expect<
  Equals<[SaveMeta['id'], SaveMeta['title'], SaveMeta['updatedAt'], SaveMeta['side'], SaveMeta['ply']], [string, string, number, Side, number]>
>;

type _SaveGameKeys = Expect<
  Equals<
    keyof SaveGame,
    'version' | 'id' | 'mode' | 'level' | 'position' | 'moves' | 'elapsedMs' | 'createdAt'
  >
>;
type _SaveGameRequired = Expect<
  Equals<RequiredKeys<SaveGame>, 'version' | 'id' | 'mode' | 'position' | 'moves' | 'elapsedMs' | 'createdAt'>
>;
type _SaveGameOptional = Expect<Equals<OptionalKeys<SaveGame>, 'level'>>;
type _SaveGameValues = Expect<
  Equals<[SaveGame['version'], SaveGame['mode'], SaveGame['level']], [1, 'pve' | 'endgame' | 'replay', number | undefined]>
>;

type _SaveStoreKeys = Expect<Equals<keyof SaveStore, 'list' | 'load' | 'save' | 'remove' | 'latest'>>;
type _StoreList = Expect<Equals<SaveStore['list'], () => SaveMeta[]>>;
type _StoreLoad = Expect<Equals<SaveStore['load'], (id: string) => SaveGame | null>>;
type _StoreSave = Expect<Equals<SaveStore['save'], (g: SaveGame) => boolean>>;
type _StoreRemove = Expect<Equals<SaveStore['remove'], (id: string) => void>>;
type _StoreLatest = Expect<Equals<SaveStore['latest'], () => SaveGame | null>>;

type _ReplayKeys = Expect<Equals<keyof Replay, 'load' | 'step' | 'total' | 'next' | 'prev'>>;
type _ReplayLoad = Expect<Equals<Replay['load'], (rec: SaveGame) => void>>;
type _ReplayStep = Expect<Equals<Replay['step'], (n: number) => Position>>;
type _ReplayTotal = Expect<Equals<Replay['total'], () => number>>;
type _ReplayNext = Expect<Equals<Replay['next'], () => Position | null>>;
type _ReplayPrev = Expect<Equals<Replay['prev'], () => Position | null>>;

// ---- GameSession ----
type _GameSessionKeys = Expect<Equals<keyof GameSession, 'start' | 'play' | 'undo' | 'resign' | 'snapshot'>>;
type _SessionStart = Expect<
  Equals<GameSession['start'], (cfg: { mode: 'pve' | 'endgame'; level?: number; endgameId?: string }) => void>
>;
type _SessionPlay = Expect<
  Equals<GameSession['play'], (m: Move) => { ok: boolean; result: GameResult; fen: string }>
>;
type _SessionUndo = Expect<Equals<GameSession['undo'], (n?: number) => boolean>>;
type _SessionResign = Expect<Equals<GameSession['resign'], () => GameResult>>;
type _SessionSnapshot = Expect<Equals<GameSession['snapshot'], () => SaveGame>>;

// ---- OnlineSession ----
type _OnlineKeys = Expect<Equals<keyof OnlineSession, 'join' | 'sendMove' | 'onRemoteMove' | 'leave'>>;
type _OnlineJoin = Expect<Equals<OnlineSession['join'], (room: string) => Promise<void>>>;
type _OnlineSend = Expect<Equals<OnlineSession['sendMove'], (m: Move) => void>>;
type _OnlineOnRemote = Expect<Equals<OnlineSession['onRemoteMove'], (cb: (m: Move) => void) => void>>;
type _OnlineLeave = Expect<Equals<OnlineSession['leave'], () => void>>;

// ---- concrete implementations satisfy the frozen interfaces ----
const _ruleEngineImpl: RuleEngine = new FakeRuleEngine();
const _aiEngineImpl: AiEngine = new SimpleAi();
const _saveStoreImpl: SaveStore = new MemorySaveStore();
const _replayImpl: Replay = new FakeReplay();
const _gameSessionImpl: GameSession = new FakeGameSession();
const _onlineSessionImpl: OnlineSession = new NoopOnlineSession();

// Referencing the constants keeps this module non-trivially using them without
// changing their type checks above.
export const contractImplementations = [
  _ruleEngineImpl,
  _aiEngineImpl,
  _saveStoreImpl,
  _replayImpl,
  _gameSessionImpl,
  _onlineSessionImpl,
];