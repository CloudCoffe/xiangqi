import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BuildConfigError, resolveBuildVersion } from '../lib/build-version.mjs';
import { executeBuild } from '../build-cocos.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const buildScript = path.join(repoRoot, 'scripts', 'build-cocos.mjs');

function runCli(args) {
  const env = { ...process.env, COCOS_CREATOR_PATH: '' };
  delete env.XQ_ANDROID_CHANNEL;
  return spawnSync(process.execPath, [buildScript, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env,
  });
}

describe('build command contracts', () => {
  it('fails the real Android command strictly when Cocos Creator is unavailable', () => {
    const result = runCli(['android', '--no-creator-discovery']);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/CREATOR_NOT_FOUND/);
    expect(result.stderr).toMatch(/Cocos Creator 3\.8\.8 was not found/);
    expect(result.stderr).toMatch(/production Android build requires Cocos Creator 3\.8\.8/);
  });

  it('fails the real web-mobile command strictly and points to the named fallback', () => {
    const result = runCli(['web-mobile', '--no-creator-discovery']);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/production web-mobile build requires Cocos Creator 3\.8\.8/);
    expect(result.stderr).toMatch(/npm run build:web:fallback/);
    expect(result.stderr).toMatch(/no output was generated/);
  });

  it('allows the fallback only when it is explicitly requested for web-mobile', () => {
    const tempRoot = mkdtempSync(path.join(tmpdir(), 'xq-p3-fallback-'));
    const version = resolveBuildVersion({
      packageVersion: '9.8.7',
      env: {},
      gitCommit: 'abcdef1234567890',
    });

    try {
      const result = executeBuild({
        repoRoot,
        buildRoot: tempRoot,
        target: 'web-mobile',
        creator: null,
        version,
        nonProductionFallback: true,
      });

      expect(result.mode).toBe('non-production-fallback');
      const index = readFileSync(path.join(tempRoot, 'web-mobile', 'index.html'), 'utf8');
      const metadata = JSON.parse(readFileSync(path.join(tempRoot, 'web-mobile', 'build-version.json'), 'utf8'));
      expect(index).toContain('NON-PRODUCTION PLACEHOLDER');
      expect(index).toContain('Xiangqi 9.8.7');
      expect(metadata).toEqual({
        schemaVersion: 1,
        target: 'web-mobile',
        generator: 'non-production-fallback',
        versionName: '9.8.7',
        versionCode: 9008007,
        buildId: '9.8.7+abcdef123456',
        commit: 'abcdef1234567890',
      });
    } finally {
      if (tempRoot.startsWith(tmpdir())) {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    }
  });

  it('does not write output when a strict build cannot find Creator', () => {
    const tempRoot = mkdtempSync(path.join(tmpdir(), 'xq-p3-strict-'));

    try {
      expect(() => executeBuild({
        repoRoot,
        buildRoot: tempRoot,
        target: 'android',
        creator: null,
      })).toThrow(/production Android build requires Cocos Creator 3\.8\.8/);
      expect(existsSync(path.join(tempRoot, 'android'))).toBe(false);
    } finally {
      if (tempRoot.startsWith(tmpdir())) {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    }
  });

  it('keeps channel-specific Android failure free of an output directory', () => {
    const tempRoot = mkdtempSync(path.join(tmpdir(), 'xq-f8-channel-strict-'));

    try {
      expect(() => executeBuild({
        repoRoot,
        buildRoot: tempRoot,
        target: 'android',
        channel: 'release',
        creator: null,
      })).toThrow(/production Android build requires Cocos Creator 3\.8\.8/);
      expect(existsSync(path.join(tempRoot, 'android-release'))).toBe(false);
    } finally {
      if (tempRoot.startsWith(tmpdir())) {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    }
  });

  it('does not permit the non-production fallback for Android', () => {
    expect(() => executeBuild({
      target: 'android',
      creator: null,
      nonProductionFallback: true,
    })).toThrow(BuildConfigError);
  });
});
