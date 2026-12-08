// Minimal ambient declarations for the dependency-free Node smoke harness.
// The workspace intentionally has no @types/node or bundled test runner; these
// cover only the globals the harness touches, so `types: []` still typechecks.
declare const __dirname: string;

declare module 'node:fs' {
  export function mkdirSync(target: string, options?: { recursive?: boolean }): void;
  export function writeFileSync(target: string, data: string, encoding: string): void;
  export function readFileSync(target: string, encoding: string): string;
}

declare module 'node:path' {
  export function resolve(...parts: string[]): string;
  export function join(...parts: string[]): string;
}

declare module 'node:crypto' {
  interface Hash {
    update(data: string, inputEncoding?: string): Hash;
    digest(encoding: 'hex'): string;
  }

  export function createHash(algorithm: string): Hash;
}

declare const process: {
  argv: string[];
  exitCode?: number;
  exit(code?: number): never;
  execPath: string;
  platform: string;
  env: Record<string, string | undefined>;
  pid: number;
  cwd(): string;
  kill(pid: number, signal?: string | number): boolean;
  stdout: { write(chunk: string): boolean };
  stderr: { write(chunk: string): boolean };
};
