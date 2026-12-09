import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizedBox, rectsOverlap } from '../src/mixBoxSelect.js';

test('normalizedBox orders either drag direction', () => {
  assert.deepEqual(normalizedBox(10, 20, 4, 8), { left: 4, right: 10, top: 8, bottom: 20 });
  assert.deepEqual(normalizedBox(4, 8, 10, 20), { left: 4, right: 10, top: 8, bottom: 20 });
  assert.deepEqual(normalizedBox(5, 5, 5, 5), { left: 5, right: 5, top: 5, bottom: 5 });
});

test('rectsOverlap is true for a partial overlap on both axes', () => {
  const box = { left: 0, right: 50, top: 0, bottom: 50 };
  assert.equal(rectsOverlap(box, { left: 25, right: 75, top: 25, bottom: 75 }), true);
});

test('rectsOverlap is true for containment either way', () => {
  const box = { left: 10, right: 20, top: 10, bottom: 20 };
  assert.equal(rectsOverlap(box, { left: 0, right: 100, top: 0, bottom: 100 }), true);
  assert.equal(rectsOverlap(box, { left: 12, right: 18, top: 12, bottom: 18 }), true);
});

test('rectsOverlap is false when only one axis overlaps', () => {
  const box = { left: 0, right: 50, top: 0, bottom: 50 };
  assert.equal(rectsOverlap(box, { left: 25, right: 75, top: 60, bottom: 90 }), false);
  assert.equal(rectsOverlap(box, { left: 60, right: 90, top: 25, bottom: 75 }), false);
});

test('rectsOverlap is false when edges only touch', () => {
  const box = { left: 0, right: 50, top: 0, bottom: 50 };
  assert.equal(rectsOverlap(box, { left: 50, right: 80, top: 0, bottom: 50 }), false);
  assert.equal(rectsOverlap(box, { left: 0, right: 50, top: 50, bottom: 80 }), false);
});
