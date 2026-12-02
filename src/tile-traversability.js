import { decodePlacementOrientation } from './placement-orientation.js';

export function objectTileFlags(rows, width, height) {
  const flags = new Map();
  for (const row of rows) {
    const template = row.template;
    if (!template || row.level !== 0) continue;
    const mirrored = decodePlacementOrientation(row.rotation)?.mirrored;
    let left = template.width, right = -1;
    if (mirrored) {
      for (const [i, value] of template.nodes.entries()) {
        if (value !== 1) continue;
        const column = i % template.width;
        left = Math.min(left, column);
        right = Math.max(right, column);
      }
    }
    for (const [i, value] of template.nodes.entries()) {
      if (value !== 1 && value !== 2) continue;
      const column = i % template.width;
      // The gold-mine pair preserves its solid rectangle while its entrances flip.
      // Solid footprint behavior stays consistent with the existing spatial index.
      const localX = mirrored && value === 2 && right >= 0 ? left + right - column : column;
      const x = row.x + localX - template.pivotX;
      const z = row.z + template.pivotZ - Math.floor(i / template.width);
      if (x < 0 || x >= width || z < 0 || z >= height) continue;
      const node = z * width + x;
      flags.set(node, (flags.get(node) ?? 0) | value);
    }
  }
  return flags;
}
