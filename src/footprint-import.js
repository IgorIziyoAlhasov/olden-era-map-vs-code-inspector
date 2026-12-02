import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogueFromDefinitions } from './footprint-catalogue.js';

export async function importFootprints(directory, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid map version.');
  const files = (await readdir(directory, { withFileTypes: true }))
    .filter(file => file.isFile() && file.name.toLowerCase().endsWith('.json'));
  if (!files.length || files.length > 100) throw new Error('Choose the extracted DB/map/objects folder (1–100 JSON files).');
  const definitions = [];
  for (const file of files) {
    const path = join(directory, file.name);
    if ((await stat(path)).size > 16 * 1024 * 1024) throw new Error('Object definition file too large.');
    const parsed = JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
    const rows = Array.isArray(parsed) ? parsed : parsed?.array;
    if (!Array.isArray(rows)) throw new Error('Expected an object definition array in ' + file.name);
    if (definitions.length + rows.length > 10000) throw new Error('Too many object definitions.');
    definitions.push(...rows);
  }
  const { entries, rejected } = catalogueFromDefinitions(definitions);
  if (!Object.keys(entries).length) throw new Error('No valid object definitions found.');
  return { version, entries, rejected };
}
