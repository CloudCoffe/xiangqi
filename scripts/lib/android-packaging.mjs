import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  BuildConfigError,
  DEFAULT_ANDROID_PACKAGE,
  TARGET_VERSION,
} from './build-version.mjs';

export const ANDROID_CHANNEL_CONFIG_PATH = 'client/config/android-channels.json';
export const ANDROID_PROFILE_SCAFFOLD_PATH = 'client/config/android-build-profile.scaffold.json';

const CHANNEL_ID_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
const PACKAGE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const OUTPUT_NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const SECRET_KEY_PATTERN = /(password|passwd|secret|token|keystore)/i;
const ANDROID_APP_ABIS = new Set(['armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64']);
const ANDROID_SIGNING_MODES = new Set(['debug', 'release-external']);

export class AndroidPackagingError extends BuildConfigError {
  constructor(message, code, details = {}) {
    super(message, code, details);
    this.name = 'AndroidPackagingError';
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readJson(filePath, missingCode, label) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      throw new AndroidPackagingError(`${label} is missing: ${filePath}`, missingCode, { path: filePath });
    }
    throw new AndroidPackagingError(
      `${label} is not valid JSON: ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
      missingCode.replace(/_MISSING$/, '_INVALID'),
      { path: filePath },
    );
  }
}

function assertNoSecretFields(value, location = 'android channel config') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoSecretFields(item, `${location}[${index}]`));
    return;
  }
  if (!isPlainObject(value)) return;
  for (const [key, nested] of Object.entries(value)) {
    if (SECRET_KEY_PATTERN.test(key)) {
      throw new AndroidPackagingError(
        `${location}.${key} looks like credential material. Keep signing credentials outside the repository and pass them through the build environment.`,
        'ANDROID_CHANNEL_SECRET_FIELD',
        { field: `${location}.${key}` },
      );
    }
    assertNoSecretFields(nested, `${location}.${key}`);
  }
}

function requireString(value, field, pattern, code) {
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new AndroidPackagingError(
      `${field} has an invalid value. Expected ${pattern}.`,
      code,
      { field, value },
    );
  }
  return value;
}

function assertUniqueOutputNames(channels) {
  const owners = new Map();
  for (const [id, channel] of Object.entries(channels)) {
    const existing = owners.get(channel.outputName);
    if (existing !== undefined) {
      throw new AndroidPackagingError(
        `Android channels "${existing}" and "${id}" both use outputName "${channel.outputName}".`,
        'ANDROID_CHANNEL_OUTPUT_COLLISION',
        { outputName: channel.outputName, channels: [existing, id] },
      );
    }
    owners.set(channel.outputName, id);
  }
}

export function validateAndroidChannelConfig(config, { filePath = ANDROID_CHANNEL_CONFIG_PATH } = {}) {
  if (!isPlainObject(config)) {
    throw new AndroidPackagingError('Android channel config must be a JSON object.', 'ANDROID_CHANNEL_CONFIG_INVALID');
  }
  assertNoSecretFields(config);
  if (config.schemaVersion !== 1) {
    throw new AndroidPackagingError('Android channel config schemaVersion must be 1.', 'ANDROID_CHANNEL_CONFIG_INVALID');
  }
  if (config.creatorVersion !== TARGET_VERSION) {
    throw new AndroidPackagingError(
      `Android channel config targets Cocos Creator ${String(config.creatorVersion)}; this repository requires ${TARGET_VERSION}.`,
      'ANDROID_CHANNEL_CREATOR_VERSION_MISMATCH',
    );
  }
  if (config.versionPolicy !== 'shared-p3') {
    throw new AndroidPackagingError(
      'Android channel config must use versionPolicy "shared-p3"; channel profiles must not fork version injection.',
      'ANDROID_CHANNEL_VERSION_POLICY_INVALID',
    );
  }
  requireString(config.defaultChannel, 'defaultChannel', CHANNEL_ID_PATTERN, 'ANDROID_CHANNEL_ID_INVALID');
  if (!isPlainObject(config.channels) || Object.keys(config.channels).length === 0) {
    throw new AndroidPackagingError('Android channel config must declare at least one channel.', 'ANDROID_CHANNEL_CONFIG_INVALID');
  }

  const normalizedChannels = {};
  for (const [id, rawChannel] of Object.entries(config.channels)) {
    requireString(id, 'channel id', CHANNEL_ID_PATTERN, 'ANDROID_CHANNEL_ID_INVALID');
    if (!isPlainObject(rawChannel)) {
      throw new AndroidPackagingError(`Android channel "${id}" must be a JSON object.`, 'ANDROID_CHANNEL_CONFIG_INVALID');
    }
    requireString(rawChannel.displayName, `channels.${id}.displayName`, /^.{1,64}$/s, 'ANDROID_CHANNEL_DISPLAY_NAME_INVALID');
    const packageName = requireString(
      rawChannel.packageName,
      `channels.${id}.packageName`,
      PACKAGE_NAME_PATTERN,
      'ANDROID_CHANNEL_PACKAGE_INVALID',
    );
    if (packageName !== DEFAULT_ANDROID_PACKAGE) {
      throw new AndroidPackagingError(
        `Android channel "${id}" must keep P3 packageName "${DEFAULT_ANDROID_PACKAGE}" until package identity is approved separately.`,
        'ANDROID_CHANNEL_PACKAGE_DRIFT',
        { channel: id, packageName },
      );
    }
    const outputName = requireString(
      rawChannel.outputName,
      `channels.${id}.outputName`,
      OUTPUT_NAME_PATTERN,
      'ANDROID_CHANNEL_OUTPUT_NAME_INVALID',
    );
    if (!Number.isInteger(rawChannel.apiLevel) || rawChannel.apiLevel < 19 || rawChannel.apiLevel > 100) {
      throw new AndroidPackagingError(
        `channels.${id}.apiLevel must be an integer from 19 through 100.`,
        'ANDROID_CHANNEL_API_LEVEL_INVALID',
      );
    }
    if (!Array.isArray(rawChannel.appABIs) || rawChannel.appABIs.length === 0) {
      throw new AndroidPackagingError(
        `channels.${id}.appABIs must be a non-empty array.`,
        'ANDROID_CHANNEL_ABI_INVALID',
      );
    }
    const appABIs = rawChannel.appABIs.map((abi) => {
      if (typeof abi !== 'string' || !ANDROID_APP_ABIS.has(abi)) {
        throw new AndroidPackagingError(
          `channels.${id}.appABIs contains unsupported ABI "${String(abi)}".`,
          'ANDROID_CHANNEL_ABI_INVALID',
        );
      }
      return abi;
    });
    if (new Set(appABIs).size !== appABIs.length) {
      throw new AndroidPackagingError(`channels.${id}.appABIs contains duplicates.`, 'ANDROID_CHANNEL_ABI_INVALID');
    }
    if (typeof rawChannel.appBundle !== 'boolean') {
      throw new AndroidPackagingError(`channels.${id}.appBundle must be a boolean.`, 'ANDROID_CHANNEL_BUNDLE_INVALID');
    }
    if (!ANDROID_SIGNING_MODES.has(rawChannel.signingMode)) {
      throw new AndroidPackagingError(
        `channels.${id}.signingMode must be "debug" or "release-external"; signing credentials stay outside the repository.`,
        'ANDROID_CHANNEL_SIGNING_MODE_INVALID',
      );
    }
    if (!isPlainObject(rawChannel.orientation)) {
      throw new AndroidPackagingError(`channels.${id}.orientation must be a JSON object.`, 'ANDROID_CHANNEL_ORIENTATION_INVALID');
    }
    const orientation = {};
    for (const key of ['landscapeRight', 'landscapeLeft', 'portrait', 'upsideDown']) {
      if (typeof rawChannel.orientation[key] !== 'boolean') {
        throw new AndroidPackagingError(
          `channels.${id}.orientation.${key} must be a boolean.`,
          'ANDROID_CHANNEL_ORIENTATION_INVALID',
        );
      }
      orientation[key] = rawChannel.orientation[key];
    }
    if (!Object.values(orientation).some(Boolean)) {
      throw new AndroidPackagingError(`channels.${id}.orientation must enable at least one direction.`, 'ANDROID_CHANNEL_ORIENTATION_INVALID');
    }
    normalizedChannels[id] = Object.freeze({
      id,
      displayName: rawChannel.displayName,
      packageName,
      outputName,
      apiLevel: rawChannel.apiLevel,
      appABIs: Object.freeze(appABIs),
      appBundle: rawChannel.appBundle,
      signingMode: rawChannel.signingMode,
      orientation: Object.freeze(orientation),
    });
  }
  if (!Object.hasOwn(normalizedChannels, config.defaultChannel)) {
    throw new AndroidPackagingError(
      `defaultChannel "${config.defaultChannel}" is not declared in channels.`,
      'ANDROID_CHANNEL_DEFAULT_UNKNOWN',
    );
  }
  assertUniqueOutputNames(normalizedChannels);

  return Object.freeze({
    schemaVersion: 1,
    creatorVersion: TARGET_VERSION,
    versionPolicy: 'shared-p3',
    defaultChannel: config.defaultChannel,
    channels: Object.freeze(normalizedChannels),
    filePath,
  });
}

export function loadAndroidChannelConfig(repoRoot, options = {}) {
  const configPath = options.configPath ?? path.join(repoRoot, ANDROID_CHANNEL_CONFIG_PATH);
  const parsed = readJson(configPath, 'ANDROID_CHANNEL_CONFIG_MISSING', 'Android channel config');
  return validateAndroidChannelConfig(parsed, { filePath: configPath });
}

export function resolveAndroidChannel(config, options = {}) {
  const env = options.env ?? process.env;
  const envChannel = typeof env.XQ_ANDROID_CHANNEL === 'string' && env.XQ_ANDROID_CHANNEL.trim() !== ''
    ? env.XQ_ANDROID_CHANNEL.trim()
    : undefined;
  const requested = options.channel ?? envChannel ?? config.defaultChannel;
  const id = typeof requested === 'string' ? requested.trim() : String(requested ?? '');
  const channel = config.channels[id];
  if (channel === undefined) {
    throw new AndroidPackagingError(
      `Unknown Android channel "${id}". Available channels: ${Object.keys(config.channels).join(', ')}.`,
      'ANDROID_CHANNEL_UNKNOWN',
      { channel: id, availableChannels: Object.keys(config.channels) },
    );
  }
  const source = options.channel !== undefined
    ? 'argument'
    : envChannel !== undefined
      ? 'XQ_ANDROID_CHANNEL'
      : 'defaultChannel';
  return Object.freeze({ ...channel, source });
}

export function getRepositoryAndroidChannel(repoRoot, options = {}) {
  const config = options.config ?? loadAndroidChannelConfig(repoRoot, { configPath: options.configPath });
  return resolveAndroidChannel(config, options);
}

export function createAndroidChannelMetadata(channel, version) {
  return Object.freeze({
    id: channel.id,
    displayName: channel.displayName,
    packageName: channel.packageName,
    outputName: channel.outputName,
    apiLevel: channel.apiLevel,
    appABIs: channel.appABIs,
    appBundle: channel.appBundle,
    signingMode: channel.signingMode,
    orientation: channel.orientation,
    versionName: version.versionName,
    versionCode: version.versionCode,
    buildId: version.buildId,
    commit: version.commit,
  });
}

function requireRelativePath(value, field) {
  const normalized = requireString(value, field, /^[A-Za-z0-9._<>/-]+$/, 'ANDROID_PROFILE_SCAFFOLD_INVALID');
  if (normalized.startsWith('/') || normalized.includes('..') || normalized.includes('\\')) {
    throw new AndroidPackagingError(`${field} must be a repository-relative POSIX path.`, 'ANDROID_PROFILE_SCAFFOLD_INVALID', { field, value });
  }
  return normalized;
}

export function validateAndroidProfileScaffold(scaffold) {
  if (!isPlainObject(scaffold) || scaffold.schemaVersion !== 1) {
    throw new AndroidPackagingError('Android build profile scaffold schemaVersion must be 1.', 'ANDROID_PROFILE_SCAFFOLD_INVALID');
  }
  if (scaffold.creatorVersion !== TARGET_VERSION || scaffold.status !== 'creator-export-required') {
    throw new AndroidPackagingError(
      `Android build profile scaffold must target Creator ${TARGET_VERSION} and remain marked creator-export-required.`,
      'ANDROID_PROFILE_SCAFFOLD_INVALID',
    );
  }
  if (!isPlainObject(scaffold.profile) || scaffold.profile.overrideEnv !== 'XQ_ANDROID_BUILD_PROFILE') {
    throw new AndroidPackagingError('Android profile scaffold must declare overrideEnv XQ_ANDROID_BUILD_PROFILE.', 'ANDROID_PROFILE_SCAFFOLD_INVALID');
  }
  const defaultPath = requireRelativePath(scaffold.profile.defaultPath, 'profile.defaultPath');
  if (!isPlainObject(scaffold.nativeTemplate)) {
    throw new AndroidPackagingError('Android profile scaffold must declare nativeTemplate inputs.', 'ANDROID_PROFILE_SCAFFOLD_INVALID');
  }
  const commonRoot = requireRelativePath(scaffold.nativeTemplate.commonRoot, 'nativeTemplate.commonRoot');
  const androidRoot = requireRelativePath(scaffold.nativeTemplate.androidRoot, 'nativeTemplate.androidRoot');
  if (!isPlainObject(scaffold.generatedProject) || !Array.isArray(scaffold.generatedProject.requiredFiles)) {
    throw new AndroidPackagingError('Android profile scaffold must declare generatedProject.requiredFiles.', 'ANDROID_PROFILE_SCAFFOLD_INVALID');
  }
  const requiredFiles = scaffold.generatedProject.requiredFiles.map((value, index) =>
    requireRelativePath(value, `generatedProject.requiredFiles[${index}]`),
  );
  const requiredRepoFiles = (scaffold.generatedProject.requiredRepoFiles ?? []).map((value, index) =>
    requireRelativePath(value, `generatedProject.requiredRepoFiles[${index}]`),
  );
  return Object.freeze({
    defaultPath,
    overrideEnv: 'XQ_ANDROID_BUILD_PROFILE',
    commonRoot,
    androidRoot,
    requiredFiles: Object.freeze(requiredFiles),
    requiredRepoFiles: Object.freeze(requiredRepoFiles),
  });
}

export function loadAndroidProfileScaffold(repoRoot, options = {}) {
  const scaffoldPath = options.scaffoldPath ?? path.join(repoRoot, ANDROID_PROFILE_SCAFFOLD_PATH);
  const parsed = readJson(scaffoldPath, 'ANDROID_PROFILE_SCAFFOLD_MISSING', 'Android build profile scaffold');
  return validateAndroidProfileScaffold(parsed);
}

export function getAndroidBuildProfileOptions(profile) {
  if (!isPlainObject(profile)) return null;
  for (const candidate of [profile.packages?.android, profile.builder?.options?.android, profile.options?.android]) {
    if (isPlainObject(candidate)) return candidate;
  }
  return null;
}

export function validateExportedAndroidBuildProfile(profile, channel, version, profilePath = 'Android build profile') {
  if (!isPlainObject(profile)) {
    throw new AndroidPackagingError(`${profilePath} must be a JSON object.`, 'ANDROID_BUILD_PROFILE_INVALID');
  }
  if (profile.platform !== undefined && profile.platform !== 'android') {
    throw new AndroidPackagingError(`${profilePath} targets "${String(profile.platform)}", not Android.`, 'ANDROID_BUILD_PROFILE_TARGET_MISMATCH');
  }
  const android = getAndroidBuildProfileOptions(profile);
  if (android === null) {
    throw new AndroidPackagingError(`${profilePath} has no Creator Android build options (packages.android or builder.options.android).`, 'ANDROID_BUILD_PROFILE_INVALID');
  }
  if (android.packageName !== undefined && android.packageName !== channel.packageName) {
    throw new AndroidPackagingError(
      `${profilePath} packageName "${android.packageName}" does not match channel "${channel.id}" packageName "${channel.packageName}".`,
      'ANDROID_BUILD_PROFILE_PACKAGE_MISMATCH',
    );
  }
  if (android.versionName !== undefined && android.versionName !== version.versionName) {
    throw new AndroidPackagingError(
      `${profilePath} versionName "${android.versionName}" does not match P3 version "${version.versionName}".`,
      'ANDROID_BUILD_PROFILE_VERSION_MISMATCH',
    );
  }
  if (android.versionCode !== undefined && android.versionCode !== version.versionCode) {
    throw new AndroidPackagingError(
      `${profilePath} versionCode "${android.versionCode}" does not match P3 versionCode "${version.versionCode}".`,
      'ANDROID_BUILD_PROFILE_VERSION_MISMATCH',
    );
  }
  if (android.apiLevel !== undefined && android.apiLevel !== channel.apiLevel) {
    throw new AndroidPackagingError(
      `${profilePath} apiLevel "${String(android.apiLevel)}" does not match channel "${channel.id}" apiLevel ${channel.apiLevel}.`,
      'ANDROID_BUILD_PROFILE_API_LEVEL_MISMATCH',
    );
  }
  if (android.appABIs !== undefined) {
    const profileABIs = Array.isArray(android.appABIs) ? android.appABIs : null;
    if (profileABIs === null || profileABIs.length !== channel.appABIs.length
      || profileABIs.some((abi, index) => abi !== channel.appABIs[index])) {
      throw new AndroidPackagingError(
        `${profilePath} appABIs must match channel "${channel.id}" appABIs [${channel.appABIs.join(', ')}].`,
        'ANDROID_BUILD_PROFILE_ABI_MISMATCH',
      );
    }
  }
  if (android.appBundle !== undefined && android.appBundle !== channel.appBundle) {
    throw new AndroidPackagingError(
      `${profilePath} appBundle "${String(android.appBundle)}" does not match channel "${channel.id}" appBundle ${channel.appBundle}.`,
      'ANDROID_BUILD_PROFILE_BUNDLE_MISMATCH',
    );
  }
  if (android.useDebugKeystore !== undefined && android.useDebugKeystore !== (channel.signingMode === 'debug')) {
    throw new AndroidPackagingError(
      `${profilePath} useDebugKeystore does not match channel "${channel.id}" signingMode "${channel.signingMode}".`,
      'ANDROID_BUILD_PROFILE_SIGNING_MODE_MISMATCH',
    );
  }
  return profile;
}

const VOLATILE_PROFILE_KEYS = new Set([
  'id',
  'taskId',
  'taskName',
  'buildTaskIds',
  'lastBuildTime',
  'buildTime',
  'timestamp',
  'createdAt',
  'updatedAt',
]);

function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (!isPlainObject(value)) return value;
  const clone = {};
  for (const [key, childValue] of Object.entries(value)) clone[key] = cloneValue(childValue);
  return clone;
}

function cloneStableProfile(value, depth = 0) {
  if (Array.isArray(value)) return value.map((item) => cloneStableProfile(item, depth + 1));
  if (!isPlainObject(value)) return value;
  const clone = {};
  for (const [key, childValue] of Object.entries(value)) {
    if (depth === 0 && VOLATILE_PROFILE_KEYS.has(key)) continue;
    clone[key] = cloneStableProfile(childValue, depth + 1);
  }
  return clone;
}

function mergeBuildOverrides(profileValue, overrideValue) {
  if (Array.isArray(overrideValue)) return cloneValue(overrideValue);
  if (isPlainObject(profileValue) && isPlainObject(overrideValue)) {
    const merged = cloneValue(profileValue);
    for (const [key, value] of Object.entries(overrideValue)) {
      merged[key] = mergeBuildOverrides(merged[key], value);
    }
    return merged;
  }
  return cloneValue(overrideValue);
}

export function loadExportedAndroidBuildProfile(profilePath, channel, version) {
  const profile = readJson(profilePath, 'ANDROID_BUILD_PROFILE_MISSING', 'Exported Android build profile');
  return validateExportedAndroidBuildProfile(profile, channel, version, profilePath);
}

export function applyAndroidBuildProfile(profile, buildConfig, channel, version, profilePath = 'Android build profile') {
  const validated = validateExportedAndroidBuildProfile(profile, channel, version, profilePath);
  const stableAndroid = cloneStableProfile(getAndroidBuildProfileOptions(validated));
  const merged = cloneStableProfile(buildConfig);
  if (isPlainObject(merged.packages?.android)) {
    merged.packages.android = mergeBuildOverrides(stableAndroid, merged.packages.android);
  }
  return merged;
}

export function inspectAndroidCreatorInputs(repoRoot, scaffold, channel, options = {}) {
  const env = options.env ?? process.env;
  const profileOverride = env[scaffold.overrideEnv];
  const profilePath = profileOverride
    ? path.resolve(repoRoot, profileOverride)
    : path.join(repoRoot, scaffold.defaultPath);
  const generatedRoot = path.join(repoRoot, 'client', 'build', channel.outputName);
  let profileExists = false;
  let profileUsable = false;
  let profileIssue = null;
  if (existsSync(profilePath)) {
    profileExists = true;
    try {
      const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
      profileUsable = getAndroidBuildProfileOptions(profile) !== null;
      if (!profileUsable) profileIssue = 'JSON exists but has no packages.android or builder.options.android build options';
    } catch (error) {
      profileIssue = `JSON is invalid: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
  const required = [
    {
      id: 'creator-profile',
      path: profilePath,
      ...(profileIssue === null ? {} : { reason: profileIssue }),
    },
    { id: 'native-common-template', path: path.join(repoRoot, scaffold.commonRoot) },
    { id: 'native-android-template', path: path.join(repoRoot, scaffold.androidRoot) },
    ...scaffold.requiredFiles.map((file) => ({
      id: `generated-${file}`,
      path: path.join(generatedRoot, file),
    })),
    ...scaffold.requiredRepoFiles.map((file) => ({
      id: `repo-${file}`,
      path: path.join(repoRoot, file),
    })),
  ];
  const present = required.filter((item) => item.id === 'creator-profile' ? profileUsable : existsSync(item.path));
  const missing = required.filter((item) => !present.includes(item));
  return { profilePath, profileExists, profileUsable, profileIssue, generatedRoot, required, present, missing };
}

export function assertAndroidCreatorInputs(repoRoot, scaffold, channel, options = {}) {
  const report = inspectAndroidCreatorInputs(repoRoot, scaffold, channel, options);
  if (report.missing.length > 0) {
    const details = report.missing.map((item) => item.reason ? `${item.path} (${item.reason})` : item.path).join(', ');
    throw new AndroidPackagingError(
      `Cocos Creator ${TARGET_VERSION} Android inputs are incomplete. Missing or unusable: ${details}. No APK/AAB was generated.`,
      'ANDROID_CREATOR_INPUTS_MISSING',
      report,
    );
  }
  return report;
}