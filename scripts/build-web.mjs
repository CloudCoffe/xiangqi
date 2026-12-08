#!/usr/bin/env node
/**
 * Build the web-mobile target.
 *
 * Preferred path: run the Cocos Creator 3.8.8 CLI on client/ and emit the real
 * web-mobile build into client/build/web-mobile.
 *
 * Fallback (Creator not installed on this machine, or the CLI build failed):
 * emit a dependency-free static page at client/build/web-mobile/index.html.
 * That page uses only inline markup/CSS/JS, so it opens directly from file://.
 *
 * Use --strict to fail instead of falling back (used by CI/agents that must
 * prove a genuine Creator build).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findCreator, TARGET_VERSION } from './find-creator.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(repoRoot, 'client');
const outDir = path.join(clientDir, 'build', 'web-mobile');
const indexFile = path.join(outDir, 'index.html');
const strict = process.argv.includes('--strict');

function fallbackHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Xiangqi - P1 scaffold</title>
  <style>
    :root { color-scheme: light dark; }
    html, body { height: 100%; margin: 0; }
    body {
      display: grid;
      place-items: center;
      font-family: "Segoe UI", "Microsoft YaHei", system-ui, sans-serif;
      background: radial-gradient(circle at 50% 20%, #3a2a1d, #17110c 70%);
      color: #f3e6cf;
      text-align: center;
      padding: 24px;
      box-sizing: border-box;
    }
    main { max-width: 30rem; }
    .seal {
      width: 5rem; height: 5rem; margin: 0 auto 1.5rem;
      display: grid; place-items: center;
      border: 2px solid #c8452f; border-radius: 50%;
      color: #e35a42; font-size: 2.25rem; font-weight: 700;
    }
    h1 { margin: 0 0 .5rem; font-size: clamp(1.5rem, 4vw, 2.25rem); letter-spacing: .08em; }
    p { margin: .35rem 0; line-height: 1.6; color: #cbb79b; }
    code { color: #e8c98f; }
    #boot { margin-top: 1.25rem; font-size: .8rem; color: #8f7d66; }
  </style>
</head>
<body>
  <main>
    <div class="seal" aria-hidden="true">Qi</div>
    <h1>Xiangqi - P1 scaffold</h1>
    <p>Built for Cocos Creator ${TARGET_VERSION} / web-mobile.</p>
    <p>This is a dependency-free static placeholder emitted because Cocos Creator was not available on this machine. It exists only to prove the build output opens directly; it is not a genuine Creator export.</p>
    <p id="boot">scene: <code>Boot</code></p>
  </main>
  <script>
    document.getElementById('boot').setAttribute('data-ready', 'true');
  </script>
</body>
</html>
`;
}

function writeBuildInfo(generator, detail) {
  const info = {
    generator,
    target: 'web-mobile',
    cocosCreatorVersion: TARGET_VERSION,
    builtAt: new Date().toISOString(),
    detail,
  };
  writeFileSync(path.join(outDir, 'build-info.json'), `${JSON.stringify(info, null, 2)}\n`, 'utf8');
}

function tryCreatorBuild(executable) {
  console.log(`[build:web] Cocos Creator ${TARGET_VERSION} found: ${executable}`);
  console.log('[build:web] Running Creator CLI build (this can take several minutes)...');
  const args = [
    '--project', clientDir,
    '--build', 'platform=web-mobile;debug=false;md5Cache=false;sourceMaps=false',
  ];
  const result = spawnSync(executable, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    timeout: 20 * 60 * 1000,
    windowsHide: true,
  });
  if (result.error) {
    console.error(`[build:web] Creator CLI error: ${result.error.message}`);
  }
  if (typeof result.status === 'number' && result.status !== 0) {
    console.error(`[build:web] Creator CLI exited with code ${result.status}`);
  }
  if (!existsSync(indexFile)) {
    console.error('[build:web] Creator finished but client/build/web-mobile/index.html is missing.');
    return false;
  }
  return true;
}

const creator = findCreator();
let generator = null;

if (creator) {
  if (tryCreatorBuild(creator.executable)) {
    generator = 'cocos-creator';
  }
} else {
  console.warn(`[build:web] Cocos Creator ${TARGET_VERSION} was not found on this machine.`);
}

if (generator === null) {
  if (strict) {
    console.error('[build:web] --strict requested: refusing to emit the fallback page.');
    process.exitCode = 1;
    process.exit();
  }
  console.warn('[build:web] Falling back to a dependency-free static page (no Creator build).');
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(indexFile, fallbackHtml(), 'utf8');
  generator = 'fallback-static';
}

writeBuildInfo(generator, generator === 'fallback-static'
  ? 'Static placeholder page; Cocos Creator build was not available on this machine.'
  : 'Emitting from Cocos Creator CLI build.');

console.log(`[build:web] BUILD_MODE=${generator}`);
console.log(`[build:web] OK (${generator})`);
console.log(`[build:web] Output: ${path.relative(repoRoot, indexFile)}`);
