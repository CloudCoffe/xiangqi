/**
 * Scene name registry for the app-boot module.
 *
 * P1 only ships the `Boot` scene. The remaining names are declared here so that
 * later tasks (F1/F4) can reference a single source of truth instead of string
 * literals. This file must stay free of `cc` imports so it can be unit tested
 * with Vitest outside of the Cocos runtime.
 */
export const SCENE_NAMES = ['Boot', 'Login', 'Home', 'Battle'] as const;

export type SceneName = (typeof SCENE_NAMES)[number];

/** Scene loaded first when the game boots. */
export const BOOT_SCENE: SceneName = 'Boot';

/** Type guard for anything that may carry a scene name (e.g. URL, settings). */
export function isKnownScene(name: unknown): name is SceneName {
  return typeof name === 'string' && (SCENE_NAMES as readonly string[]).includes(name);
}
