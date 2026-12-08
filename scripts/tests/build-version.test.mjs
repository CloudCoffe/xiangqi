import { describe, expect, it } from 'vitest';

import {
  BuildConfigError,
  createCocosBuildConfig,
  deriveAndroidVersionCode,
  resolveBuildVersion,
} from '../lib/build-version.mjs';

describe('build version resolution', () => {
  it('derives a deterministic Android version from package.json semantics', () => {
    const version = resolveBuildVersion({
      packageVersion: '0.1.0',
      env: {},
      gitCommit: 'abcdef1234567890',
    });

    expect(version).toEqual({
      versionName: '0.1.0',
      versionCode: 1000,
      versionCodeSource: 'derived-from-version-name',
      versionNameSource: 'package.json',
      commit: 'abcdef1234567890',
      buildId: '0.1.0+abcdef123456',
    });
  });

  it('supports explicit CI version-name and version-code injection', () => {
    const version = resolveBuildVersion({
      packageVersion: '0.1.0',
      env: {
        XQ_VERSION_NAME: '2.10.3-beta.1',
        XQ_VERSION_CODE: '2001003',
        XQ_BUILD_SHA: 'ABCDEF1234567890',
      },
      gitCommit: null,
    });

    expect(version.versionName).toBe('2.10.3-beta.1');
    expect(version.versionCode).toBe(2001003);
    expect(version.versionCodeSource).toBe('XQ_VERSION_CODE');
    expect(version.versionNameSource).toBe('XQ_VERSION_NAME');
    expect(version.buildId).toBe('2.10.3-beta.1+abcdef123456');
  });

  it('rejects invalid or overflowing version input', () => {
    expect(() => deriveAndroidVersionCode('1.1000.0')).toThrow(BuildConfigError);
    expect(() => resolveBuildVersion({
      packageVersion: '0.1.0',
      env: { XQ_VERSION_CODE: '0' },
    })).toThrow(/positive decimal integer/);
    expect(() => resolveBuildVersion({
      packageVersion: 'not-semver',
      env: {},
    })).toThrow(/SemVer/);
  });

  it('builds web-mobile and Android configs with the same injected version', () => {
    const version = resolveBuildVersion({
      packageVersion: '1.2.3',
      env: {},
      gitCommit: '1234567',
    });

    const web = createCocosBuildConfig('web-mobile', version);
    const android = createCocosBuildConfig('android', version);

    expect(web.platform).toBe('web-mobile');
    expect(web.name).toBe('Xiangqi 1.2.3');
    expect(android.platform).toBe('android');
    expect(android.packages.android).toEqual({
      packageName: 'com.cloudcoffe.xiangqi',
      versionName: '1.2.3',
      versionCode: 1002003,
      apiLevel: 35,
      appABIs: ['arm64-v8a'],
      appBundle: false,
      useDebugKeystore: false,
      orientation: {
        landscapeRight: false,
        landscapeLeft: false,
        portrait: true,
        upsideDown: false,
      },
    });
    expect(createCocosBuildConfig('android', version)).toEqual(android);
    expect(JSON.stringify(android)).not.toMatch(/builtAt|timestamp/);
  });
});
