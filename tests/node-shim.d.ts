// Minimal ambient declarations for the dependency-free Node smoke harness.
// The workspace intentionally has no @types/node or bundled test runner; these
// cover only the globals the harness touches, so `types: []` still typechecks.
declare const __dirname: string;

declare const require: (id: string) => any;

declare const process: {
  argv: string[];
  exitCode?: number;
  exit(code?: number): never;
  stdout: { write(chunk: string): boolean };
  stderr: { write(chunk: string): boolean };
};