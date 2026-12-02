import { expect, test } from 'vitest';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { importFootprints } from '../src/footprint-import.js';
import { catalogueFromDefinitions } from '../src/footprint-catalogue.js';
import { cells, footprint, spatialIndex } from '../src/spatial-index.js';

test('local template import distinguishes covered, interaction and empty cells and preserves pivot', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'oe-footprints-'));
  try {
    await writeFile(join(folder, 'objects.json'), JSON.stringify([
      {sid: 'fixture', sizeX: 3, sizeZ: 2, pivotX: 1, pivotZ: 0, nodes: [0,1,1,2,0,1]},
      {sid: 'bad', sizeX: 2, nodes: [1]},
    ]));
    await writeFile(join(folder, '1_environments.json'), JSON.stringify({array: [
      {id: 'clutter'}, {id: 'wrapped', sizeX: 2, nodes: [1, 1]},
    ]}));
    const catalogue = await importFootprints(folder, '0.80.47');
    expect(catalogue.rejected).toHaveLength(1);
    expect(footprint({sid: 'wrapped', template: catalogue.entries.wrapped})).toEqual([[0, 0], [1, 0]]);
    const row = {sid: 'fixture', x: 4, z: 4, template: catalogue.entries.fixture};
    expect(cells(row)).toEqual([{x:4,z:4},{x:5,z:4},{x:5,z:3}]);
    expect(spatialIndex([row], 10, 10).has(33)).toBe(false);
    expect(cells({...row, x: 6, rotation: 1})).toEqual([{x:6,z:4},{x:7,z:4},{x:7,z:3}]);
    expect(footprint({sid:'clutter', template:catalogue.entries.clutter})).toEqual([]);
    expect(cells({sid:'clutter', x:1,z:1,template:catalogue.entries.clutter})).toEqual([{x:1,z:1}]);
  } finally { await rm(folder,{recursive:true,force:true}); }
});
test('conflicting definitions are not trusted and built-in evidence is version scoped', () => {
  const {entries,rejected} = catalogueFromDefinitions([{sid:'a',nodes:[1]},{sid:'a',nodes:[0]}]);
  expect(Object.keys(entries)).toEqual([]);
  expect(rejected).toHaveLength(1);
  expect(footprint({sid:'mine_gold',version:'0.80.47'})).toHaveLength(4);
  expect(footprint({sid:'mine_gold',version:'0.82.08'})).toBeNull();
});
