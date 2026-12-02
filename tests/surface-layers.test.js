import { expect, test } from 'vitest';
import { parseMapFile } from '../src/parser.js';
import { riverPaths, surfaceFillPaths, surfaceLayers } from '../src/surface-layers.js';

test('uses stored river directions and keeps adjacent unconnected tiles distinct', () => {
  const { rivers } = surfaceLayers({ rivers: [{ nodes: [
    { n: 0, s: 5 }, { n: 1, s: 2, isWaterfall: true },
    { n: 3, s: 8 }, { n: 8, s: 15 },
  ] }] }, 3, 2);
  expect(rivers).toEqual([[0, 5, false], [1, 2, true], [3, 8, false]]);
  const { water, falls } = riverPaths(rivers, 3, 2);
  expect(water).toBe('M0.5 1.5l0.5 0M0.5 1.5l0 -0.5M1.5 1.5l-0.5 0M0.5 0.5l0 0.5');
  expect(falls).toBe('M1.37 1.5h.26');
});

test('keeps terrain runs within rows and omits absent water', () => {
  const { terrain, water, elevation } = surfaceLayers({
    tilesMap: [1, 1, 1, 2, 2, 2], waterMap: [0, 0, 0, 0, 0, 0], levelsMap: [0],
  }, 3, 2);
  expect(surfaceFillPaths(terrain, 3, 2)).toEqual([[1, 'M0 1h3v1h-3z'], [2, 'M0 0h3v1h-3z']]);
  expect(surfaceFillPaths(water, 3, 2)).toEqual([]);
  expect(elevation).toBeNull();
});

test.skipIf(!process.env.OLDEN_ERA_ROAD_FIXTURE)('reads the river bend and shared road crossing from the supplied map', async () => {
  const { adventure, stats } = await parseMapFile(process.env.OLDEN_ERA_ROAD_FIXTURE);
  const { rivers, terrain, water } = surfaceLayers(adventure, stats.sizeX, stats.sizeZ);
  expect(rivers).toHaveLength(26);
  expect(rivers).toContainEqual([43 * 96 + 37, 5, false]);
  expect(rivers).toContainEqual([49 * 96 + 37, 12, false]);
  expect(adventure.roadsMap[49 * 96 + 37]).toBe(2);
  expect(terrain[49 * 96 + 37]).toBe(1);
  expect(water[49 * 96 + 37]).toBe(0);
});
