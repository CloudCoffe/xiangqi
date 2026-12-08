#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { BuildConfigError, getRepositoryBuildVersion } from './lib/build-version.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  const version = getRepositoryBuildVersion(repoRoot);
  console.log(JSON.stringify(version, null, 2));
} catch (error) {
  const code = error instanceof BuildConfigError ? error.code : 'VERSION_RESOLUTION_FAILED';
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[version:print] ERROR [${code}]: ${message}`);
  process.exitCode = 1;
}
