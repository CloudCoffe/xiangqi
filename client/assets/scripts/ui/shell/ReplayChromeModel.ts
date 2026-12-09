/** Visibility policy for controls shared by the live game screen and F5 replay. */
import type { AppRoute } from './FrontendAppModel';

export interface ReplayChromeState {
  readonly gameScreenBackActive: boolean;
  readonly replayViewActive: boolean;
}

/**
 * F5 owns the top-left back control while replay is visible. The live game
 * screen's BackToMenuButton remains available for PvE and endgame, but keeping
 * it active beneath ReplayView renders two differently-sized labels at the same
 * anchor and visibly corrupts the replay header.
 */
export function resolveReplayChrome(
  route: AppRoute,
  replayMode: boolean,
): ReplayChromeState {
  const replayViewActive = route === 'replay' && replayMode;
  return {
    gameScreenBackActive: !replayViewActive,
    replayViewActive,
  };
}

/** True exactly when both back-control owners would be rendered together. */
export function hasOverlappingBackControls(state: ReplayChromeState): boolean {
  return state.gameScreenBackActive && state.replayViewActive;
}
