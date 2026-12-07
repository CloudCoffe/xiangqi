import { defineConfig } from 'vitest/config';

// Cocos Creator's client/tsconfig.json extends a file that only exists after the
// editor first opens the project (client/temp/tsconfig.cocos.json). Vite's esbuild
// integration would otherwise try to resolve that missing "extends" target when
// transforming the unit-test sources. Passing tsconfigRaw as a *string* makes
// esbuild use these standalone options and skip tsconfig file resolution.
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
    include: ['client/tests/**/*.test.ts'],
    reporters: ['default'],
  },
});
