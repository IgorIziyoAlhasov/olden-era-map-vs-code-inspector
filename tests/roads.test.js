import { expect, test } from 'vitest';
import { roadPaths, surfaceRoads } from '../src/roads.js';
import { parseMapFile } from '../src/parser.js';

test('extracts road IDs from a rectangular surface grid and rejects mismatched layers', () => {
  expect(surfaceRoads([0, 1, -1, 2, 3, '2'], 3, 2)).toEqual([[1, 1], [3, 2], [4, 3]]);
  expect(surfaceRoads([0, 1], 3, 2)).toEqual([]);
  expect(surfaceRoads(undefined, 3, 2)).toEqual([]);
});

test('connects seams and diagonal steps without cutting a corner or wrapping rows', () => {
  const paths = roadPaths([[0, 1], [1, 2], [4, 2], [8, 2], [9, 5]], 3, 4);
  expect(paths.dirt).toBe('M0.5 3.5l0.5 0');
  expect(paths.stone).toContain('M1.5 3.5l0 -0.5');
  expect(paths.stone).toContain('M1.5 2.5l0.5 -0.5');
  expect(paths.stone).not.toContain('M2.5 1.5l0.5 -0.5');
  expect(paths.unknown).toBe('M0.42 0.5h0.16');
});

test.skipIf(!process.env.OLDEN_ERA_ROAD_FIXTURE)('decodes the 60 stone tiles of the editor-authored road fixture', async () => {
  const { adventure, stats } = await parseMapFile(process.env.OLDEN_ERA_ROAD_FIXTURE);
  const roads = surfaceRoads(adventure.roadsMap, stats.sizeX, stats.sizeZ);
  expect(roads).toHaveLength(60);
  expect(roads.every(([, code]) => code === 2)).toBe(true);
  expect(new Map(roads).get(49 * stats.sizeX + 37)).toBe(2);
});
