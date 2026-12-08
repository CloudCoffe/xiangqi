import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findCreator } from './find-creator.mjs';
import {
  applyAndroidBuildProfile,
  getRepositoryAndroidChannel,
  loadExportedAndroidBuildProfile,
} from './lib/android-packaging.mjs';
import {
  BuildConfigError,
  TARGET_VERSION,
  createCocosBuildConfig,
  getRepositoryBuildVersion,
  resolveBuildTarget,
} from './lib/build-version.mjs';

const defaultRepoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CREATOR_SUCCESS_CODES = new Set([0, 36]);

function usage() {
  return [
    'Usage: node scripts/build-cocos.mjs <web-mobile|android> [options]',
    '',
    'Options:',
    '  --non-production-fallback  Emit the clearly labelled static web placeholder',
    '                             when Cocos Creator is absent (web-mobile only).',
    '  --no-creator-discovery     Disable installation discovery; useful for tests.',
    '  --channel <id>             Select a configured Android channel (Android only).',
    '  --strict                   Compatibility flag; production builds are strict by default.',
    '  --help                     Show this help.',
  ].join('\n');
}

export function parseArgs(argv) {
  const parsed = {
    target: null,
    channel: null,
    nonProductionFallback: false,
    noCreatorDiscovery: false,
    help: false,
  };

  for (let argIndex = 0; argIndex < argv.length; argIndex += 1) {
    const arg = argv[argIndex];
    if (arg === '--help' || arg === '-h') {
      parsed.help = true;
      continue;
    }
    if (arg === '--non-production-fallback') {
      parsed.nonProductionFallback = true;
      continue;
    }
    if (arg === '--channel') {
      const value = argv[argIndex + 1];
      if (value === undefined || value.startsWith('-')) {
        throw new BuildConfigError('--channel requires an Android channel id.', 'INVALID_ANDROID_CHANNEL');
      }
      if (parsed.channel !== null) {
        throw new BuildConfigError('Only one Android channel may be selected.', 'INVALID_ANDROID_CHANNEL');
      }
      parsed.channel = value;
      argIndex += 1;
      continue;
    }
    if (arg.startsWith('--channel=')) {
      const value = arg.slice('--channel='.length);
      if (value === '') {
        throw new BuildConfigError('--channel requires an Android channel id.', 'INVALID_ANDROID_CHANNEL');
      }
      if (parsed.channel !== null) {
        throw new BuildConfigError('Only one Android channel may be selected.', 'INVALID_ANDROID_CHANNEL');
      }
      parsed.channel = value;
      continue;
    }
    if (arg === '--no-creator-discovery') {
      parsed.noCreatorDiscovery = true;
      continue;
    }
    if (arg === '--strict') {
      continue;
    }
    if (arg.startsWith('-')) {
      throw new BuildConfigError(`Unknown option "${arg}".\n\n${usage()}`, 'INVALID_BUILD_OPTION');
    }
    if (parsed.target !== null) {
      throw new BuildConfigError(`Only one build target may be selected.\n\n${usage()}`, 'INVALID_BUILD_TARGET');
    }
    parsed.target = arg;
  }

  if (!parsed.help) {
    if (parsed.target === null) {
      throw new BuildConfigError(`A build target is required.\n\n${usage()}`, 'INVALID_BUILD_TARGET');
    }
    resolveBuildTarget(parsed.target);
    if (parsed.channel !== null && parsed.target !== 'android') {
      throw new BuildConfigError('--channel is valid only for the Android build target.', 'INVALID_ANDROID_CHANNEL');
    }
  }
  return parsed;
}

function escapeHtmlAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function createFallbackHtml(version) {
  const versionName = escapeHtmlAttribute(version.versionName);
  const buildId = escapeHtmlAttribute(version.buildId);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Xiangqi ${versionName} - non-production placeholder</title>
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
    main { max-width: 34rem; }
    .seal {
      width: 5rem; height: 5rem; margin: 0 auto 1.5rem;
      display: grid; place-items: center;
      border: 2px solid #c8452f; border-radius: 50%;
      color: #e35a42; font-size: 2.25rem; font-weight: 700;
    }
    h1 { margin: 0 0 .5rem; font-size: clamp(1.5rem, 4vw, 2.25rem); letter-spacing: .08em; }
    p { margin: .35rem 0; line-height: 1.6; color: #cbb79b; }
    code { color: #e8c98f; }
    .warning { color: #ffb4a3; font-weight: 700; }
  </style>
</head>
<body>
  <main>
    <div class="seal" aria-hidden="true">Qi</div>
    <h1>Xiangqi ${versionName}</h1>
    <p class="warning">NON-PRODUCTION PLACEHOLDER</p>
    <p>This page was emitted without Cocos Creator. It is not a genuine Creator export and must not be treated as a web-mobile or Android release artifact.</p>
    <p>Target engine: Cocos Creator ${TARGET_VERSION} / web-mobile.</p>
    <p>build-id: <code>${buildId}</code></p>
  </main>
</body>
</html>
`;
}

function hasDirectoryEntries(directory) {
  try {
    return readdirSync(directory).length > 0;
  } catch {
    return false;
  }
}

function resolveAndroidToolchain(env) {
  const sdkPath = env.ANDROID_HOME?.trim() || env.ANDROID_SDK_ROOT?.trim() || '';
  const ndkPath = env.ANDROID_NDK_HOME?.trim() || env.ANDROID_NDK_ROOT?.trim()
    || (sdkPath ? path.join(sdkPath, 'ndk', '28.2.13676358') : '');
  const javaHome = env.JAVA_HOME?.trim() || '';
  return {
    sdkPath,
    ndkPath,
    javaHome,
    javaPath: javaHome ? path.join(javaHome, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : '',
  };
}

function writeVersionMetadata(outDir, target, version, generator, androidChannel = null) {
  const metadata = {
    schemaVersion: 1,
    target: target.key,
    generator,
    versionName: version.versionName,
    versionCode: version.versionCode,
    buildId: version.buildId,
    commit: version.commit,
    ...(androidChannel === null
      ? {}
      : {
          androidChannel: {
            id: androidChannel.id,
            displayName: androidChannel.displayName,
            packageName: androidChannel.packageName,
            outputName: androidChannel.outputName,
            apiLevel: androidChannel.apiLevel,
            appABIs: androidChannel.appABIs,
            appBundle: androidChannel.appBundle,
            signingMode: androidChannel.signingMode,
            source: androidChannel.source,
          },
        }),
  };
  const metadataText = `${JSON.stringify(metadata, null, 2)}\n`;
  writeFileSync(path.join(outDir, 'build-version.json'), metadataText, 'utf8');
  if (target.key === 'android' && existsSync(path.join(outDir, 'data'))) {
    writeFileSync(path.join(outDir, 'data', 'build-version.json'), metadataText, 'utf8');
  }
}

function writeAndroidGradleVersionProperties(outDir, version, channel) {
  const propertiesPath = path.join(outDir, 'proj', 'gradle.properties');
  if (!existsSync(propertiesPath)) {
    throw new BuildConfigError(
      `Cocos Creator Android output is missing ${propertiesPath}.`,
      'CREATOR_OUTPUT_MISSING',
      { path: propertiesPath },
    );
  }
  const marker = '# P3/Cocos Android acceptance version injection';
  const lines = readFileSync(propertiesPath, 'utf8')
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('PROP_VERSION_CODE=') && !line.startsWith('PROP_VERSION_NAME=') && !line.startsWith('PROP_ANDROID_CHANNEL='));
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  lines.push('', marker, `PROP_VERSION_CODE=${version.versionCode}`, `PROP_VERSION_NAME=${version.versionName}`, `PROP_ANDROID_CHANNEL=${channel.id}`, '');
  writeFileSync(propertiesPath, lines.join('\n'), 'utf8');
}

function injectWebVersion(indexFile, version) {
  let html = readFileSync(indexFile, 'utf8');
  const tags = [
    `<meta name="xiangqi-version" content="${escapeHtmlAttribute(version.versionName)}" />`,
    `<meta name="xiangqi-build-id" content="${escapeHtmlAttribute(version.buildId)}" />`,
  ].join('\n  ');

  if (html.includes('name="xiangqi-version"')) {
    html = html.replace(
      /<meta\s+name="xiangqi-version"[^>]*>/i,
      `<meta name="xiangqi-version" content="${escapeHtmlAttribute(version.versionName)}" />`,
    );
    html = html.replace(
      /<meta\s+name="xiangqi-build-id"[^>]*>/i,
      `<meta name="xiangqi-build-id" content="${escapeHtmlAttribute(version.buildId)}" />`,
    );
  } else if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `  ${tags}\n</head>`);
  } else {
    throw new BuildConfigError(
      `Creator returned ${indexFile}, but it has no </head> element for version injection.`,
      'WEB_VERSION_INJECTION_FAILED',
    );
  }
  writeFileSync(indexFile, html, 'utf8');
}

function runCreatorBuild({ executable, target, repoRoot, clientDir, configPath, versionName }) {
  console.log(`[build:${target.key}] Cocos Creator ${TARGET_VERSION}: ${executable}`);
  console.log(`[build:${target.key}] Version name=${versionName}; config=${path.relative(repoRoot, configPath)}`);

  const buildArguments = `configPath=${configPath.replaceAll('\\', '/')};platform=${target.cocosPlatform};stage=build`;
  const result = spawnSync(executable, ['--project', clientDir, '--build', buildArguments], {
    cwd: repoRoot,
    stdio: 'inherit',
    timeout: 20 * 60 * 1000,
    windowsHide: true,
  });

  if (result.error) {
    throw new BuildConfigError(
      `Cocos Creator failed to start: ${result.error.message}`,
      'CREATOR_PROCESS_ERROR',
    );
  }
  if (typeof result.status !== 'number') {
    throw new BuildConfigError(
      'Cocos Creator terminated without an exit status. Treating the build as failed.',
      'CREATOR_BUILD_FAILED',
    );
  }
  if (!CREATOR_SUCCESS_CODES.has(result.status)) {
    throw new BuildConfigError(
      `Cocos Creator exited with code ${result.status}. Cocos CLI uses 0 or 36 for a successful build; no result was accepted.`,
      'CREATOR_BUILD_FAILED',
      { creatorExitCode: result.status },
    );
  }
  return result.status;
}

export function executeBuild(options = {}) {
  const repoRoot = options.repoRoot ?? defaultRepoRoot;
  const target = resolveBuildTarget(options.target);
  const buildRoot = options.buildRoot ?? path.join(repoRoot, 'client', 'build');
  const clientDir = path.join(repoRoot, 'client');
  const env = options.env ?? process.env;
  const androidChannel = target.key === 'android'
    ? getRepositoryAndroidChannel(repoRoot, { channel: options.channel ?? undefined, env })
    : null;
  const outputName = androidChannel?.outputName ?? target.outputName;
  const outDir = path.join(buildRoot, outputName);
  const nonProductionFallback = options.nonProductionFallback === true;

  if (nonProductionFallback && target.key !== 'web-mobile') {
    throw new BuildConfigError(
      'The non-production fallback exists only for the web-mobile scaffold. Android builds must fail when Cocos Creator is unavailable.',
      'INVALID_FALLBACK_TARGET',
    );
  }

  const version = options.version ?? getRepositoryBuildVersion(repoRoot, {
    env,
    gitCommit: options.gitCommit,
  });
  const channelSuffix = androidChannel === null ? '' : ` channel=${androidChannel.id}`;
  console.log(`[build:${target.key}] version=${version.versionName} code=${version.versionCode} buildId=${version.buildId}${channelSuffix}`);

  const creator = options.creator === undefined
    ? (options.noCreatorDiscovery ? null : findCreator())
    : options.creator;

  if (creator === null) {
    if (nonProductionFallback) {
      console.warn('[build:web-mobile] Cocos Creator is absent; emitting the explicitly requested NON-PRODUCTION placeholder.');
      rmSync(outDir, { recursive: true, force: true });
      mkdirSync(outDir, { recursive: true });
      writeFileSync(path.join(outDir, 'index.html'), createFallbackHtml(version), 'utf8');
      writeVersionMetadata(outDir, target, version, 'non-production-fallback');
      console.log(`[build:web-mobile] BUILD_MODE=non-production-fallback`);
      console.log(`[build:web-mobile] Output: ${path.relative(repoRoot, path.join(outDir, 'index.html'))}`);
      return { mode: 'non-production-fallback', outputDir: outDir, version };
    }

    const fallbackHint = target.key === 'web-mobile'
      ? ' For an explicitly non-production placeholder, run npm run build:web:fallback.'
      : ' Android has no fallback path.';
    throw new BuildConfigError(
      `Cocos Creator ${TARGET_VERSION} was not found. The production ${target.displayName} build requires Cocos Creator ${TARGET_VERSION}; no output was generated. Set COCOS_CREATOR_PATH to the CocosCreator executable.${fallbackHint}`,
      'CREATOR_NOT_FOUND',
    );
  }

  const executable = typeof creator === 'string' ? creator : creator.executable;
  if (typeof executable !== 'string' || !existsSync(executable)) {
    throw new BuildConfigError(
      `Cocos Creator executable does not exist: ${String(executable)}.`,
      'CREATOR_NOT_FOUND',
    );
  }

  let buildConfig = createCocosBuildConfig(target, version, {
    androidChannel,
    androidToolchain: target.key === 'android' ? resolveAndroidToolchain(env) : null,
  });
  let buildProfilePath = null;
  if (androidChannel !== null && env.XQ_ANDROID_BUILD_PROFILE) {
    buildProfilePath = path.resolve(repoRoot, env.XQ_ANDROID_BUILD_PROFILE);
    const exportedProfile = loadExportedAndroidBuildProfile(buildProfilePath, androidChannel, version);
    buildConfig = applyAndroidBuildProfile(exportedProfile, buildConfig, androidChannel, version, buildProfilePath);
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(buildRoot, { recursive: true });
  const configPath = path.join(buildRoot, `.build-config-${target.key}.json`);
  writeFileSync(configPath, `${JSON.stringify(buildConfig, null, 2)}\n`, 'utf8');
  if (buildProfilePath !== null) {
    console.log(`[build:${target.key}] Applied exported profile: ${path.relative(repoRoot, buildProfilePath)}`);
  }

  runCreatorBuild({ executable, target, repoRoot, clientDir, configPath, versionName: version.versionName });

  if (!existsSync(outDir) || !hasDirectoryEntries(outDir)) {
    throw new BuildConfigError(
      `Cocos Creator reported success but produced no files under ${path.relative(repoRoot, outDir)}.`,
      'CREATOR_OUTPUT_MISSING',
    );
  }

  if (target.key === 'android') {
    writeAndroidGradleVersionProperties(outDir, version, androidChannel);
  }

  if (target.outputKind === 'web') {
    const indexFile = path.join(outDir, 'index.html');
    if (!existsSync(indexFile)) {
      throw new BuildConfigError(
        `Cocos Creator reported success but ${path.relative(repoRoot, indexFile)} is missing.`,
        'CREATOR_OUTPUT_MISSING',
      );
    }
    injectWebVersion(indexFile, version);
  }

  writeVersionMetadata(outDir, target, version, 'cocos-creator', androidChannel);
  console.log(`[build:${target.key}] BUILD_MODE=cocos-creator`);
  console.log(`[build:${target.key}] Output: ${path.relative(repoRoot, outDir)}`);
  return { mode: 'cocos-creator', outputDir: outDir, version };
}

function printError(error) {
  const code = error instanceof BuildConfigError ? error.code : 'BUILD_FAILED';
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[build] ERROR [${code}]: ${message}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const parsed = parseArgs(process.argv.slice(2));
    if (parsed.help) {
      console.log(usage());
    } else {
      executeBuild(parsed);
    }
  } catch (error) {
    printError(error);
    process.exitCode = 1;
  }
}
