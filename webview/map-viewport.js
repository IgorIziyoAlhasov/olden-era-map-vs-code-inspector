export function viewportGeometry({ width, height, viewport, view }) {
  const viewWidth = width / view.zoom, viewHeight = height / view.zoom;
  const scale = Math.min(viewport.width / viewWidth, viewport.height / viewHeight);
  if (!Number.isFinite(scale) || scale <= 0) return null;
  const insetX = (viewport.width - viewWidth * scale) / 2;
  const insetY = (viewport.height - viewHeight * scale) / 2;
  return { scale, viewWidth, viewHeight, insetX, insetY,
    left: view.x - insetX / scale, top: view.y - insetY / scale,
    right: view.x + viewWidth + insetX / scale,
    bottom: view.y + viewHeight + insetY / scale };
}
export function cellVisible(bounds, x, y) {
  return !bounds || (x + 1 >= bounds.left && x <= bounds.right &&
    y + 1 >= bounds.top && y <= bounds.bottom);
}
