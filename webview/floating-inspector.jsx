import React, { useEffect, useRef, useState } from 'react';

const defaults = { x: 32, y: 100, width: 420, height: 420, vertical: false };
function fit(rect) {
  const width = Math.min(Math.max(260, rect.width), window.innerWidth);
  const height = Math.min(Math.max(180, rect.height), window.innerHeight);
  return { ...rect, width, height, x: Math.max(0, Math.min(rect.x, window.innerWidth - width)),
    y: Math.max(0, Math.min(rect.y, window.innerHeight - height)) };
}
export function FloatingInspector({ vscode, open, docked, toggleDock, tab, setTab, tileCount, tileRef, close, children }) {
  const [rect, setRect] = useState(() => fit({ ...defaults, ...vscode.getState()?.floatingInspector }));
  const [minimized, setMinimized] = useState(false);
  const gesture = useRef(null);
  useEffect(() => {
    const resize = () => setRect(previous => fit(previous));
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => { vscode.setState({ ...vscode.getState(), floatingInspector: rect }); }, [rect, vscode]);
  function start(event, edge = 'move') {
    if (docked || event.button !== 0 || event.target.closest('button')) return;
    gesture.current = { x: event.clientX, y: event.clientY, rect, edge };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function move(event) {
    const g = gesture.current;
    if (!g) return;
    const dx = event.clientX - g.x, dy = event.clientY - g.y;
    const next = { ...g.rect };
    if (g.edge === 'move') { next.x += dx; next.y += dy; }
    else {
      if (g.edge.includes('e')) next.width += dx;
      if (g.edge.includes('s')) next.height += dy;
      if (g.edge.includes('w')) { next.width = Math.max(260, next.width - dx); next.x += g.rect.width - next.width; }
      if (g.edge.includes('n')) { next.height = Math.max(180, next.height - dy); next.y += g.rect.height - next.height; }
    }
    setRect(fit(next));
  }
  const handlers = { onPointerMove: move, onLostPointerCapture: () => { gesture.current = null; } };
  return <aside id={open && docked ? 'object-details' : undefined} className="floating-inspector"
    data-docked={docked} role="region" aria-label="Inspector" hidden={!open}
    style={docked ? undefined : { left: rect.x, top: rect.y, width: rect.width, height: minimized ? 'auto' : rect.height }}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
    <div className="floating-inspector-title" onPointerDown={event => start(event)} {...handlers}>
      <strong>Inspector</strong>
      <button type="button" aria-pressed={rect.vertical} onClick={() => setRect(r => ({ ...r, vertical: !r.vertical }))}>
        {rect.vertical ? 'Horizontal tabs' : 'Vertical tabs'}</button>
      <button type="button" title={docked ? 'Restore floating window' : 'Dock to the active layout'}
        onClick={() => { setMinimized(false); toggleDock(); }}>{docked ? 'Float' : 'Dock'}</button>
      {!docked && <button type="button" aria-label={minimized ? 'Restore inspector' : 'Minimize inspector'} onClick={() => setMinimized(v => !v)}>{minimized ? '+' : '−'}</button>}
      <button type="button" aria-label="Close inspector" onClick={close}>×</button>
    </div>
    <div className="floating-inspector-body" data-vertical={rect.vertical} hidden={minimized}>
      <div className="floating-inspector-tabs" aria-label="Inspector views">
        <button type="button" aria-pressed={tab === 'object'} onClick={() => setTab('object')}>Object</button>
        <button type="button" aria-pressed={tab === 'tile'} onClick={() => setTab('tile')}>Tile {tileCount != null ? '(' + tileCount + ')' : ''}</button>
      </div>
      <div className="floating-inspector-content" hidden={tab !== 'object'}>{children}</div>
      <div className="floating-inspector-content" hidden={tab !== 'tile'} ref={tileRef} />
    </div>
    {!docked && !minimized && ['n','s','e','w','ne','nw','se','sw'].map(edge =>
      <div key={edge} className={'inspector-resize resize-' + edge} onPointerDown={event => start(event, edge)} {...handlers} />)}
  </aside>;
}
