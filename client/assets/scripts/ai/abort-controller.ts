/**
 * Minimal AbortController boundary for runtimes whose global implementation is
 * absent (notably some Cocos 3.8 JSB/V8 builds).
 */

export type AbortListener = () => void;

export interface AbortSignalLike {
  readonly aborted: boolean;
  addEventListener(
    type: 'abort',
    listener: AbortListener,
    options?: { once?: boolean },
  ): void;
  removeEventListener(type: 'abort', listener: AbortListener): void;
}

export interface AbortControllerLike {
  readonly signal: AbortSignalLike;
  abort(): void;
}

type AbortControllerConstructor = new () => AbortControllerLike;

class FallbackAbortSignal implements AbortSignalLike {
  private listeners = new Map<AbortListener, boolean>();
  private isAborted = false;

  get aborted(): boolean {
    return this.isAborted;
  }

  addEventListener(
    type: 'abort',
    listener: AbortListener,
    options?: { once?: boolean },
  ): void {
    if (type !== 'abort' || this.isAborted) {
      return;
    }
    const once = options?.once === true;
    this.listeners.set(listener, this.listeners.get(listener) === true || once);
  }

  removeEventListener(type: 'abort', listener: AbortListener): void {
    if (type === 'abort') {
      this.listeners.delete(listener);
    }
  }

  dispatchAbort(): void {
    if (this.isAborted) {
      return;
    }
    this.isAborted = true;
    const listeners = Array.from(this.listeners.entries());
    this.listeners.clear();
    for (const [listener, once] of listeners) {
      if (!once) {
        this.listeners.set(listener, false);
      }
      try {
        listener();
      } catch {
        // EventTarget listeners do not make abort() fail for other listeners.
      }
    }
  }
}

class FallbackAbortController implements AbortControllerLike {
  private readonly fallbackSignal = new FallbackAbortSignal();

  get signal(): AbortSignalLike {
    return this.fallbackSignal;
  }

  abort(): void {
    this.fallbackSignal.dispatchAbort();
  }
}

/** Use the host implementation when present, otherwise a small compatible one. */
export function createAbortController(): AbortControllerLike {
  const HostAbortController = (globalThis as typeof globalThis & {
    AbortController?: AbortControllerConstructor;
  }).AbortController;
  if (typeof HostAbortController === 'function') {
    try {
      return new HostAbortController();
    } catch {
      // A partially provided host implementation must not break AI startup.
    }
  }
  return new FallbackAbortController();
}
