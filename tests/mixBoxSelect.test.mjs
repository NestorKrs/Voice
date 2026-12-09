import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeBox, boxExceeded, rectsIntersect, hitItems, mergeSelection, isInteractiveTarget, boxStyle } from '../src/mixBoxSelect.js';

test('normalizeBox orders reversed corners', () => {
  assert.deepEqual(normalizeBox({ x0: 10, y0: 20, x1: 4, y1: 8 }), { left: 4, top: 8, right: 10, bottom: 20 });
  assert.deepEqual(normalizeBox({ x0: 4, y0: 8, x1: 10, y1: 20 }), { left: 4, top: 8, right: 10, bottom: 20 });
  assert.deepEqual(normalizeBox({ x0: 5, y0: 5, x1: 5, y1: 5 }), { left: 5, top: 5, right: 5, bottom: 5 });
});

test('normalizeBox returns null for non-finite input', () => {
  assert.equal(normalizeBox({ x0: 0, y0: 0, x1: Number.NaN, y1: 1 }), null);
  assert.equal(normalizeBox({ x0: 0, y0: 0, x1: Infinity, y1: 1 }), null);
  assert.equal(normalizeBox({ x0: 0, y0: 0, x1: 1, y1: -Infinity }), null);
  assert.equal(normalizeBox(null), null);
  assert.equal(normalizeBox(undefined), null);
});

test('boxExceeded uses 4 px on either axis', () => {
  assert.equal(boxExceeded(0, 0, 3, 0), false);
  assert.equal(boxExceeded(0, 0, 4, 0), true);
  assert.equal(boxExceeded(0, 0, 0, 3), false);
  assert.equal(boxExceeded(0, 0, 0, 4), true);
  assert.equal(boxExceeded(0, 0, 3, 3), false);
  assert.equal(boxExceeded(0, 0, 3, 4), true);
  assert.equal(boxExceeded(10, 10, 8, 10, 3), false);
  assert.equal(boxExceeded(10, 10, 7, 10, 3), true);
});

test('rectsIntersect requires strict overlap on both axes', () => {
  const box = { left: 0, top: 0, right: 50, bottom: 50 };
  assert.equal(rectsIntersect(box, { left: 25, top: 25, right: 75, bottom: 75 }), true);
  assert.equal(rectsIntersect(box, { left: 50, top: 0, right: 80, bottom: 50 }), false);
  assert.equal(rectsIntersect(box, { left: 0, top: 50, right: 50, bottom: 80 }), false);
  assert.equal(rectsIntersect(box, { left: 49, top: 49, right: 51, bottom: 51 }), true);
  assert.equal(rectsIntersect(box, { left: 0, top: 0, right: 0, bottom: 50 }), false);
  assert.equal(rectsIntersect(box, { left: 0, top: 0, right: 50, bottom: 0 }), false);
});

test('hitItems returns overlapping ids in input order', () => {
  const box = { left: 100, top: 100, right: 300, bottom: 300 };
  const items = [
    { id: 'inside', kind: 'sfx', rect: { left: 120, top: 120, right: 180, bottom: 180 } },
    { id: 'outside', kind: 'sfx', rect: { left: 400, top: 400, right: 500, bottom: 500 } },
    { id: 'partly', kind: 'music', rect: { left: 250, top: 250, right: 350, bottom: 350 } },
  ];
  assert.deepEqual(hitItems(box, items), ['inside', 'partly']);
  assert.deepEqual(hitItems(null, items), []);
  assert.deepEqual(hitItems(box, []), []);
});

test('mergeSelection additive keeps current order and drops duplicates', () => {
  const current = ['a', 'b'];
  const hits = ['b', 'c', 'a'];
  assert.deepEqual(mergeSelection(current, hits, true), ['a', 'b', 'c']);
  assert.deepEqual(mergeSelection([], ['x'], true), ['x']);
});

test('mergeSelection non-additive returns a copy of hits', () => {
  const hits = ['b', 'c'];
  const merged = mergeSelection(['a', 'b'], hits, false);
  assert.deepEqual(merged, ['b', 'c']);
  assert.notEqual(merged, hits);
});

test('helpers do not mutate frozen inputs', () => {
  const box = Object.freeze({ left: 0, top: 0, right: 10, bottom: 10 });
  const items = Object.freeze([
    Object.freeze({ id: 'a', kind: 'sfx', rect: Object.freeze({ left: 1, top: 1, right: 5, bottom: 5 }) }),
    Object.freeze({ id: 'b', kind: 'music', rect: Object.freeze({ left: 20, top: 20, right: 30, bottom: 30 }) }),
  ]);
  assert.deepEqual(hitItems(box, items), ['a']);
  const current = Object.freeze(['a', 'b']);
  const hits = Object.freeze(['b', 'c']);
  assert.deepEqual(mergeSelection(current, hits, true), ['a', 'b', 'c']);
  assert.deepEqual(mergeSelection(current, hits, false), ['b', 'c']);
  assert.deepEqual(box, { left: 0, top: 0, right: 10, bottom: 10 });
  assert.deepEqual(items.map((item) => item.id), ['a', 'b']);
  assert.deepEqual(current, ['a', 'b']);
  assert.deepEqual(hits, ['b', 'c']);
});

test('isInteractiveTarget accepts the listed tags/roles and the flags', () => {
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'OPTION']) {
    assert.equal(isInteractiveTarget(tag, null, {}), true, tag);
  }
  assert.equal(isInteractiveTarget('div', null, {}), false);
  for (const role of ['slider', 'button', 'treeitem', 'tab', 'menuitem']) {
    assert.equal(isInteractiveTarget('div', role, {}), true, role);
  }
  assert.equal(isInteractiveTarget('div', null, { noBox: true }), true);
  assert.equal(isInteractiveTarget('div', null, { contentEditable: true }), true);
  assert.doesNotThrow(() => isInteractiveTarget('div', null, undefined));
  assert.equal(isInteractiveTarget('input', 'x', undefined), true);
  assert.equal(isInteractiveTarget('DIV', 'SLIDER', {}), true);
});

test('boxStyle maps a plain box to width and height', () => {
  assert.deepEqual(boxStyle({ left: 10, top: 20, right: 110, bottom: 70 }), { left: 10, top: 20, width: 100, height: 50 });
});

test('boxStyle sizes a normalized reversed box', () => {
  assert.deepEqual(boxStyle(normalizeBox({ x0: 110, y0: 70, x1: 10, y1: 20 })), { left: 10, top: 20, width: 100, height: 50 });
});

test('boxStyle returns null for null', () => {
  assert.equal(boxStyle(null), null);
});

test('boxStyle returns null for non-finite edges', () => {
  assert.equal(boxStyle({ left: 10, top: 20, right: Number.NaN, bottom: 70 }), null);
  assert.equal(boxStyle({ left: 10, top: 20, right: 110, bottom: Number.POSITIVE_INFINITY }), null);
});

test('boxStyle keeps a zero-size box at zero width and height', () => {
  assert.deepEqual(boxStyle({ left: 5, top: 5, right: 5, bottom: 5 }), { left: 5, top: 5, width: 0, height: 0 });
});