import type { PikafishResources, UciTransport } from './uci-transport';

declare const require: (id: string) => unknown;
declare const process: {
  env: Record<string, string | undefined>;
  execPath: string;
  cwd(): string;
};

interface NodeStreamLike {
  on(event: 'data', listener: (chunk: { toString(encoding?: string): string }) => void): void;
  on(event: 'error', listener: (error: Error) => void): void;
  write(data: string): void;
  end(data?: string): void;
}

interface NodeChildLike {
  readonly pid?: number;
  readonly stdin: NodeStreamLike;
  readonly stdout: NodeStreamLike;
  readonly stderr: NodeStreamLike;
  on(event: 'error', listener: (error: Error) => void): void;
  on(event: 'close', listener: (code: number | null, signal: string | null) => void): void;
  on(event: 'exit', listener: (code: number | null, signal: string | null) => void): void;
  kill(signal?: string): boolean;
}

interface ChildProcessModuleLike {
  spawn(
    executable: string,
    args: readonly string[],
    options: {
      cwd?: string;
      env?: Record<string, string | undefined>;
      stdio: readonly string[];
      windowsHide: boolean;
    },
  ): NodeChildLike;
}

export interface NodeUciTransportOptions {
  args?: readonly string[];
  cwd?: string;
  env?: Record<string, string | undefined>;
}

export interface NodePikafishResourceOptions {
  executablePath?: string;
  evalFilePath?: string;
  args?: readonly string[];
  cwd?: string;
  env?: Record<string, string | undefined>;
}

/**
 * Local child-process UCI transport. It is kept separate from the protocol
 * adapter so browser/Cocos builds can choose a Worker/WASM transport instead.
 * The constructor never invokes a shell and terminate() waits for the process
 * close event, which is the point at which Node has reaped it.
 */
export class NodeUciTransport implements UciTransport {
  readonly pid: number | null;
  private readonly child: NodeChildLike;
  private readonly lineListeners = new Set<(line: string) => void>();
  private readonly exitListeners = new Set<(error?: Error) => void>();
  private readonly closed: Promise<void>;
  private resolveClosed: (() => void) | null = null;
  private initializationError: Error | null = null;
  private termination: Promise<void> | null = null;
  private outputBuffer = '';
  private active = true;
  private closeEmitted = false;

  constructor(executablePath: string, options: NodeUciTransportOptions = {}) {
    const childProcess = require('child_process') as ChildProcessModuleLike;
    this.child = childProcess.spawn(executablePath, options.args ?? [], {
      cwd: options.cwd,
      env: options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.pid = typeof this.child.pid === 'number' ? this.child.pid : null;
    this.closed = new Promise<void>((resolve) => {
      this.resolveClosed = resolve;
    });

    this.child.stdout.on('data', (chunk) => this.consume(chunk.toString('utf8')));
    this.child.stderr.on('data', () => {
      // UCI's machine protocol is stdout; diagnostics on stderr are not moves.
    });
    this.child.stdin.on('error', () => {
      // EPIPE during deliberate termination is expected and not actionable.
    });
    this.child.stdout.on('error', () => {
      // The close/error events below own termination reporting.
    });
    this.child.stderr.on('error', () => {
      // The close/error events below own termination reporting.
    });
    this.child.on('exit', () => {
      this.active = false;
    });
    this.child.on('error', (error) => {
      this.initializationError = error;
      this.finish(error);
    });
    this.child.on('close', () => {
      this.finish(this.initializationError ?? undefined);
    });
  }

  get running(): boolean {
    return this.active && !this.closeEmitted;
  }

  write(command: string): void {
    if (!this.running) {
      throw new Error('UCI transport is not running');
    }
    this.child.stdin.write(command.replace(/[\r\n]+/g, ' ').trim() + '\n');
  }

  onLine(listener: (line: string) => void): () => void {
    this.lineListeners.add(listener);
    return () => this.lineListeners.delete(listener);
  }

  onExit(listener: (error?: Error) => void): () => void {
    this.exitListeners.add(listener);
    if (this.closeEmitted) {
      listener(this.initializationError ?? new Error('UCI transport already closed'));
    }
    return () => this.exitListeners.delete(listener);
  }

  async terminate(): Promise<void> {
    if (this.termination === null) {
      this.termination = this.terminateNow();
    }
    return this.termination;
  }

  /** Resolves after the child process is reaped, without asking it to quit. */
  whenClosed(): Promise<void> {
    return this.closed;
  }

  private async terminateNow(): Promise<void> {
    if (!this.closeEmitted) {
      if (this.running) {
        try {
          this.child.stdin.end('quit\n');
        } catch {
          // The process may already be closing.
        }
        try {
          this.child.kill();
        } catch {
          // The close/error event remains the authoritative completion signal.
        }
      }
      const forceTimer = setTimeout(() => {
        if (!this.closeEmitted) {
          try {
            this.child.kill('SIGKILL');
          } catch {
            // Already gone.
          }
        }
      }, 250);
      await this.closed;
      clearTimeout(forceTimer);
    }
  }

  private consume(chunk: string): void {
    this.outputBuffer += chunk;
    let newline = this.outputBuffer.indexOf('\n');
    while (newline >= 0) {
      const line = this.outputBuffer.slice(0, newline).replace(/\r$/, '');
      this.outputBuffer = this.outputBuffer.slice(newline + 1);
      if (line.length > 0) {
        for (const listener of Array.from(this.lineListeners)) {
          listener(line);
        }
      }
      newline = this.outputBuffer.indexOf('\n');
    }
  }

  private finish(error?: Error): void {
    if (this.closeEmitted) {
      return;
    }
    this.closeEmitted = true;
    this.active = false;
    if (this.outputBuffer.length > 0) {
      const tail = this.outputBuffer;
      this.outputBuffer = '';
      for (const listener of Array.from(this.lineListeners)) {
        listener(tail);
      }
    }
    this.lineListeners.clear();
    for (const listener of Array.from(this.exitListeners)) {
      listener(error);
    }
    this.exitListeners.clear();
    this.resolveClosed?.();
    this.resolveClosed = null;
  }
}

/**
 * Resolve local Pikafish resources without touching the network. Missing
 * executable or a missing explicitly configured NNUE file means "unavailable"
 * so SimpleAi can use its random legal fallback.
 */
export function loadNodePikafishResources(
  options: NodePikafishResourceOptions = {},
): PikafishResources | null {
  const env = options.env ?? process.env;
  const path = require('path') as { resolve(value: string): string };
  const fs = require('fs') as { existsSync(value: string): boolean };
  const configuredExecutable = options.executablePath ?? env.PIKAFISH_PATH;
  if (configuredExecutable === undefined || configuredExecutable.trim().length === 0) {
    return null;
  }
  const executablePath = path.resolve(configuredExecutable);
  if (!fs.existsSync(executablePath)) {
    return null;
  }

  const configuredEval = options.evalFilePath ?? env.PIKAFISH_EVAL_FILE;
  const evalFilePath = configuredEval !== undefined && configuredEval.trim().length > 0
    ? path.resolve(configuredEval)
    : undefined;
  if (evalFilePath !== undefined && !fs.existsSync(evalFilePath)) {
    return null;
  }

  return {
    executablePath,
    evalFilePath,
    args: options.args === undefined ? undefined : Array.from(options.args),
    cwd: options.cwd ?? process.cwd(),
    env: options.env ?? process.env,
  };
}

export function createNodePikafishTransport(resources: PikafishResources): UciTransport {
  return new NodeUciTransport(resources.executablePath, {
    args: resources.args,
    cwd: resources.cwd,
    env: resources.env,
  });
}


