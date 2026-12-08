/**
 * Resolve the production F5 replay source from a persisted SaveGame.
 *
 * The frozen SaveGame has no starting Position. A normal PvE recording is
 * replayable because FakeGameSession always starts it from RuleEngine.initial().
 * Endgame and imported recordings cannot make that assertion, so they remain
 * explicitly unsupported rather than being treated as standard-start games.
 */
import type { SaveGame, SaveStore } from '../../core/types';
import type { CoreGameAdapter } from './CoreGameAdapter';

export interface ReplaySaveAvailability {
  readonly save: SaveGame | null;
  readonly available: boolean;
  readonly reason: string | null;
}

export const REPLAY_NO_SAVE_REASON = '暂无可回放的棋谱：完成一局人机对战后可回放。';
export const REPLAY_ENDGAME_REASON =
  '回放不可用：残局 SaveGame 未携带起始 Position。';
export const REPLAY_IMPORTED_REASON =
  '回放不可用：导入棋谱未携带起始 Position。';
export const REPLAY_EMPTY_REASON = '回放不可用：棋谱没有可复盘步骤。';
export const REPLAY_INVALID_REASON =
  '回放不可用：存档无法从标准开局完整重建。';

function unavailable(save: SaveGame | null, reason: string): ReplaySaveAvailability {
  return { save, available: false, reason };
}

/**
 * Validate a save against the canonical replay/session engine. This performs a
 * full reconstruction so a malformed or non-standard start never reaches F5.
 */
export function inspectReplaySave(
  save: SaveGame | null,
  adapter: CoreGameAdapter,
): ReplaySaveAvailability {
  if (save === null) {
    return unavailable(null, REPLAY_NO_SAVE_REASON);
  }
  if (save.mode === 'endgame') {
    return unavailable(save, REPLAY_ENDGAME_REASON);
  }
  if (save.mode === 'replay') {
    return unavailable(save, REPLAY_IMPORTED_REASON);
  }
  if (save.moves.length === 0) {
    return unavailable(save, REPLAY_EMPTY_REASON);
  }

  try {
    const replay = adapter.createReplay(save);
    if (replay.total() !== save.moves.length) {
      return unavailable(save, REPLAY_INVALID_REASON);
    }
    const initial = replay.step(0);
    if (initial.fen !== adapter.initialPosition.fen) {
      return unavailable(save, REPLAY_INVALID_REASON);
    }
    const final = replay.step(save.moves.length);
    if (final.fen !== save.position.fen) {
      return unavailable(save, REPLAY_INVALID_REASON);
    }
  } catch {
    return unavailable(save, REPLAY_INVALID_REASON);
  }

  return { save, available: true, reason: null };
}
/**
 * Choose the newest replayable save. An unsupported endgame/imported save does
 * not hide an older standard-start PvE recording in the same store.
 */
export function resolveReplaySave(
  store: SaveStore | null,
  adapter: CoreGameAdapter,
): ReplaySaveAvailability {
  if (store === null) {
    return unavailable(null, REPLAY_NO_SAVE_REASON);
  }
  let fallbackReason = REPLAY_NO_SAVE_REASON;
  for (const meta of store.list()) {
    const save = store.load(meta.id);
    if (save === null) {
      continue;
    }
    const availability = inspectReplaySave(save, adapter);
    if (availability.available) {
      return availability;
    }
    if (fallbackReason === REPLAY_NO_SAVE_REASON && availability.reason !== null) {
      fallbackReason = availability.reason;
    }
  }
  return unavailable(null, fallbackReason);
}
