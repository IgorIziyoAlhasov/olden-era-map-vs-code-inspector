import { expect, test } from 'vitest';
import { cells, footprint, spatialIndex } from '../src/spatial-index.js';
import { parseMapFile } from '../src/parser.js';
import { createObjectExplorer } from '../src/object-explorer.js';

test('centered footprint and anchor overlap resolve independently', () => {
  const mountain = { sid: 'mountain_green_big_3', x: 52, z: 43, level: 0 };
  const cactus = { sid: 'cactus_1', x: 53, z: 44, level: 0 };
  expect(cells(mountain)).toHaveLength(9);
  expect(spatialIndex([mountain, cactus], 96, 64).get(44 * 96 + 53)).toEqual([mountain, cactus]);
  expect(footprint(cactus)).toBeNull();
});
test('fixed footprint, level separation, boundary clipping and moved coverage', () => {
  const row = { sid: 'mine_gold', x: 1, z: 1, level: 0 };
  expect(cells({...row, rotation: 10})).toEqual(cells(row));
  expect(spatialIndex([row, {...row, level: 1}], 96, 64).get(97)).toEqual([row]);
  expect(spatialIndex([{...row, x: 95, z: 0}], 96, 64).size).toBe(1);
  expect(spatialIndex([{...row, x: 4}], 96, 64).has(97)).toBe(false);
});
test.skipIf(!process.env.OLDEN_ERA_SPATIAL_FIXTURE)('experimental map contains three anchor objects and both cactus overlaps', async () => {
  const { objects, stats } = await parseMapFile(process.env.OLDEN_ERA_SPATIAL_FIXTURE);
  const index = spatialIndex(createObjectExplorer(objects, stats).preview({}), stats.sizeX, stats.sizeZ);
  expect(index.get(34 * 96 + 33).map(row => row.id).sort((a,b)=>a-b)).toEqual([18,26,46]);
  expect(index.get(42 * 96 + 53).map(row => row.id).sort((a,b)=>a-b)).toEqual([34,89]);
  expect(index.get(44 * 96 + 53).map(row => row.id).sort((a,b)=>a-b)).toEqual([34,90]);
});
