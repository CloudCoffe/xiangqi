import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseArgs } from '../build-cocos.mjs';
import {
  applyAndroidBuildProfile,
  assertAndroidCreatorInputs,
  inspectAndroidCreatorInputs,
  loadAndroidChannelConfig,
  loadAndroidProfileScaffold,
  resolveAndroidChannel,
  validateAndroidChannelConfig,
  validateExportedAndroidBuildProfile,
} from '../lib/android-packaging.mjs';
import { BuildConfigError, createCocosBuildConfig, resolveBuildVersion } from '../lib/build-version.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const validatorScript = path.join(repoRoot, 'scripts', 'validate-android-config.mjs');

function expectCode(action, code) {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(BuildConfigError);
    expect(error.code).toBe(code);
    return;
  }
  throw new Error(`Expected ${code}`);
}

describe('Android channel packaging inputs', () => {
  it('resolves the default and explicitly selected channels deterministically', () => {
    const config = loadAndroidChannelConfig(repoRoot);
    const dev = resolveAndroidChannel(config, { env: {} });
    const release = resolveAndroidChannel(config, { env: { XQ_ANDROID_CHANNEL: 'release' } });
    const explicit = resolveAndroidChannel(config, { channel: 'dev', env: { XQ_ANDROID_CHANNEL: 'release' } });

    expect(config.versionPolicy).toBe('shared-p3');
    expect(dev).toMatchObject({ id: 'dev', outputName: 'android', source: 'defaultChannel' });
    expect(release).toMatchObject({ id: 'release', outputName: 'android-release', source: 'XQ_ANDROID_CHANNEL' });
    expect(explicit).toMatchObject({ id: 'dev', source: 'argument' });
    expect(dev.packageName).toBe(release.packageName);
  });

  it('reuses P3 version injection for every Android channel', () => {
    const config = loadAndroidChannelConfig(repoRoot);
    const version = resolveBuildVersion({
      packageVersion: '1.2.3',
      env: { XQ_VERSION_CODE: '1234567', XQ_BUILD_SHA: 'abcdef1234567890' },
    });
    const dev = resolveAndroidChannel(config, { channel: 'dev', env: {} });
    const release = resolveAndroidChannel(config, { channel: 'release', env: {} });
    const devConfig = createCocosBuildConfig('android', version, { androidChannel: dev });
    const releaseConfig = createCocosBuildConfig('android', version, { androidChannel: release });
    const webConfig = createCocosBuildConfig('web-mobile', version, { androidChannel: release });

    expect(devConfig.outputName).toBe('android');
    expect(releaseConfig.outputName).toBe('android-release');
    expect(devConfig.packages.android).toMatchObject({
      packageName: 'com.cloudcoffe.xiangqi',
      versionName: '1.2.3',
      versionCode: 1234567,
      apiLevel: 35,
      appABIs: ['x86_64'],
      appBundle: false,
      useDebugKeystore: true,
      orientation: { portrait: true },
    });
    expect(releaseConfig.packages.android).toMatchObject({
      packageName: 'com.cloudcoffe.xiangqi',
      versionName: '1.2.3',
      versionCode: 1234567,
      apiLevel: 35,
      appABIs: ['arm64-v8a', 'armeabi-v7a'],
      appBundle: true,
      useDebugKeystore: false,
      orientation: { portrait: true },
    });
    expect(webConfig).not.toHaveProperty('packages');
    expect(webConfig.outputName).toBe('web-mobile');
  });

  it('rejects channel drift, unsafe output collisions, secrets, and unknown channels', () => {
    const base = loadAndroidChannelConfig(repoRoot);
    expectCode(() => resolveAndroidChannel(base, { channel: 'missing', env: {} }), 'ANDROID_CHANNEL_UNKNOWN');
    expectCode(() => validateAndroidChannelConfig({
      schemaVersion: 1,
      creatorVersion: '3.8.8',
      versionPolicy: 'shared-p3',
      defaultChannel: 'dev',
      channels: {
        dev: {
          displayName: 'Dev',
          packageName: 'com.example.other',
          outputName: 'android',
        },
      },
    }), 'ANDROID_CHANNEL_PACKAGE_DRIFT');
    expectCode(() => validateAndroidChannelConfig({
      schemaVersion: 1,
      creatorVersion: '3.8.8',
      versionPolicy: 'shared-p3',
      defaultChannel: 'one',
      channels: {
        one: {
          displayName: 'One',
          packageName: 'com.cloudcoffe.xiangqi',
          outputName: 'same',
          apiLevel: 35,
          appABIs: ['arm64-v8a'],
          appBundle: true,
          signingMode: 'release-external',
          orientation: { landscapeRight: false, landscapeLeft: false, portrait: true, upsideDown: false },
        },
        two: {
          displayName: 'Two',
          packageName: 'com.cloudcoffe.xiangqi',
          outputName: 'same',
          apiLevel: 35,
          appABIs: ['arm64-v8a'],
          appBundle: true,
          signingMode: 'release-external',
          orientation: { landscapeRight: false, landscapeLeft: false, portrait: true, upsideDown: false },
        },
      },
    }), 'ANDROID_CHANNEL_OUTPUT_COLLISION');
    expectCode(() => validateAndroidChannelConfig({
      schemaVersion: 1,
      creatorVersion: '3.8.8',
      versionPolicy: 'shared-p3',
      defaultChannel: 'dev',
      keystorePassword: 'do-not-store-this',
      channels: {},
    }), 'ANDROID_CHANNEL_SECRET_FIELD');
  });

  it('validates an exported Android profile against the selected P3 version', () => {
    const config = loadAndroidChannelConfig(repoRoot);
    const channel = resolveAndroidChannel(config, { channel: 'release', env: {} });
    const version = resolveBuildVersion({ packageVersion: '2.10.3', env: {} });
    const profile = {
      platform: 'android',
      packages: {
        android: {
          packageName: channel.packageName,
          versionName: version.versionName,
          versionCode: version.versionCode,
          orientation: { portrait: true },
        },
      },
    };

    expect(validateExportedAndroidBuildProfile(profile, channel, version)).toBe(profile);
    const creatorProfile = {
      builder: {
        options: {
          android: {
            packageName: channel.packageName,
            versionName: version.versionName,
            versionCode: version.versionCode,
            apiLevel: 35,
            appABIs: [...channel.appABIs],
            appBundle: channel.appBundle,
            useDebugKeystore: false,
            orientation: channel.orientation,
          },
        },
      },
    };
    expect(validateExportedAndroidBuildProfile(creatorProfile, channel, version)).toBe(creatorProfile);
    expectCode(() => validateExportedAndroidBuildProfile({
      ...profile,
      packages: { android: { ...profile.packages.android, versionCode: 999 } },
    }, channel, version), 'ANDROID_BUILD_PROFILE_VERSION_MISMATCH');
    expectCode(() => validateExportedAndroidBuildProfile({
      ...profile,
      packages: { android: { ...profile.packages.android, appABIs: ['x86_64'] } },
    }, channel, version), 'ANDROID_BUILD_PROFILE_ABI_MISMATCH');

    const buildConfig = createCocosBuildConfig('android', version, { androidChannel: channel });
    const merged = applyAndroidBuildProfile({
      ...profile,
      taskId: 'volatile-task-id',
      taskName: 'volatile-task-name',
    }, buildConfig, channel, version);
    expect(merged).not.toHaveProperty('taskId');
    expect(merged).not.toHaveProperty('taskName');
    expect(merged.outputName).toBe('android-release');
    expect(merged.packages.android).toMatchObject({
      packageName: channel.packageName,
      versionName: version.versionName,
      versionCode: version.versionCode,
      orientation: { portrait: true },
    });
  });

  it('reports exact Creator-generated inputs without writing an artifact', () => {
    const config = loadAndroidChannelConfig(repoRoot);
    const channel = resolveAndroidChannel(config, { channel: 'dev', env: {} });
    const scaffold = loadAndroidProfileScaffold(repoRoot);
    const tempRoot = mkdtempSync(path.join(tmpdir(), 'xq-f8-inputs-'));

    try {
      const report = inspectAndroidCreatorInputs(tempRoot, scaffold, channel, { env: {} });
      expect(report.missing.length).toBeGreaterThanOrEqual(5);
      expect(report.profilePath).toBe(path.join(tempRoot, 'client/profiles/v2/packages/android.json'));
      expectCode(() => assertAndroidCreatorInputs(tempRoot, scaffold, channel, { env: {} }), 'ANDROID_CREATOR_INPUTS_MISSING');

      const fakeRoot = path.join(tempRoot, 'client/build/android');
      const fakeProject = path.join(fakeRoot, 'proj');
      const fakeNative = path.join(tempRoot, 'client/native/engine/android/app');
      const profileDir = path.join(tempRoot, 'client/profiles/v2/packages');
      mkdirSync(path.join(fakeProject, 'gradle/wrapper'), { recursive: true });
      mkdirSync(path.join(tempRoot, 'client/native/engine/common'), { recursive: true });
      mkdirSync(fakeNative, { recursive: true });
      mkdirSync(profileDir, { recursive: true });
      writeFileSync(path.join(fakeRoot, 'proj/gradle.properties'), 'org.gradle.jvmargs=-Xmx2048m\n', 'utf8');
      writeFileSync(path.join(fakeRoot, 'proj/settings.gradle'), 'include \':app\'\n', 'utf8');
      writeFileSync(path.join(fakeRoot, 'proj/gradle/wrapper/gradle-wrapper.properties'), 'distributionUrl=https://example.invalid/gradle.zip\n', 'utf8');
      writeFileSync(path.join(fakeNative, 'build.gradle'), '// test fixture\n', 'utf8');
      writeFileSync(path.join(fakeNative, 'AndroidManifest.xml'), '<manifest />\n', 'utf8');
      writeFileSync(path.join(profileDir, 'android.json'), JSON.stringify({
        builder: { options: { android: { packageName: channel.packageName, appABIs: channel.appABIs } } },
      }), 'utf8');
      const complete = assertAndroidCreatorInputs(tempRoot, scaffold, channel, { env: {} });
      expect(complete.missing).toEqual([]);
      expect(readFileSync(path.join(fakeNative, 'AndroidManifest.xml'), 'utf8')).toContain('<manifest');
    } finally {
      if (tempRoot.startsWith(tmpdir())) {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    }
  });

  it('keeps channel selection Android-only in the build CLI parser', () => {
    expect(parseArgs(['android', '--channel', 'release'])).toMatchObject({ target: 'android', channel: 'release' });
    expectCode(() => parseArgs(['web-mobile', '--channel', 'release']), 'INVALID_ANDROID_CHANNEL');
  });

  it('keeps the required-input CLI gate consistent with discovered Creator inputs', () => {
    const env = { ...process.env };
    delete env.XQ_ANDROID_CHANNEL;
    delete env.XQ_ANDROID_BUILD_PROFILE;
    const staticResult = spawnSync(process.execPath, [validatorScript, '--json', '--channel', 'release'], {
      cwd: repoRoot,
      encoding: 'utf8',
      env,
    });
    expect(staticResult.status).toBe(0);
    const report = JSON.parse(staticResult.stdout);
    expect(report).toMatchObject({
      ok: true,
      channel: { id: 'release', outputName: 'android-release' },
      artifactProduced: false,
    });
    expect(report.creatorInputs.missing.length).toBeGreaterThan(0);

    const requiredResult = spawnSync(process.execPath, [validatorScript, '--require-creator-inputs', '--json'], {
      cwd: repoRoot,
      encoding: 'utf8',
      env,
    });
    if (report.creatorInputs.missing.length === 0) {
      expect(requiredResult.status).toBe(0);
      const requiredReport = JSON.parse(requiredResult.stdout);
      expect(requiredReport.profilePresent).toBe(true);
      expect(requiredReport.creatorInputs.missing).toEqual([]);
    } else {
      expect(requiredResult.status).not.toBe(0);
      expect(requiredResult.stderr).toContain('ANDROID_CREATOR_INPUTS_MISSING');
    }
  });
});
