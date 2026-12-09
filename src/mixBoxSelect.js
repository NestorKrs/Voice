// Pure box-select geometry for the Mixer SFX/music lanes. No DOM and no
// mutation: a box is { left, top, right, bottom } in client pixels; the
// portal renders it fixed, so no coordinate conversion is needed.
export function normalizeBox(box) {
  if (!box || typeof box !== 'object') return null;
  const { x0, y0, x1, y1 } = box;
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) return null;
  return {
    left: Math.min(x0, x1),
    top: Math.min(y0, y1),
    right: Math.max(x0, x1),
    bottom: Math.max(y0, y1),
  };
}

export function boxStyle(box) {
  if (!box) return null;
  const { left, top, right, bottom } = box;
  if (!Number.isFinite(left) || !Number.isFinite(top) || !Number.isFinite(right) || !Number.isFinite(bottom)) return null;
  return { left, top, width: right - left, height: bottom - top };
}

export function boxExceeded(x0, y0, x1, y1, threshold = 4) {
  return Math.abs(x1 - x0) >= threshold || Math.abs(y1 - y0) >= threshold;
}

export function rectsIntersect(a, b) {
  const aWidth = a.right - a.left;
  const aHeight = a.bottom - a.top;
  const bWidth = b.right - b.left;
  const bHeight = b.bottom - b.top;
  return aWidth > 0 && aHeight > 0 && bWidth > 0 && bHeight > 0
    && a.left < b.right && b.left < a.right
    && a.top < b.bottom && b.top < a.bottom;
}

export function hitItems(box, items) {
  if (!box || !items) return [];
  return items
    .filter((item) => item && item.rect && rectsIntersect(box, item.rect))
    .map((item) => item.id);
}

export function mergeSelection(current, hits, additive) {
  if (!additive) return Array.isArray(hits) ? hits.slice() : [];
  const base = Array.isArray(current) ? current : [];
  const added = Array.isArray(hits) ? hits : [];
  const merged = base.slice();
  const seen = new Set(merged);
  for (const id of added) {
    if (!seen.has(id)) {
      merged.push(id);
      seen.add(id);
    }
  }
  return merged;
}

export function isInteractiveTarget(tagName, role, flags) {
  const opts = flags || {};
  const tag = String(tagName || '').toUpperCase();
  const roleName = String(role || '').toLowerCase();
  if (opts.noBox) return true;
  if (opts.contentEditable) return true;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'OPTION'].includes(tag)) return true;
  return ['slider', 'button', 'treeitem', 'tab', 'menuitem'].includes(roleName);
}