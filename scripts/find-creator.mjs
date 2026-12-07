#!/usr/bin/env node
/**
 * Locate a Cocos Creator 3.8.8 installation.
 *
 * Set COCOS_CREATOR_PATH to an explicit CocosCreator executable to bypass the
 * search. Otherwise the well-known Dashboard install roots are scanned for an
 * executable whose path contains "3.8.8". The search is bounded (depth 6,
 * 50k visited entries) and never launches the editor.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TARGET_VERSION = '3.8.8';

const EXE_NAME = process.platform === 'win32' ? 'CocosCreator.exe' : 'CocosCreator';

function defaultRoots() {
  const roots = [];
  const env = process.env;
  const programData = env.ProgramData ?? 'C:\\ProgramData';
  const programFiles = env.ProgramFiles ?? 'C:\\Program Files';
  const localAppData = env.LOCALAPPDATA ?? '';
  const userProfile = env.USERPROFILE ?? '';

  roots.push(
    path.join(programData, 'cocos'),
    path.join(programFiles, 'CocosDashboard'),
    path.join(programFiles, 'Cocos'),
    path.join(programFiles, 'CocosCreator'),
    path.join(localAppData, 'Programs', 'CocosDashboard'),
    path.join(localAppData, 'CocosDashboard'),
    path.join(localAppData, 'Programs', 'Cocos'),
    path.join(userProfile, '.CocosCreator', 'editors'),
    path.join(userProfile, 'AppData', 'Local', 'CocosCreator'),
    'D:\\CocosDashboard',
    'D:\\CocosCreator',
  );
  return [...new Set(roots)];
}

/**
 * @param {{ roots?: string[], maxDepth?: number }} [options]
 * @returns {{ executable: string, source: string, version: string } | null}
 */
export function findCreator(options = {}) {
  const explicit = process.env.COCOS_CREATOR_PATH;
  if (explicit && existsSync(explicit)) {
    return { executable: explicit, source: 'COCOS_CREATOR_PATH', version: TARGET_VERSION };
  }

  const maxDepth = options.maxDepth ?? 6;
  const roots = options.roots ?? defaultRoots();
  const budget = { visited: 0, max: 50000 };
  const skipNames = new Set(['node_modules', '.git', 'app.asar.unpacked', '$recycle.bin']);

  for (const root of roots) {
    if (!existsSync(root)) continue;
    const queue = [{ dir: root, depth: 0 }];
    while (queue.length > 0) {
      const { dir, depth } = queue.shift();
      if (budget.visited++ > budget.max) break;
      let entries;
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isFile() && entry.name === EXE_NAME && full.includes(TARGET_VERSION)) {
          return { executable: full, source: 'dashboard-scan', version: TARGET_VERSION };
        }
        if (!entry.isDirectory() || depth >= maxDepth || skipNames.has(entry.name.toLowerCase())) {
          continue;
        }
        try {
          if (statSync(full).isDirectory()) queue.push({ dir: full, depth: depth + 1 });
        } catch {
          // Ignore unreadable directories (permission denied, junctions, ...).
        }
      }
    }
  }
  return null;
}

export function searchReport(roots = defaultRoots()) {
  const found = findCreator({ roots });
  return {
    targetVersion: TARGET_VERSION,
    searchedRoots: roots,
    found,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = searchReport();
  console.log(`Cocos Creator ${TARGET_VERSION} search`);
  for (const root of report.searchedRoots) {
    console.log(`  ${existsSync(root) ? 'present' : 'missing'}  ${root}`);
  }
  if (report.found) {
    console.log(`FOUND: ${report.found.executable} (via ${report.found.source})`);
  } else {
    console.log('NOT FOUND: no CocosCreator executable with 3.8.8 in its path.');
    process.exitCode = 1;
  }
}