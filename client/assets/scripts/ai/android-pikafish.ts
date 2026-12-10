import type { PikafishResources, UciTransport } from './uci-transport';

const PIKAFISH_CLASS = 'com/pikafish/androidso/PikafishUtils';

export interface JavaReflectionBridge {
  callStaticMethod(
    className: string,
    methodName: string,
    methodSignature: string,
    ...parameters: unknown[]
  ): unknown;
}

export interface AndroidPikafishTransportOptions {
  /** Native output is polled because the JNI shim exposes a line queue. */
  readonly pollIntervalMs?: number;
}

interface JsbGlobal {
  readonly jsb?: {
    readonly reflection?: JavaReflectionBridge | null;
  };
}

function reflectionBridge(): JavaReflectionBridge | null {
  const runtime = globalThis as typeof globalThis & JsbGlobal;
  const bridge = runtime.jsb?.reflection;
  return bridge ?? null;
}

function call(
  bridge: JavaReflectionBridge,
  method: string,
  signature: string,
  ...args: unknown[]
): unknown {
  return bridge.callStaticMethod(PIKAFISH_CLASS, method, signature, ...args);
}

function cleanCommand(command: string): string {
  return command.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Android's UCI shim exposes start/stop/engineRun/getReply as JNI methods. It
 * queues one engine output line per getReply call, so this adapter polls at a
 * low frequency and presents the frozen UciTransport contract.
 */
export class AndroidReflectionUciTransport implements UciTransport {
  readonly pid: null = null;
  private readonly bridge: JavaReflectionBridge;
  private readonly lineListeners = new Set<(line: string) => void>();
  private readonly exitListeners = new Set<(error?: Error) => void>();
  private readonly pollIntervalMs: number;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private termination: Promise<void> | null = null;
  private active = true;
  private closeEmitted = false;

  constructor(
    bridge: JavaReflectionBridge,
    options: AndroidPikafishTransportOptions = {},
  ) {
    this.bridge = bridge;
    this.pollIntervalMs = Math.max(1, Math.floor(options.pollIntervalMs ?? 20));
    call(bridge, 'startEngine', '()V');
    this.pollTimer = setInterval(() => this.poll(), this.pollIntervalMs);
  }

  get running(): boolean {
    return this.active && !this.closeEmitted;
  }

  write(command: string): void {
    if (!this.running) {
      throw new Error('Android Pikafish transport is not running');
    }
    call(this.bridge, 'engineRun', '(Ljava/lang/String;)V', cleanCommand(command));
  }

  onLine(listener: (line: string) => void): () => void {
    this.lineListeners.add(listener);
    return () => this.lineListeners.delete(listener);
  }

  onExit(listener: (error?: Error) => void): () => void {
    this.exitListeners.add(listener);
    if (this.closeEmitted) {
      listener(new Error('Android Pikafish transport already closed'));
    }
    return () => this.exitListeners.delete(listener);
  }

  terminate(): Promise<void> {
    if (this.termination === null) {
      this.termination = this.terminateNow();
    }
    return this.termination;
  }

  private poll(): void {
    if (!this.running) {
      return;
    }
    try {
      // Drain the native queue so a burst of `info` lines cannot postpone the
      // terminal `bestmove` behind the next timer tick.
      for (let replyCount = 0; replyCount < 256; replyCount += 1) {
        const reply = call(this.bridge, 'getReply', '()Ljava/lang/String;');
        if (typeof reply !== 'string' || reply.length === 0) {
          return;
        }
        for (const line of reply.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (trimmed.length === 0) {
            continue;
          }
          for (const listener of Array.from(this.lineListeners)) {
            listener(trimmed);
          }
        }
      }
    } catch (error) {
      this.finish(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async terminateNow(): Promise<void> {
    if (this.closeEmitted) {
      return;
    }
    this.active = false;
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    try {
      call(this.bridge, 'engineRun', '(Ljava/lang/String;)V', 'stop');
      call(this.bridge, 'engineRun', '(Ljava/lang/String;)V', 'quit');
    } catch {
      // stopEngine below remains the authoritative cleanup path.
    }
    try {
      call(this.bridge, 'stopEngine', '()V');
      this.finish();
    } catch (error) {
      this.finish(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private finish(error?: Error): void {
    if (this.closeEmitted) {
      return;
    }
    this.closeEmitted = true;
    this.active = false;
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    for (const listener of Array.from(this.exitListeners)) {
      listener(error);
    }
    this.exitListeners.clear();
    this.lineListeners.clear();
  }
}

/**
 * Returns null outside the Cocos Android JSB runtime or when the ARM64 JNI
 * library/NNUE cannot be loaded. SimpleAi then keeps the deterministic fallback.
 */
export function loadAndroidPikafishResources(): PikafishResources | null {
  const bridge = reflectionBridge();
  if (bridge === null) {
    return null;
  }
  try {
    const evalFilePath = call(bridge, 'prepare', '()Ljava/lang/String;');
    if (typeof evalFilePath !== 'string' || evalFilePath.length === 0) {
      return null;
    }
    return {
      executablePath: 'libpikafishso.so',
      evalFilePath,
    };
  } catch {
    return null;
  }
}

export function createAndroidPikafishTransport(
  _resources: PikafishResources,
): UciTransport {
  const bridge = reflectionBridge();
  if (bridge === null) {
    throw new Error('Cocos Android Java reflection is unavailable');
  }
  return new AndroidReflectionUciTransport(bridge);
}
