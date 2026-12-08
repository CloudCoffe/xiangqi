/** Runtime key-value storage: Cocos local storage first, browser second. */
import { sys } from 'cc';
import {
  MemoryKeyValueStorage,
  type KeyValueStorage,
} from './AppSettingsModel';

function isKeyValueStorage(value: unknown): value is KeyValueStorage {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<KeyValueStorage>;
  return (
    typeof candidate.getItem === 'function' &&
    typeof candidate.setItem === 'function' &&
    typeof candidate.removeItem === 'function' &&
    typeof candidate.key === 'function' &&
    typeof candidate.length === 'number'
  );
}

/**
 * Cocos provides `sys.localStorage` on supported targets. The browser fallback
 * keeps a plain web preview persistent; the in-memory store is only a last
 * resort for environments where neither persistent API exists.
 */
export function createRuntimeStorage(): KeyValueStorage {
  try {
    if (isKeyValueStorage(sys.localStorage)) {
      return sys.localStorage;
    }
  } catch {
    // Fall through to the browser API.
  }

  try {
    if (typeof globalThis.localStorage !== 'undefined' && isKeyValueStorage(globalThis.localStorage)) {
      return globalThis.localStorage;
    }
  } catch {
    // Storage access can be denied by privacy settings.
  }

  return new MemoryKeyValueStorage();
}
