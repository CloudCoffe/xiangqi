/**
 * Transport boundary for a UCI engine process.
 *
 * The UCI adapter deliberately knows nothing about Node, Cocos or WASM. A host
 * can provide a child-process transport, a Web Worker transport or a test
 * double while the protocol code stays identical.
 */
export interface UciTransport {
  /** OS process id when the host exposes one; null for non-process transports. */
  readonly pid: number | null;
  readonly running: boolean;

  write(command: string): void;
  onLine(listener: (line: string) => void): () => void;
  onExit(listener: (error?: Error) => void): () => void;

  /**
   * Ask the engine to stop and wait until the host has reaped it. Implementations
   * must be idempotent and must eventually resolve even when the engine ignores
   * the UCI quit command.
   */
  terminate(): Promise<void>;
}

/** Resources needed to start a Pikafish UCI runtime. */
export interface PikafishResources {
  executablePath: string;
  /** Path passed through `setoption name EvalFile value ...`. */
  evalFilePath?: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string | undefined>;
}

export type PikafishResourceLoader =
  () => PikafishResources | null | Promise<PikafishResources | null>;

export type PikafishTransportFactory =
  (resources: PikafishResources) => UciTransport | Promise<UciTransport>;
