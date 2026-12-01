import { observedFootprint, templateFootprint } from './footprint-catalogue.js';
export { footprints } from './footprint-catalogue.js';
export const placementKey = row => `${row.groupIndex}:${row.index}`;
export function footprint(row) {
  return row.template ? templateFootprint(row.template) : observedFootprint(row.sid, row.version);
}
export function cells(row) {
  const offsets = footprint(row) ?? [];
  // Anchor is always inspectable, including visual-only templates.
  return (offsets.some(([dx, dz]) => dx === 0 && dz === 0) ? offsets : [[0, 0], ...offsets])
    .map(([dx, dz]) => ({ x: row.x + dx, z: row.z + dz }));
}
export function spatialIndex(rows, width, height, level = 0) {
  const tiles = new Map();
  for (const row of rows) {
    if ((row.level ?? 0) !== level) continue;
    for (const { x, z } of cells(row)) {
      if (x < 0 || z < 0 || x >= width || z >= height) continue;
      const node = z * width + x;
      if (!tiles.has(node)) tiles.set(node, []);
      tiles.get(node).push(row);
    }
  }
  return tiles;
}
