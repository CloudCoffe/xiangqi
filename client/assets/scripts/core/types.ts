/// <reference lib="dom" />

// ---- xq-core ----
export type Side = 0 | 1;                       // 0 红 1 黑
export type PieceKind = 'K'|'A'|'B'|'N'|'R'|'C'|'P';
export interface Piece { id: number; kind: PieceKind; side: Side; sq: number } // sq: 0..89, 0 = 黑方底线左侧
export interface Position { pieces: Piece[]; side: Side; ply: number; halfmoveClock: number; fen: string }
export interface Move { from: number; to: number; capture?: number }
export type EndReason = 'checkmate'|'stalemate'|'perpetual'|'sixty'|'repetition'|'resign'|'timeout';
export interface GameResult { type: 'none'|'win'|'draw'; winner?: Side; reason?: EndReason }

export interface RuleEngine {
  initial(): Position;
  legalMoves(p: Position, from?: number): Move[];
  apply(p: Position, m: Move): Position;              // 纯函数, 不修改入参
  isInCheck(p: Position, side: Side): boolean;
  result(p: Position, history: string[]): GameResult; // history: 每步后的 FEN, 用于长将/重复
  toChinese(m: Move, before: Position): string;       // "炮二平五"
  toFen(p: Position): string;
  fromFen(fen: string): Position;
}

// ---- xq-ai ----
export interface AiOptions { level: 1|2|3|4|5; timeMs: number; signal?: AbortSignal }
export interface AiEngine { init(): Promise<void>; bestMove(p: Position, o: AiOptions): Promise<Move>; dispose(): void }

// ---- xq-data ----
export interface SaveMeta { id: string; title: string; updatedAt: number; side: Side; ply: number }
export interface SaveGame { version: 1; id: string; mode: 'pve'|'endgame'|'replay'; level?: number; position: Position; moves: Move[]; elapsedMs: number; createdAt: number }
export interface SaveStore { list(): SaveMeta[]; load(id: string): SaveGame|null; save(g: SaveGame): boolean; remove(id: string): void; latest(): SaveGame|null }
export interface Replay { load(rec: SaveGame): void; step(n: number): Position; total(): number; next(): Position|null; prev(): Position|null }

// ---- 会话(对局门面, 前端只认这一个) ----
export interface GameSession {
  start(cfg: { mode: 'pve'|'endgame'; level?: number; endgameId?: string }): void;
  play(m: Move): { ok: boolean; result: GameResult; fen: string };
  undo(n?: number): boolean;
  resign(): GameResult;
  snapshot(): SaveGame;
}

// ---- xq-net (二期, 本期只留签名与空实现) ----
export interface OnlineSession { join(room: string): Promise<void>; sendMove(m: Move): void; onRemoteMove(cb: (m: Move) => void): void; leave(): void }
