const rectangle = (w, h, x = 0, z = 0) =>
  Array.from({ length: w * h }, (_, i) => [x + i % w, z - Math.floor(i / w)]);

const observed = {
  mountain_green_big_3: rectangle(3, 3, -1, 1),
  mountain_green_big_1: rectangle(2, 2),
  hill_autumn_6: rectangle(2, 1),
  barracks_human_7: rectangle(2, 2),
  mine_gold: rectangle(2, 2),
};
export const footprints = Object.freeze(observed);
export function observedFootprint(sid, version) {
  return (!version || version === '0.80.47') && Object.hasOwn(observed, sid) ? observed[sid] : null;
}

// Retain only geometry, never game assets or unrelated template data.
export function normalizeTemplate(raw) {
  const sid = raw?.sid ?? raw?.id;
  if (typeof sid !== 'string' || !sid || sid.length > 256) throw new Error('Invalid object SID');
  const width = raw.sizeX ?? 1, height = raw.sizeZ ?? 1;
  const pivotX = raw.pivotX ?? 0, pivotZ = raw.pivotZ ?? 0;
  if (![width, height, pivotX, pivotZ].every(Number.isSafeInteger) ||
      width < 1 || height < 1 || width > 128 || height > 128 ||
      pivotX < 0 || pivotZ < 0 || pivotX >= width || pivotZ >= height)
    throw new Error('Invalid footprint dimensions or pivot');
  const nodes = raw.nodes ?? [];
  if (!Array.isArray(nodes) || (nodes.length && nodes.length !== width * height) ||
      nodes.some(v => ![0, 1, 2].includes(v))) throw new Error('Invalid footprint cells');
  return { sid, width, height, pivotX, pivotZ, nodes: [...nodes] };
}
export function catalogueFromDefinitions(definitions) {
  const entries = Object.create(null);
  const rejected = [];
  const ambiguous = new Set();
  for (const raw of definitions) {
    try {
      const entry = normalizeTemplate(raw);
      if (ambiguous.has(entry.sid)) continue;
      if (Object.hasOwn(entries, entry.sid)) {
        if (JSON.stringify(entries[entry.sid]) !== JSON.stringify(entry)) {
          delete entries[entry.sid]; ambiguous.add(entry.sid);
          rejected.push(entry.sid + ': conflicting definitions');
        }
      } else entries[entry.sid] = entry;
    } catch (error) { rejected.push(String(raw?.sid ?? raw?.id ?? '?') + ': ' + error.message); }
  }
  return { entries, rejected };
}
export function templateFootprint(template) {
  // Use occupied cells only. Interaction and empty cells do not obscure
  // other placements. Quarter-turns leave coverage fixed per editor evidence.
  return template.nodes.flatMap((value, i) => value === 1
    ? [[i % template.width - template.pivotX, template.pivotZ - Math.floor(i / template.width)]] : []);
}
