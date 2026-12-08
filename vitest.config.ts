import { defineConfig } from 'vitest/config';

// client/tsconfig.json is checked in and self-contained (no editor-generated
// "extends" target), so a clean clone type-checks and tests without Cocos Creator.
// These esbuild options are still passed as a string so unit tests never depend on
// resolving a tsconfig file on disk.
const esbuildTsconfigRaw = JSON.stringify({
  compilerOptions: {
    target: 'ES2022',
    useDefineForClassFields: true,
    experimentalDecorators: true,
  },
});

export default defineConfig({
  esbuild: {
    tsconfigRaw: esbuildTsconfigRaw,
  },
  test: {
    environment: 'node',
    include: ['client/tests/**/*.test.ts', 'scripts/tests/**/*.test.mjs'],
    reporters: ['default'],
  },
});
