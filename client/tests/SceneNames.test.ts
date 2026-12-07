import { describe, expect, it } from 'vitest';

import { BOOT_SCENE, SCENE_NAMES, isKnownScene } from '../assets/scripts/app/SceneNames';

describe('SceneNames registry', () => {
  it('starts the game on the Boot scene', () => {
    expect(BOOT_SCENE).toBe('Boot');
  });

  it('declares every planned scene exactly once', () => {
    expect(SCENE_NAMES).toEqual(['Boot', 'Login', 'Home', 'Battle']);
    expect(new Set(SCENE_NAMES).size).toBe(SCENE_NAMES.length);
  });

  it('accepts known scene names', () => {
    for (const name of SCENE_NAMES) {
      expect(isKnownScene(name)).toBe(true);
    }
  });

  it('rejects unknown or non-string values', () => {
    expect(isKnownScene('Board')).toBe(false);
    expect(isKnownScene('')).toBe(false);
    expect(isKnownScene(undefined)).toBe(false);
    expect(isKnownScene(3)).toBe(false);
  });
});
