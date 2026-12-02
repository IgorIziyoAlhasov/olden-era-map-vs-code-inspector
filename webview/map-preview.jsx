import { riverPaths, surfaceFillPaths } from '../src/surface-layers.js';
import { objectTileFlags } from '../src/tile-traversability.js';
import { roadMaterial, roadPaths } from '../src/roads.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mapCursor, placementCursor } from './map-cursors.js';
import { createPortal } from 'react-dom';
import { viewportGeometry, cellVisible } from './map-viewport.js';
import { rulerTicks } from './map-rulers.js';
import { Icon, iconPath, markerIcon } from './icons.jsx';

import { spatialIndex, cells, footprint, placementKey } from '../src/spatial-index.js';

const empty = [];
const samePlacement = (a, b) => Boolean(a && b && a.groupIndex === b.groupIndex && a.index === b.index);

export function MapPreview({ width, height, jump, roads = empty, surface, response, allResponse, version, catalogue, selection, checked, canMove, moves, applyMove, onSelect, tileTarget, onTile, onTileCount }) {
  const [showRivers, setShowRivers] = useState(true);
  const [showTerrain, setShowTerrain] = useState(false);
  const riverTiles = useMemo(() => new Map((surface?.rivers ?? empty).map(row => [row[0], row])), [surface]);
  const riverGeometry = useMemo(() => showRivers && surface?.rivers?.length
    ? riverPaths(surface.rivers, width, height) : null, [surface, width, height, showRivers]);
  const terrainGeometry = useMemo(() => showTerrain
    ? surfaceFillPaths(surface?.terrain, width, height) : empty, [surface, width, height, showTerrain]);
  const waterGeometry = useMemo(() => showTerrain
    ? surfaceFillPaths(surface?.water, width, height) : empty, [surface, width, height, showTerrain]);
  const [showTraversal, setShowTraversal] = useState(false);
  const [showRoads, setShowRoads] = useState(true);
  const roadTiles = useMemo(() => new Map(roads), [roads]);
  const roadGeometry = useMemo(() => showRoads ? roadPaths(roads, width, height) : null,
    [roads, width, height, showRoads]);
  const [activeTile, setActiveTile] = useState(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [badges, setBadges] = useState(true);
  const [hovered, setHovered] = useState(null);
  const [dragObject, setDragObject] = useState(null);
  const [tileX, setTileX] = useState('');
  const [tileZ, setTileZ] = useState('');
  const [tileError, setTileError] = useState('');
  const [camera, setCamera] = useState(null);
  const [moveMode, setMoveMode] = useState(false);
  const [hoverTile, setHoverTile] = useState(null);
  const drag = useRef(null);
  const svg = useRef(null);
  const completedJump = useRef(null);
  const view = camera ?? { x: 0, y: 0, zoom: 1 };
  const bounds = useMemo(() => viewportGeometry({ width, height, viewport, view }), [width, height, viewport, view.x, view.y, view.zoom]);
  const rows = response?.result ?? empty;
  const allRows = allResponse?.result ?? rows;
  const effective = useMemo(() => allRows.map(row => {
    const edit = moves.get(placementKey(row));
    return { ...row, version, template: catalogue?.version === version && Object.hasOwn(catalogue.entries, row.sid) ? catalogue.entries[row.sid] : null,
      ...(edit?.node !== undefined ? { x: edit.x, z: edit.z } : {}),
      ...(edit?.rotation !== undefined ? { rotation: edit.rotation + (edit.mirrored ? 10 : 0) } : {}),
    };
  }), [allRows, moves, version, catalogue]);
  const traversal = useMemo(() => objectTileFlags(effective, width, height), [effective, width, height]);
  const traversalPaths = useMemo(() => {
    if (!showTraversal) return null;
    const blocked = [], interaction = [];
    for (const [node, flags] of traversal) {
      const cell = `M${node % width} ${height - 1 - Math.floor(node / width)}h1v1h-1z`;
      if (flags & 1) blocked.push(cell);
      if (flags & 2) interaction.push(cell);
    }
    return { blocked: blocked.join(''), interaction: interaction.join('') };
  }, [showTraversal, traversal, width, height]);
  const matching = useMemo(() => new Set(rows.map(placementKey)), [rows]);
  const visible = useMemo(() => effective.filter(row => matching.has(placementKey(row))), [effective, matching]);
  const tiles = useMemo(() => spatialIndex(effective, width, height), [effective, width, height]);
  const visibleTiles = useMemo(() => spatialIndex(visible, width, height), [visible, width, height]);
  const pathFor = points => points.map(({ x, z }) =>
    `M${x} ${height - 1 - z}h1v1h-1z`).join('');
  const markers = useMemo(() => Array.from(visibleTiles.keys(), node =>
    `M${node % width + .18} ${height - Math.floor(node / width) - .82}h.64v.64h-.64z`).join(''), [visibleTiles, width, height]);
  const selected = effective.find(row => samePlacement(row, selection));
  const appliedMove = selection && moves.get(placementKey(selection));
  const visibleGlyphs = useMemo(() => {
    if (width / view.zoom > 80 || height / view.zoom > 80) return [];
    const glyphs = [];
    const anchors = new Set();
    for (const row of visible) {
      const y = height - 1 - row.z;
      const key = row.z * width + row.x;
      if (anchors.has(key) || !cellVisible(bounds, row.x, y)) continue;
      anchors.add(key);
      glyphs.push({ row, y, icon: markerIcon(row.sid) });
      if (glyphs.length > 350) return [];
    }
    return glyphs;
  }, [visible, width, height, bounds, view.zoom]);
  const checkedTiles = effective.filter(row => checked.has(placementKey(row))).flatMap(cells);
  const activeRiver = activeTile && riverTiles.get(activeTile.node);
  const tileFlags = activeTile ? traversal.get(activeTile.node) ?? 0 : 0;
  const hasTraversal = Boolean(catalogue && catalogue.version === version);
  const stack = activeTile ? tiles.get(activeTile.node) ?? empty : empty;
  useEffect(() => { onTileCount(activeTile ? stack.length : null); }, [activeTile, stack.length, onTileCount]);
  const overlapBadges = useMemo(() => {
    if (!badges || width / view.zoom > 80 || height / view.zoom > 80) return [];
    return Array.from(tiles).filter(([node, items]) => items.length > 1 &&
      visibleTiles.has(node) && cellVisible(bounds, node % width, height - 1 - Math.floor(node / width))).slice(0, 350);
  }, [badges, tiles, visibleTiles, width, height, bounds, view.zoom]);
  const centerOn = useCallback((x, z, spanX = 1, spanZ = 1) => {
    setCamera(current => {
      const maxZoom = Math.max(1, Math.min(32, width / (spanX + 2), height / (spanZ + 2)));
      const targetZoom = Math.min(maxZoom, Math.max(current?.zoom ?? 1, Math.max(width, height) / 24));
      return { x: x + .5 - width / targetZoom / 2,
        y: height - z - .5 - height / targetZoom / 2, zoom: targetZoom };
    });
  }, [width, height]);
  useEffect(() => {
    if (!jump || completedJump.current === jump) return;
    completedJump.current = jump;
    const template = catalogue?.version === version && Object.hasOwn(catalogue.entries, jump.sid)
      ? catalogue.entries[jump.sid] : null;
    const points = cells({ ...jump, version, template });
    const xs = points.map(point => point.x), zs = points.map(point => point.z);
    const left = Math.min(...xs), right = Math.max(...xs);
    const bottom = Math.min(...zs), top = Math.max(...zs);
    centerOn((left + right) / 2, (bottom + top) / 2, right - left + 1, top - bottom + 1);
    setActiveTile({ x: jump.x, z: jump.z, node: jump.z * width + jump.x });
    setHovered(null);
    svg.current?.focus({ preventScroll: true });
  }, [jump, width, centerOn, catalogue, version]);
  function goToTile(event) {
    event.preventDefault();
    const x = Number(tileX), z = Number(tileZ);
    if (!/^\d+$/.test(tileX.trim()) || !/^\d+$/.test(tileZ.trim()) ||
        !Number.isSafeInteger(x) || !Number.isSafeInteger(z) || x >= width || z >= height) {
      setTileError(`Enter X from 0 to ${width - 1} and Z from 0 to ${height - 1}.`);
      return;
    }
    const tile = { x, z, node: z * width + x };
    setTileError('');
    setHovered(null);
    setActiveTile(tile);
    centerOn(x, z);
    onTile(tile, tiles.get(tile.node)?.length ?? 0, true);
  }
  const zoom = useCallback((factor, anchor) => {
    setCamera(current => {
      const { x, y, zoom } = current ?? { x: 0, y: 0, zoom: 1 };
      const next = Math.max(1, Math.min(32, zoom * factor));
      const pivot = anchor ?? { x: x + width / zoom / 2, y: y + height / zoom / 2 };
      return { x: pivot.x - (pivot.x - x) * zoom / next,
        y: pivot.y - (pivot.y - y) * zoom / next, zoom: next };
    });
  }, [width, height]);
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    function wheel(event) {
      event.preventDefault();
      if (drag.current || !event.deltaY) return;
      const matrix = element.getScreenCTM()?.inverse();
      if (matrix) zoom(event.deltaY < 0 ? 1.2 : 1 / 1.2, point(event, matrix));
    }
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [zoom, response?.error]);
  function tileAt({ x, y }) {
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    const column = Math.floor(x);
    const z = height - 1 - Math.floor(y);
    return { x: column, z, node: z * width + column };
  }
  const destination = hoverTile ?? selection?.destination;
  function point(event, matrix) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
  }
  function updateHoverCursor(event) {
    const element = svg.current;
    const matrix = element?.getScreenCTM()?.inverse();
    if (!matrix) return;
    const tile = tileAt(point(event, matrix));
    const stack = tile && tiles.get(tile.node);
    const row = stack && (stack.find(item => samePlacement(item, selection)) ?? stack[0]);
    element.style.cursor = row && canMove && moveMode
      ? mapCursor('move-object', 'move') : placementCursor(row);
  }
  function start(event) {
    if (event.button !== 0) return;
    const matrix = svg.current.getScreenCTM()?.inverse();
    if (!matrix) return;
    svg.current.focus();
    const origin = point(event, matrix);
    const tile = tileAt(origin);
    const stack = tile && tiles.get(tile.node);
    const object = canMove && moveMode && stack &&
      (stack.find(row => samePlacement(row, selection)) ?? (stack.length === 1 && matching.has(placementKey(stack[0])) ? stack[0] : null));
    setDragObject(object || null);
    drag.current = { matrix, start: origin, view, object, grab: object && tile ? { x: tile.x - object.x, z: tile.z - object.z } : null, pointerId: event.pointerId,
      clientX: event.clientX, clientY: event.clientY, moved: false };
    svg.current.setPointerCapture(event.pointerId);
  }
  function destinationAt(point, active) {
    const tile = tileAt(point);
    if (!tile || !active.grab) return tile;
    const x = tile.x - active.grab.x, z = tile.z - active.grab.z;
    const target = { x, z, node: z * width + x };
    return cells({ ...active.object, ...target }).every(cell =>
      cell.x >= 0 && cell.z >= 0 && cell.x < width && cell.z < height) ? target : null;
  }
  function move(event) {
    const active = drag.current;
    if (!active) {
      updateHoverCursor(event);
      return;
    }
    if (active.pointerId !== event.pointerId) return;
    active.moved ||= Math.hypot(event.clientX - active.clientX, event.clientY - active.clientY) >= 4;
    if (!active.moved) return;
    const current = point(event, active.matrix);
    if (active.object) {
      const tile = destinationAt(current, active);
      svg.current.style.cursor = tile ? mapCursor('move-object', 'move') : mapCursor('move-blocked', 'not-allowed');
      setHoverTile(tile);
      return;
    }
    svg.current.style.cursor = mapCursor('panning', 'grabbing');
    setCamera({ ...active.view, x: active.view.x + active.start.x - current.x,
      y: active.view.y + active.start.y - current.y });
  }
  function end(event) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    drag.current = null;
    updateHoverCursor(event);
    setHoverTile(null);
    setDragObject(null);
    const tile = active.moved && active.object ? destinationAt(point(event, active.matrix), active) : tileAt(point(event, active.matrix));
    if (!tile) return;
    if (active.moved) {
      const row = active.object;
      if (row && (row.x !== tile.x || row.z !== tile.z)) {
        const origin = allRows.find(candidate => samePlacement(candidate, row));
        onSelect({ ...row, originalNode: moves.get(`${row.groupIndex}:${row.index}`)?.originalNode ?? (origin.z * width + origin.x), destination: tile }, svg.current);
      }
      return;
    }
    const stack = tiles.get(tile.node);
    setActiveTile(tile);
    onTile(tile, stack?.length ?? 0);
    setHovered(null);
    if (!stack?.length) { onSelect(null, svg.current); return; }
    const additive = event.ctrlKey || event.metaKey;
    if (stack.length === 1 || additive) {
      const next = stack[(stack.findIndex(row => samePlacement(row, selection)) + 1) % stack.length];
      onSelect(next, svg.current, additive, stack.length > 1);
    } else if (!stack.some(row => samePlacement(row, selection))) onSelect(null, svg.current);
  }
  const hasCanvas = !response?.error && width > 0 && height > 0;
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setViewport({ width: contentRect.width, height: contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasCanvas]);
  const ticks = rulerTicks({ width, height, viewport, view, selected });
  return <div className="results-pane map-preview">
    <div className="pane-heading map-heading"><h2><Icon name="controls/compass" />Map preview</h2>
      <span>{width} × {height} · Level 0</span></div>
    <div className="map-toolbar">
      <button type="button" aria-pressed={showTerrain} disabled={!surface?.terrain && !surface?.water}
        onClick={() => setShowTerrain(value => !value)}>Terrain</button>
      <button type="button" aria-pressed={showRivers && riverTiles.size > 0} disabled={!riverTiles.size}
        onClick={() => setShowRivers(value => !value)}>Rivers</button>
      <button type="button" aria-pressed={showRoads} disabled={!roads.length}
        onClick={() => setShowRoads(value => !value)}>Roads</button>
      <button type="button" aria-pressed={showTraversal && hasTraversal} disabled={!hasTraversal}
        title={hasTraversal ? 'Show blocked and interaction cells from object definitions' : 'Import a matching footprint catalogue first'}
        onClick={() => setShowTraversal(value => !value)}>Object Traversal</button>
      {showTraversal && hasTraversal && <span className="map-traversal-legend">
        <span>Blocked</span><span>Interaction</span>
      </span>}
      <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.5)} disabled={!!response?.error}><Icon name="controls/zoom-in" /></button>
      <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => zoom(1 / 1.5)} disabled={!!response?.error}><Icon name="controls/zoom-out" /></button>
      <button type="button" aria-label="Fit map" title="Fit map" onClick={() => setCamera(null)}><Icon name="controls/fit-map" /></button>
      {canMove && <button type="button" aria-pressed={moveMode}
        onClick={() => setMoveMode(value => !value)}><Icon name="controls/move-objects" />Move objects</button>}
      {selection?.destination && <>
        <button type="button" onClick={() => applyMove(selection.destination)}>Apply move</button>
        <button type="button" onClick={() => onSelect({
          ...selection, destination: undefined,
        }, svg.current)}>Discard move</button>
      </>}
      {appliedMove?.node !== undefined && !selection.destination && <button type="button"
        onClick={() => applyMove(null)}>Undo move</button>}
      <button type="button" aria-pressed={badges} onClick={() => setBadges(value => !value)}>Overlap counts</button>
      {selected && <span>X {selected.x}, Z {selected.z}</span>}
    </div>
    {width > 0 && height > 0 && <form className="map-coordinate-form" onSubmit={goToTile}>
      <label>X <input inputMode="numeric" value={tileX} onChange={event => { setTileX(event.target.value); setTileError(''); }} /></label>
      <label>Z <input inputMode="numeric" value={tileZ} onChange={event => { setTileZ(event.target.value); setTileError(''); }} /></label>
      <button type="submit">Go to Tile</button>
      {tileError && <span role="alert">{tileError}</span>}
    </form>}
    {!response && <p role="status">Loading placements…</p>}
    {response?.error && <p role="alert">{response.error}</p>}
    {response?.result && rows.length === 0 && <p role="status">No matching placements on level 0.</p>}
    {hasCanvas && <div className="map-with-rulers">
      <div className="ruler-corner" aria-hidden="true">X/Z</div>
      <div className="map-ruler ruler-x" aria-hidden="true">
        {ticks.x.map(tick => <span key={tick.value} className={tick.active ? 'ruler-active' : undefined}
          style={{ left: tick.pixel }}>{tick.value}</span>)}
      </div>
      <div className="map-ruler ruler-z" aria-hidden="true">
        {ticks.z.map(tick => <span key={tick.value} className={tick.active ? 'ruler-active' : undefined}
          style={{ top: tick.pixel }}>{tick.value}</span>)}
      </div>
      <svg className="map-canvas" ref={svg} tabIndex={0} aria-label="Surface map preview. Scroll to zoom. Drag to pan, or drag a marker when Move objects is on."
        viewBox={`${view.x} ${view.y} ${width / view.zoom} ${height / view.zoom}`}
        style={{ '--map-pointer': mapCursor('map-pointer') }}
        onPointerEnter={updateHoverCursor} onPointerDown={start} onPointerMove={move} onPointerUp={end}
        onPointerLeave={() => { if (!drag.current) svg.current.style.cursor = ''; }}
        onLostPointerCapture={() => {
          if (!drag.current) return;
          drag.current = null;
          svg.current.style.cursor = '';
          setHoverTile(null);
          setDragObject(null);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') { setActiveTile(null); setHovered(null); onTile(null, 0); onSelect(null, svg.current); return; }
          const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
          const direction = Object.hasOwn(directions, event.key) && directions[event.key];
          if (!direction) return;
          event.preventDefault();
          setCamera({ ...view, x: view.x + direction[0] * width / view.zoom / 10,
            y: view.y + direction[1] * height / view.zoom / 10 });
        }}>
        <defs>
          <pattern id="map-grid" width="1" height="1" patternUnits="userSpaceOnUse">
            <path d="M 0 1 V 0 H 1" className="map-grid-line" />
          </pattern>
        </defs>
        <rect width={width} height={height} className="map-ground" />
        <g pointerEvents="none" aria-hidden="true">
          {terrainGeometry.map(([code, d]) => <path key={code} d={d} className={`terrain-fill terrain-${code}`} />)}
          {waterGeometry.map(([code, d]) => <path key={code} d={d} className={code === 6 ? 'water-fill lava-fill' : 'water-fill'} />)}
        </g>
        <rect width={width} height={height} fill="url(#map-grid)" />
        {riverGeometry && <g className="map-rivers" aria-hidden="true">
          <path d={riverGeometry.water} />
          <path className="map-waterfalls" d={riverGeometry.falls} />
        </g>}
        {roadGeometry && <g className="map-roads" aria-hidden="true">
          {Object.entries(roadGeometry).map(([material, path]) => path &&
            <path key={material} className={`map-road-${material}`} d={path} />)}
        </g>}
        {traversalPaths && <g className="map-traversal" aria-hidden="true">
          <path className="map-traversal-blocked" d={traversalPaths.blocked} />
          <path className="map-traversal-interaction" d={traversalPaths.interaction} />
        </g>}
        <path className="map-footprints" d={pathFor(visible.filter(footprint).flatMap(cells))} />
        {!visibleGlyphs.length && <path className="map-markers" d={markers} />}
        {checkedTiles.length > 0 && <path className="map-checked" d={checkedTiles.map(row =>
          `M${row.x} ${height - 1 - row.z}h1v1h-1z`).join('')} />}
        {visibleGlyphs.map(({ row, y, icon }) => <path key={`${row.x}:${y}`} className="map-glyph"
          d={iconPath(icon)} transform={`translate(${row.x} ${y}) scale(.0625)`} />)}
        {activeTile && <rect x={activeTile.x} y={height - 1 - activeTile.z} width="1" height="1" className="map-destination" />}
        {selected && <path d={pathFor(cells(selected))} className="map-selected" />}
        {hovered && <path d={pathFor(cells(hovered))} className="map-selected" />}
        {destination && (dragObject || selected) && <path d={pathFor(cells({ ...(dragObject || selected), ...destination }))} className="map-destination" />}
        {overlapBadges.map(([node, items]) => <g key={node} pointerEvents="none" transform={`translate(${node % width + .8} ${height - Math.floor(node / width) - .2})`}>
          <circle r=".19" className="map-overlap-badge" /><text className="map-overlap-count" textAnchor="middle" dominantBaseline="central">{items.length}</text>
        </g>)}
      </svg>
    </div>}
    {activeTile && tileTarget && createPortal(<section className="tile-inspector" aria-label="Tile inspector" onKeyDown={event => {
      if (event.key === 'Escape') { setActiveTile(null); setHovered(null); onTile(null, 0); onSelect(null, svg.current); svg.current?.focus(); }
    }}>
      <div className="pane-heading"><strong>Tile ({activeTile.x}, {activeTile.z}) · Node {activeTile.node} · Level 0</strong></div>
      {Number.isSafeInteger(surface?.terrain?.[activeTile.node]) && <p>Terrain ID {surface.terrain[activeTile.node]}</p>}
      {surface?.water?.[activeTile.node] > 0 && <p>Water ID {surface.water[activeTile.node]}</p>}
      {Number.isSafeInteger(surface?.elevation?.[activeTile.node]) && <p>Elevation {surface.elevation[activeTile.node]}</p>}
      {surface?.climbs?.[activeTile.node] > 0 && <p>Climb code {surface.climbs[activeTile.node]}</p>}
      {activeRiver && <p>{activeRiver[2] ? 'River with waterfall' : 'River'}</p>}
      {roadTiles.has(activeTile.node) && <p>Road: {roadMaterial(roadTiles.get(activeTile.node))}
        {' · ID '}{roadTiles.get(activeTile.node)}</p>}
      {hasTraversal && <p>Object traversal · {tileFlags === 3 ? 'Blocked and interaction markers overlap'
        : tileFlags === 1 ? 'Blocked by object data' : tileFlags === 2 ? 'Interaction cell' : 'No known object marker'}</p>}
      <p>{allResponse?.result ? `${stack.filter(row => matching.has(placementKey(row))).length} matching / ${stack.length} known objects` : allResponse?.error ? "Full tile membership unavailable" : "Loading all tile objects…"}</p>
      {!stack.length && <p>No known objects at this tile.</p>}
      {stack.map(row => <button type="button" key={placementKey(row)} aria-pressed={samePlacement(row, selection)}
        onMouseEnter={() => setHovered(row)} onMouseLeave={() => setHovered(null)}
        onFocus={() => setHovered(row)} onBlur={() => setHovered(null)}
        onClick={event => onSelect(row, event.currentTarget, event.ctrlKey || event.metaKey)}>
        <Icon name={markerIcon(row.sid)} /> {row.sid} · ID {row.id} · ({row.x}, {row.z}) · {row.x === activeTile.x && row.z === activeTile.z ? 'Anchored here' : 'Covers this tile'}{!footprint(row) ? ' · Coverage unknown' : row.template ? ' · Local definition' : ' · Verified overlay'}
      </button>)}
    </section>, tileTarget)}
  </div>;
}
