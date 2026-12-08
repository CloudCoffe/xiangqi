#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AndroidPackagingError,
  assertAndroidCreatorInputs,
  getRepositoryAndroidChannel,
  inspectAndroidCreatorInputs,
  loadAndroidChannelConfig,
  loadAndroidProfileScaffold,
  resolveAndroidChannel,
  validateExportedAndroidBuildProfile,
} from './lib/android-packaging.mjs';
import { BuildConfigError, getRepositoryBuildVersion, TARGET_VERSION } from './lib/build-version.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function usage() {
  return [
    'Usage: node scripts/validate-android-config.mjs [options]',
    '',
    'Validates Android channel/version inputs without creating an APK or AAB.',
    '',
    'Options:',
    '  --channel <id>              Select a configured Android channel.',
    '  --require-creator-inputs    Fail unless the Creator profile/template/Gradle inputs exist.',
    '  --json                      Print the validation report as JSON.',
    '  --help                      Show this help.',
  ].join('\n');
}

function parseArgs(argv) {
  const parsed = { channel: undefined, requireCreatorInputs: false, json: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      parsed.help = true;
      continue;
    }
    if (arg === '--require-creator-inputs') {
      parsed.requireCreatorInputs = true;
      continue;
    }
    if (arg === '--json') {
      parsed.json = true;
      continue;
    }
    if (arg === '--channel') {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('-')) {
        throw new AndroidPackagingError('--channel requires a channel id.', 'INVALID_ANDROID_CONFIG_OPTION');
      }
      parsed.channel = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('--channel=')) {
      parsed.channel = arg.slice('--channel='.length);
      continue;
    }
    throw new AndroidPackagingError(`Unknown option "${arg}".\n\n${usage()}`, 'INVALID_ANDROID_CONFIG_OPTION');
  }
  return parsed;
}

function loadProfileIfPresent(profilePath) {
  if (!existsSync(profilePath)) return null;
  try {
    return JSON.parse(readFileSync(profilePath, 'utf8'));
  } catch (error) {
    throw new AndroidPackagingError(
      `Exported Android build profile is not valid JSON: ${profilePath}: ${error instanceof Error ? error.message : String(error)}`,
      'ANDROID_BUILD_PROFILE_INVALID',
      { path: profilePath },
    );
  }
}

function printError(error) {
  const code = error instanceof BuildConfigError ? error.code : 'ANDROID_CONFIG_FAILED';
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[android:config] ERROR [${code}]: ${message}`);
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }

  const channelConfig = loadAndroidChannelConfig(repoRoot);
  const channel = options.channel === undefined
    ? resolveAndroidChannel(channelConfig)
    : getRepositoryAndroidChannel(repoRoot, { config: channelConfig, channel: options.channel });
  const version = getRepositoryBuildVersion(repoRoot);
  const scaffold = loadAndroidProfileScaffold(repoRoot);
  const report = inspectAndroidCreatorInputs(repoRoot, scaffold, channel);
  const profileOverride = process.env[scaffold.overrideEnv];
  const profile = profileOverride ? loadProfileIfPresent(report.profilePath) : null;
  if (profile !== null) {
    validateExportedAndroidBuildProfile(profile, channel, version, report.profilePath);
  }

  if (options.requireCreatorInputs) {
    assertAndroidCreatorInputs(repoRoot, scaffold, channel);
  }

  const summary = {
    ok: true,
    creatorVersion: TARGET_VERSION,
    versionName: version.versionName,
    versionCode: version.versionCode,
    buildId: version.buildId,
    channel: {
      id: channel.id,
      displayName: channel.displayName,
      packageName: channel.packageName,
      outputName: channel.outputName,
      apiLevel: channel.apiLevel,
      appABIs: channel.appABIs,
      appBundle: channel.appBundle,
      signingMode: channel.signingMode,
      source: channel.source,
    },
    profilePath: report.profilePath,
    profilePresent: report.profileUsable,
    profileExists: report.profileExists,
    profileApplied: profile !== null,
    profileIssue: report.profileIssue,
    creatorInputs: {
      required: report.required.length,
      present: report.present.map((item) => item.id),
      missing: report.missing.map((item) => ({ id: item.id, path: item.path, reason: item.reason ?? null })),
    },
    artifactProduced: false,
  };

  if (options.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  console.log(`[android:config] Creator ${TARGET_VERSION}; channel=${channel.id}; package=${channel.packageName}; output=${channel.outputName}`);
  console.log(`[android:config] version=${version.versionName}; versionCode=${version.versionCode}; buildId=${version.buildId}; artifactProduced=false`);
  if (report.missing.length === 0) {
    console.log('[android:config] Creator profile/template/Gradle inputs are present.');
  } else {
    console.warn(`[android:config] Creator inputs pending (${report.missing.length} missing). This validates configuration only; no APK/AAB exists.`);
    for (const item of report.missing) {
      console.warn(`[android:config] missing ${item.id}: ${item.path}${item.reason ? ` (${item.reason})` : ''}`);
    }
  }
}

try {
  main();
} catch (error) {
  printError(error);
  process.exitCode = 1;
}