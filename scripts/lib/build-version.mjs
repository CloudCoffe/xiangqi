import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

export const TARGET_VERSION = '3.8.8';
export const DEFAULT_ANDROID_PACKAGE = 'com.cloudcoffe.xiangqi';
export const MAX_ANDROID_VERSION_CODE = 2100000000;

const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/i;

export const BUILD_TARGETS = Object.freeze({
  'web-mobile': Object.freeze({
    key: 'web-mobile',
    displayName: 'web-mobile',
    cocosPlatform: 'web-mobile',
    outputName: 'web-mobile',
    outputKind: 'web',
  }),
  android: Object.freeze({
    key: 'android',
    displayName: 'Android',
    cocosPlatform: 'android',
    outputName: 'android',
    outputKind: 'native',
  }),
});

export class BuildConfigError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'BuildConfigError';
    this.code = code;
    Object.assign(this, details);
  }
}

export function resolveBuildTarget(value) {
  if (typeof value !== 'string' || !Object.hasOwn(BUILD_TARGETS, value)) {
    throw new BuildConfigError(
      `Unsupported build target "${String(value)}". Expected one of: ${Object.keys(BUILD_TARGETS).join(', ')}.`,
      'INVALID_BUILD_TARGET',
    );
  }
  return BUILD_TARGETS[value];
}

function parseSemver(versionName) {
  const normalized = String(versionName ?? '').trim();
  const match = SEMVER_PATTERN.exec(normalized);
  if (!match) {
    throw new BuildConfigError(
      `XQ_VERSION_NAME/package version must be a SemVer value such as 0.1.0, received "${normalized}".`,
      'INVALID_VERSION_NAME',
    );
  }
  return {
    normalized,
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

export function deriveAndroidVersionCode(versionName) {
  const { major, minor, patch } = parseSemver(versionName);
  if (minor > 999 || patch > 999) {
    throw new BuildConfigError(
      'Android version-code derivation reserves three decimal digits each for minor and patch; minor and patch must be <= 999. Set XQ_VERSION_CODE explicitly for larger values.',
      'VERSION_CODE_OVERFLOW',
    );
  }

  const versionCode = major * 1000000 + minor * 1000 + patch;
  if (!Number.isSafeInteger(versionCode) || versionCode <= 0 || versionCode > MAX_ANDROID_VERSION_CODE) {
    throw new BuildConfigError(
      `Derived Android versionCode ${versionCode} is outside the valid range 1..${MAX_ANDROID_VERSION_CODE}. Set XQ_VERSION_CODE explicitly.`,
      'VERSION_CODE_OVERFLOW',
    );
  }
  return versionCode;
}

function resolveVersionCode(env, versionName) {
  const raw = env.XQ_VERSION_CODE;
  if (raw === undefined) {
    return { versionCode: deriveAndroidVersionCode(versionName), versionCodeSource: 'derived-from-version-name' };
  }

  const text = String(raw).trim();
  if (!/^[1-9]\d*$/.test(text)) {
    throw new BuildConfigError(
      `XQ_VERSION_CODE must be a positive decimal integer, received "${text}".`,
      'INVALID_VERSION_CODE',
    );
  }
  const versionCode = Number(text);
  if (!Number.isSafeInteger(versionCode) || versionCode > MAX_ANDROID_VERSION_CODE) {
    throw new BuildConfigError(
      `XQ_VERSION_CODE must be <= ${MAX_ANDROID_VERSION_CODE}, received "${text}".`,
      'INVALID_VERSION_CODE',
    );
  }
  return { versionCode, versionCodeSource: 'XQ_VERSION_CODE' };
}

function normalizeCommit(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const commit = String(value).trim().toLowerCase();
  if (!COMMIT_PATTERN.test(commit)) {
    throw new BuildConfigError(
      `Build commit identifiers must be 7..40 hexadecimal characters, received "${commit}".`,
      'INVALID_BUILD_COMMIT',
    );
  }
  return commit;
}

export function resolveBuildVersion({ packageVersion, env = process.env, gitCommit = null }) {
  if (packageVersion === undefined || packageVersion === null || String(packageVersion).trim() === '') {
    throw new BuildConfigError('package.json must declare a non-empty version.', 'MISSING_PACKAGE_VERSION');
  }

  const versionName = String(env.XQ_VERSION_NAME ?? packageVersion).trim();
  parseSemver(versionName);
  const { versionCode, versionCodeSource } = resolveVersionCode(env, versionName);
  const commit = normalizeCommit(env.XQ_BUILD_SHA ?? env.GITHUB_SHA ?? env.CI_COMMIT_SHA ?? gitCommit);
  const buildId = commit ? `${versionName}+${commit.slice(0, 12)}` : versionName;

  return Object.freeze({
    versionName,
    versionCode,
    versionCodeSource,
    versionNameSource: env.XQ_VERSION_NAME === undefined ? 'package.json' : 'XQ_VERSION_NAME',
    commit,
    buildId,
  });
}

export function readPackageVersion(repoRoot) {
  const packagePath = path.join(repoRoot, 'package.json');
  const parsed = JSON.parse(readFileSync(packagePath, 'utf8'));
  if (typeof parsed.version !== 'string' || parsed.version.trim() === '') {
    throw new BuildConfigError(`No version field found in ${packagePath}.`, 'MISSING_PACKAGE_VERSION');
  }
  return parsed.version;
}

export function readGitCommit(repoRoot) {
  try {
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return normalizeCommit(commit);
  } catch {
    return null;
  }
}

export function getRepositoryBuildVersion(repoRoot, options = {}) {
  return resolveBuildVersion({
    packageVersion: options.packageVersion ?? readPackageVersion(repoRoot),
    env: options.env ?? process.env,
    gitCommit: options.gitCommit === undefined ? readGitCommit(repoRoot) : options.gitCommit,
  });
}

export function createCocosBuildConfig(targetValue, version, options = {}) {
  const target = resolveBuildTarget(typeof targetValue === 'string' ? targetValue : targetValue.key);
  const androidChannel = target.key === 'android' ? options.androidChannel ?? null : null;
  const common = {
    platform: target.cocosPlatform,
    buildPath: 'project://build',
    outputName: androidChannel?.outputName ?? target.outputName,
    name: `Xiangqi ${version.versionName}`,
    debug: false,
    md5Cache: false,
    sourceMaps: false,
  };

  if (target.key === 'web-mobile') {
    return common;
  }

  const android = {
    packageName: androidChannel?.packageName ?? DEFAULT_ANDROID_PACKAGE,
    versionName: version.versionName,
    versionCode: version.versionCode,
    apiLevel: androidChannel?.apiLevel ?? 35,
    appABIs: androidChannel?.appABIs ?? ['arm64-v8a'],
    appBundle: androidChannel?.appBundle ?? false,
    useDebugKeystore: androidChannel?.signingMode === 'debug',
    orientation: androidChannel?.orientation ?? {
      landscapeRight: false,
      landscapeLeft: false,
      portrait: true,
      upsideDown: false,
    },
  };
  for (const key of ['sdkPath', 'ndkPath', 'javaHome', 'javaPath']) {
    const value = options.androidToolchain?.[key];
    if (typeof value === 'string' && value.trim() !== '') android[key] = value;
  }
  return {
    ...common,
    packages: { android },
  };
}
