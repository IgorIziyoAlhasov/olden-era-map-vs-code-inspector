const rectangle = (w, h, x = 0, z = 0) =>
  Array.from({ length: w * h }, (_, i) => [x + i % w, z - Math.floor(i / w)]);

// Editor overlay evidence, map format 0.80.47. These are coverage cells,
// not collision or interaction rules. Rotation does not transform them.
export const footprints = Object.freeze({
  mountain_green_big_3: rectangle(3, 3, -1, 1),
  mountain_green_big_1: rectangle(2, 2),
  hill_autumn_6: rectangle(2, 1),
  barracks_human_7: rectangle(2, 2),
  mine_gold: rectangle(2, 2),
});
export const placementKey = row => `${row.groupIndex}:${row.index}`;
export function footprint(row) {
  return Object.hasOwn(footprints, row.sid) ? footprints[row.sid] : null;
}
export function cells(row) {
  return (footprint(row) ?? [[0, 0]]).map(([dx, dz]) => ({ x: row.x + dx, z: row.z + dz }));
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
