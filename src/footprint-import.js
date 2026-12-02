import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import yauzl from 'yauzl';
import { catalogueFromDefinitions } from './footprint-catalogue.js';
import { archiveFingerprint } from './game-data-discovery.js';

const fileLimit = 16 * 1024 * 1024;
const totalLimit = 64 * 1024 * 1024;
const archiveEntry = /^(?:Core\/)?DB\/map\/objects\/[^/]+\.json$/i;

async function* folderFiles(directory) {
  const files = (await readdir(directory, { withFileTypes: true }))
    .filter(file => file.isFile() && file.name.toLowerCase().endsWith('.json'));
  for (const file of files) {
    const path = join(directory, file.name);
    if ((await stat(path)).size > fileLimit) throw new Error('Object definition file too large.');
    yield [file.name, await readFile(path)];
  }
}

async function* archiveFiles(path) {
  const zip = await yauzl.openPromise(path, { lazyEntries: true, autoClose: false });
  try {
    for await (const entry of zip.eachEntry()) {
      if (!archiveEntry.test(entry.fileName)) continue;
      if (entry.uncompressedSize > fileLimit) throw new Error('Object definition file too large.');
      const stream = await zip.openReadStreamPromise(entry);
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      yield [entry.fileName, Buffer.concat(chunks)];
    }
  } finally {
    zip.close();
  }
}

async function parseFiles(files, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid map version.');
  const definitions = [];
  let count = 0;
  let totalBytes = 0;
  for await (const [name, data] of files) {
    if (++count > 100) throw new Error('Too many object definition files.');
    totalBytes += data.length;
    if (data.length > fileLimit || totalBytes > totalLimit) throw new Error('Object definition files too large.');
    const parsed = JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''));
    const rows = Array.isArray(parsed) ? parsed : parsed?.array;
    if (!Array.isArray(rows)) throw new Error('Expected an object definition array in ' + name);
    if (definitions.length + rows.length > 10000) throw new Error('Too many object definitions.');
    definitions.push(...rows);
  }
  if (!count) throw new Error('No JSON definitions found. Choose Core.zip or the extracted DB/map/objects folder.');
  const { entries, rejected } = catalogueFromDefinitions(definitions);
  if (!Object.keys(entries).length) throw new Error('No valid object definitions found.');
  return { version, entries, rejected };
}

export function importFootprints(directory, version) {
  return parseFiles(folderFiles(directory), version);
}

export async function importArchiveFootprints(archive, version) {
  const catalogue = await parseFiles(archiveFiles(archive.path), version);
  if (!sameArchive(archive, await archiveFingerprint(archive.path))) {
    throw new Error('Core.zip changed during import. Try again after the update finishes.');
  }
  return { ...catalogue, archive };
}

export function sameArchive(previous, current) {
  return current && previous.path === current.path && previous.size === current.size &&
    previous.modified === current.modified && previous.changed === current.changed;
}
