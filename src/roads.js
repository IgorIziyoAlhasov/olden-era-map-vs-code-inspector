// Surface road codes are stored per tile. Preserve unknown positive IDs so
// the inspector can show their location without guessing their material.
export function surfaceRoads(layer, width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || !Array.isArray(layer) ||
      !Number.isSafeInteger(width * height) || layer.length !== width * height) return [];
  const entries = [];
  for (let node = 0; node < layer.length; node++) {
    const code = layer[node];
    if (Number.isSafeInteger(code) && code > 0) entries.push([node, code]);
  }
  return entries;
}

export function roadMaterial(code) {
  if (code === 1) return 'dirt';
  if (code === 2) return 'stone';
  return 'unknown';
}

export function roadPaths(roads, width, height) {
  const tiles = new Map(roads);
  const paths = { dirt: [], stone: [], unknown: [] };
  const neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]];
  function hasRoad(x, z) {
    return x >= 0 && x < width && z >= 0 && z < height && tiles.has(z * width + x);
  }
  for (const [node, code] of tiles) {
    const x = node % width, z = Math.floor(node / width);
    const cx = x + 0.5, cy = height - z - 0.5;
    const path = paths[roadMaterial(code)];
    let connected = false;
    for (const [dx, dz] of neighbors) {
      if (!hasRoad(x + dx, z + dz)) continue;
      // Diagonal-only steps are visible in the editor. Avoid drawing a
      // shortcut across a corner already linked through an adjacent tile.
      if (dx && dz && (hasRoad(x + dx, z) || hasRoad(x, z + dz))) continue;
      path.push(`M${cx} ${cy}l${dx / 2} ${-dz / 2}`);
      connected = true;
    }
    if (!connected) path.push(`M${cx - 0.08} ${cy}h0.16`);
  }
  return Object.fromEntries(Object.entries(paths).map(([material, segments]) => [material, segments.join('')]));
}
