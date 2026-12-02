export function surfaceLayers(adventure, width, height) {
  const area = width * height;
  if (!Number.isSafeInteger(area) || area < 1) return {};
  const layer = value => Array.isArray(value) && value.length === area ? value : null;
  const rivers = new Map();
  for (const river of Array.isArray(adventure.rivers) ? adventure.rivers : []) {
    for (const entry of Array.isArray(river?.nodes) ? river.nodes : []) {
      if (!Number.isSafeInteger(entry?.n) || entry.n < 0 || entry.n >= area ||
          !Number.isInteger(entry.s) || entry.s < 0 || entry.s > 15) continue;
      const previous = rivers.get(entry.n);
      rivers.set(entry.n, [entry.n, (previous?.[1] ?? 0) | entry.s,
        previous?.[2] === true || entry.isWaterfall === true]);
    }
  }
  return { terrain: layer(adventure.tilesMap), water: layer(adventure.waterMap),
    elevation: layer(adventure.levelsMap), climbs: layer(adventure.climbsMap),
    rivers: [...rivers.values()] };
}

export function surfaceFillPaths(layer, width, height) {
  const paths = new Map();
  if (!layer) return [];
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const code = layer[z * width + x];
      let end = x + 1;
      while (end < width && layer[z * width + end] === code) end++;
      if (Number.isSafeInteger(code) && code > 0) {
        const segment = `M${x} ${height - 1 - z}h${end - x}v1h-${end - x}z`;
        if (!paths.has(code)) paths.set(code, []);
        paths.get(code).push(segment);
      }
      x = end;
    }
  }
  return [...paths].map(([code, pieces]) => [code, pieces.join('')]);
}

export function riverPaths(rivers, width, height) {
  const water = [], falls = [];
  const directions = [[1, .5, 0], [2, -.5, 0], [4, 0, -.5], [8, 0, .5]];
  for (const [node, mask, waterfall] of rivers) {
    const x = node % width + .5, y = height - Math.floor(node / width) - .5;
    for (const [bit, dx, dy] of directions) {
      if (mask & bit) water.push(`M${x} ${y}l${dx} ${dy}`);
    }
    if (mask === 0) water.push(`M${x - .08} ${y}h.16`);
    if (waterfall) falls.push(`M${x - .13} ${y}h.26`);
  }
  return { water: water.join(''), falls: falls.join('') };
}
