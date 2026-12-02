import { expect, test } from 'vitest';
import { normalizeTemplate } from '../src/footprint-catalogue.js';
import { objectTileFlags } from '../src/tile-traversability.js';

test('mirrors the mine interaction cells without shifting the occupied rectangle', () => {
  const template = normalizeTemplate({
    id: 'fixture', sizeX: 3, sizeZ: 3, nodes: [1, 1, 0, 1, 1, 2, 0, 2, 2],
  });
  const row = { x: 4, z: 5, level: 0, rotation: 0, template };
  const normal = objectTileFlags([row], 10, 10);
  const mirrored = objectTileFlags([{ ...row, rotation: 10 }], 10, 10);
  expect([...normal].filter(([, flag]) => flag === 1)).toEqual([...mirrored].filter(([, flag]) => flag === 1));
  expect(normal.get(46)).toBe(2);
  expect(mirrored.get(46)).toBeUndefined();
  expect(mirrored.get(43)).toBe(2);
});

test('combines contributors and clips off-grid and off-level markers', () => {
  const placement = (x, z, value, level = 0) => ({
    x, z, level, rotation: 0, template: normalizeTemplate({ id: 'fixture', nodes: [value] }),
  });
  expect([...objectTileFlags([
    placement(0, 0, 1), placement(0, 0, 2), placement(-1, 1, 2), placement(1, 0, 1, 1),
    { x: 1, z: 1, level: 0 },
  ], 2, 2)]).toEqual([[0, 3]]);
});
