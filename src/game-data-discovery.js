import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { basename, isAbsolute, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const appId = '3105440';
const relativeArchive = ['HeroesOldenEra_Data', 'StreamingAssets', 'Core.zip'];

async function readVdf(path) {
  try {
    if ((await stat(path)).size > 1024 * 1024) return '';
    return await readFile(path, 'utf8');
  } catch {
    return '';
  }
}

function unescapeVdf(value) {
  return value.replace(/\\([\\"])/g, '$1');
}

export async function archiveFingerprint(path) {
  const info = await stat(path).catch(() => null);
  return info?.isFile() ? { path, size: info.size, modified: info.mtimeMs, changed: info.ctimeMs } : null;
}

export async function findSteamArchive(steamRoots) {
  const libraries = new Set(steamRoots);
  for (const root of steamRoots) {
    const vdf = await readVdf(join(root, 'steamapps', 'libraryfolders.vdf'));
    for (const match of vdf.matchAll(/"path"\s+"((?:\\.|[^"\\])+)"/gi)) {
      const library = unescapeVdf(match[1]);
      if (isAbsolute(library)) libraries.add(library);
    }
  }
  for (const library of libraries) {
    const steamapps = join(library, 'steamapps');
    const manifest = await readVdf(join(steamapps, 'appmanifest_' + appId + '.acf'));
    const folder = manifest.match(/"installdir"\s+"([^"\\/:]+)"/i)?.[1];
    if (!folder || folder === '.' || folder === '..') continue;
    const archive = await archiveFingerprint(join(steamapps, 'common', folder, ...relativeArchive));
    if (archive) return archive;
  }
  return null;
}

export async function detectSteamArchive() {
  if (process.platform !== 'win32') return null;
  const registry = await run('reg.exe', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'],
    { windowsHide: true, timeout: 2000 }).catch(() => null);
  const registeredRoot = registry?.stdout.match(/SteamPath\s+REG_SZ\s+([^\r\n]+)/i)?.[1].trim();
  const roots = [registeredRoot, ...[process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
    .filter(Boolean).map(path => join(path, 'Steam'))].filter(path => path && isAbsolute(path));
  return findSteamArchive(roots);
}

export async function resolveGameDataSource(path) {
  const info = await stat(path);
  if (info.isFile() && basename(path).toLowerCase() === 'core.zip') {
    return { archive: await archiveFingerprint(path) };
  }
  if (!info.isDirectory()) throw new Error('Choose Core.zip or a game data folder.');
  for (const candidate of [join(path, ...relativeArchive), join(path, 'Core.zip')]) {
    const archive = await archiveFingerprint(candidate);
    if (archive) return { archive };
  }
  const extracted = join(path, 'DB', 'map', 'objects');
  return { directory: (await stat(extracted).catch(() => null))?.isDirectory() ? extracted : path };
}
