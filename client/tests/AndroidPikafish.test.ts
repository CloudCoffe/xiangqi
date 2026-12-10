import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AndroidReflectionUciTransport,
  loadAndroidPikafishResources,
  type JavaReflectionBridge,
} from '../assets/scripts/ai/android-pikafish';
import { PikafishEngine } from '../assets/scripts/ai/pikafish-engine';

interface ReflectionCall {
  readonly className: string;
  readonly methodName: string;
  readonly methodSignature: string;
  readonly parameters: readonly unknown[];
}

class FakeReflectionBridge implements JavaReflectionBridge {
  readonly calls: ReflectionCall[] = [];
  replies: string[] = [];
  preparePath = '/data/user/0/com.cloudcoffe.xiangqi/files/pikafish.nnue';
  prepareError: Error | null = null;

  callStaticMethod(
    className: string,
    methodName: string,
    methodSignature: string,
    ...parameters: unknown[]
  ): unknown {
    this.calls.push({ className, methodName, methodSignature, parameters });
    if (methodName === 'prepare') {
      if (this.prepareError !== null) {
        throw this.prepareError;
      }
      return this.preparePath;
    }
    if (methodName === 'getReply') {
      return this.replies.shift() ?? '';
    }
    return undefined;
  }
}

class AutoRespondingReflectionBridge extends FakeReflectionBridge {
  override callStaticMethod(
    className: string,
    methodName: string,
    methodSignature: string,
    ...parameters: unknown[]
  ): unknown {
    const result = super.callStaticMethod(className, methodName, methodSignature, ...parameters);
    if (methodName === 'engineRun') {
      const command = String(parameters[0] ?? '');
      if (command === 'uci') {
        this.replies.push('uciok');
      } else if (command === 'isready') {
        this.replies.push('readyok');
      } else if (command.startsWith('go ')) {
        this.replies.push('bestmove h2e2');
      }
    }
    return result;
  }
}

function installReflection(bridge: JavaReflectionBridge | null): void {
  (globalThis as unknown as { jsb: { reflection: JavaReflectionBridge | null } }).jsb = {
    reflection: bridge,
  };
}

describe('Android Pikafish JNI bridge', () => {
  afterEach(() => {
    delete (globalThis as { jsb?: unknown }).jsb;
    vi.restoreAllMocks();
  });

  it('reports unavailable outside Cocos Android without invoking a transport', () => {
    expect(loadAndroidPikafishResources()).toBeNull();
  });

  it('loads resources from the prepared NNUE path and falls back on prepare errors', () => {
    const bridge = new FakeReflectionBridge();
    installReflection(bridge);

    expect(loadAndroidPikafishResources()).toEqual({
      executablePath: 'libpikafishso.so',
      evalFilePath: bridge.preparePath,
    });
    expect(bridge.calls.at(-1)).toMatchObject({
      className: 'com/pikafish/androidso/PikafishUtils',
      methodName: 'prepare',
      methodSignature: '()Ljava/lang/String;',
    });

    bridge.prepareError = new Error('UnsatisfiedLinkError');
    expect(loadAndroidPikafishResources()).toBeNull();
  });

  it('bridges UCI commands, queued native output, and deterministic shutdown', async () => {
    const bridge = new FakeReflectionBridge();
    bridge.replies = ['uciok\r\nreadyok', 'bestmove h2e2'];
    const transport = new AndroidReflectionUciTransport(bridge, { pollIntervalMs: 5 });
    const lines: string[] = [];
    const exit = vi.fn();
    transport.onLine((line) => lines.push(line));
    transport.onExit(exit);

    transport.write('position fen test\n');
    transport.write('go movetime 300');
    await vi.waitFor(() => {
      expect(lines).toContain('uciok');
      expect(lines).toContain('readyok');
      expect(lines).toContain('bestmove h2e2');
    }, { timeout: 500, interval: 5 });

    await transport.terminate();
    expect(transport.running).toBe(false);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(bridge.calls.filter((entry) => entry.methodName === 'engineRun').map(
      (entry) => entry.parameters[0],
    )).toEqual(expect.arrayContaining([
      'position fen test',
      'go movetime 300',
      'stop',
      'quit',
    ]));
    expect(bridge.calls.some((entry) => entry.methodName === 'stopEngine')).toBe(true);
  });

  it('completes the existing PikafishEngine UCI handshake and search', async () => {
    const bridge = new AutoRespondingReflectionBridge();
    const engine = new PikafishEngine({
      loadResources: () => ({
        executablePath: 'libpikafishso.so',
        evalFilePath: bridge.preparePath,
      }),
      createTransport: () => new AndroidReflectionUciTransport(bridge, { pollIntervalMs: 5 }),
      startupTimeoutMs: 1_000,
    });

    expect(await engine.bestMove(
      'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1',
      300,
      undefined,
      1,
    )).toBe('h2e2');

    engine.dispose();
    await engine.whenClosed();
    expect(bridge.calls.some((entry) => entry.methodName === 'stopEngine')).toBe(true);
  });
});
