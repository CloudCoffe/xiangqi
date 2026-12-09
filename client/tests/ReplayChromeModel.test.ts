import { describe, expect, it } from 'vitest';

import {
  hasOverlappingBackControls,
  resolveReplayChrome,
} from '../assets/scripts/ui/shell/ReplayChromeModel';

describe('replay header back-control ownership', () => {
  it('shows only the F5 replay back control while replay is visible', () => {
    const chrome = resolveReplayChrome('replay', true);

    expect(chrome).toEqual({
      gameScreenBackActive: false,
      replayViewActive: true,
    });
    expect(hasOverlappingBackControls(chrome)).toBe(false);
  });

  it('keeps the live-game back control for PvE and endgame', () => {
    for (const route of ['pve', 'endgame'] as const) {
      const chrome = resolveReplayChrome(route, false);
      expect(chrome).toEqual({
        gameScreenBackActive: true,
        replayViewActive: false,
      });
      expect(hasOverlappingBackControls(chrome)).toBe(false);
    }
  });

  it('does not expose the replay view on the dependency gate route', () => {
    const chrome = resolveReplayChrome('replay', false);
    expect(chrome.replayViewActive).toBe(false);
    expect(hasOverlappingBackControls(chrome)).toBe(false);
  });
});
