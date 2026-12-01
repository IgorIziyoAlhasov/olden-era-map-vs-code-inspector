// Only formats covered by the placement round-trip fixtures are writable.
export function editCapabilities(map) {
  const supported = ['0.80.47', '0.82.08'].includes(map.version);
  const { sizeX, sizeZ } = map.stats ?? {};
  const validGrid = Number.isSafeInteger(sizeX) && sizeX > 0 &&
    Number.isSafeInteger(sizeZ) && sizeZ > 0 && Number.isSafeInteger(sizeX * sizeZ);
  const writable = supported && map.sections?.some(section => section.name === 'adventure') &&
    Array.isArray(map.adventure?.objects) && Array.isArray(map.objects);
  return { save: Boolean(writable), move: Boolean(writable && validGrid),
    orientation: Boolean(writable), growth: Boolean(writable), remove: Boolean(writable) };
}
