import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MIN_RANGE_SECONDS,
  normalizeRange,
  setIn,
  setOut,
  clearRange,
  loopTarget,
  startPosition,
  sliceRange,
  rangeSuffix,
} from '../src/mixRange.js';

const CLOSE = 1e-6;
const near = (a, b) => assert.ok(Math.abs(a - b) < CLOSE, `${a} != ${b}`);

test('range 1: normalizeRange swaps, clamps, rejects tiny and invalid', () => {
  assert.equal(MIN_RANGE_SECONDS, 0.1);
  assert.deepEqual(normalizeRange({ inSec: 5, outSec: 2 }, 10), { inSec: 2, outSec: 5 });
  assert.deepEqual(normalizeRange({ inSec: -1, outSec: 20 }, 10), { inSec: 0, outSec: 10 });
  assert.equal(normalizeRange({ inSec: 3, outSec: 3.05 }, 10), null);
  assert.equal(normalizeRange({ inSec: NaN, outSec: 5 }, 10), null);
  assert.equal(normalizeRange({ inSec: 1, outSec: 5 }, 0), null);
  assert.equal(normalizeRange(null, 10), null);
  assert.equal(normalizeRange('x', 10), null);
  const rounded = normalizeRange({ inSec: 1.23456, outSec: 5 }, 10);
  near(rounded.inSec, 1.235);
  near(rounded.outSec, 5);
});

test('range 2: setIn and setOut', () => {
  assert.deepEqual(setIn(null, 4, 10), { inSec: 4, outSec: 10 });
  assert.deepEqual(setIn({ inSec: 2, outSec: 6 }, 7, 10), { inSec: 7, outSec: 10 });
  assert.deepEqual(setIn({ inSec: 2, outSec: 6 }, 3, 10), { inSec: 3, outSec: 6 });
  assert.deepEqual(setOut(null, 4, 10), { inSec: 0, outSec: 4 });
  assert.deepEqual(setOut({ inSec: 2, outSec: 6 }, 1, 10), { inSec: 0, outSec: 1 });
  assert.deepEqual(setOut({ inSec: 2, outSec: 6 }, 5, 10), { inSec: 2, outSec: 5 });
  assert.equal(clearRange(), null);
});

test('range 3: loopTarget and startPosition', () => {
  const range = { inSec: 2, outSec: 6 };
  assert.equal(loopTarget({ positionSec: 5.99, range, mixSec: 10, enabled: true }), 2);
  assert.equal(loopTarget({ positionSec: 5.9, range, mixSec: 10, enabled: true }), null);
  assert.equal(loopTarget({ positionSec: 9.99, range: null, mixSec: 10, enabled: true }), 0);
  assert.equal(loopTarget({ positionSec: 9.99, range, mixSec: 10, enabled: false }), null);
  assert.equal(loopTarget({ positionSec: 9.99, range: null, mixSec: 0, enabled: true }), null);
  assert.equal(startPosition({ positionSec: 8, range, enabled: true }), 2);
  assert.equal(startPosition({ positionSec: 3, range, enabled: true }), 3);
  assert.equal(startPosition({ positionSec: 8, range, enabled: false }), 8);
  assert.equal(startPosition({ positionSec: 1, range, enabled: true }), 2);
});

test('range 4: sliceRange slices copies, clamps, throws exact errors', () => {
  const left = Float32Array.from({ length: 10 }, (_, i) => i);
  const right = Float32Array.from({ length: 10 }, (_, i) => i + 10);
  const leftBefore = [...left];
  const rightBefore = [...right];
  const out = sliceRange(left, right, 10, { inSec: 0.2, outSec: 0.5 });
  assert.deepEqual([...out.left], [2, 3, 4]);
  assert.deepEqual([...out.right], [12, 13, 14]);
  assert.ok(out.left instanceof Float32Array);
  assert.notEqual(out.left, left);
  assert.deepEqual([...left], leftBefore);
  assert.deepEqual([...right], rightBefore);
});

test('range 4b: sliceRange clamps end to array length', () => {
  const left = Float32Array.from({ length: 10 }, (_, i) => i);
  const right = Float32Array.from({ length: 10 }, (_, i) => i + 10);
  const out = sliceRange(left, right, 10, { inSec: 0.8, outSec: 20 });
  assert.deepEqual([...out.left], [8, 9]);
  assert.deepEqual([...out.right], [18, 19]);
});

test('range 4c: sliceRange throws and null copies', () => {
  const left = Float32Array.from({ length: 10 }, (_, i) => i);
  const right = Float32Array.from({ length: 10 }, (_, i) => i + 10);
  assert.throws(() => sliceRange(left, right, 10, { inSec: 9.5, outSec: 20 }), { message: 'Range is outside the mix.' });
  assert.throws(() => sliceRange(left, right.slice(0, 5), 10, { inSec: 0, outSec: 0.5 }), { message: 'Range is outside the mix.' });
  assert.throws(() => sliceRange(left, right, 10, { inSec: 0.2, outSec: 0.2 }), { message: 'Range is outside the mix.' });
  const whole = sliceRange(left, right, 10, null);
  assert.deepEqual([...whole.left], [...left]);
  assert.deepEqual([...whole.right], [...right]);
  assert.notEqual(whole.left, left);
  assert.notEqual(whole.right, right);
  whole.left[0] = 99;
  assert.equal(left[0], 0);
});

test('range 4d: sliceRange does not mutate its inputs', () => {
  const left = Float32Array.from([0, 1, 2, 3]);
  const right = Float32Array.from([4, 5, 6, 7]);
  const out = sliceRange(left, right, 1, { inSec: 1, outSec: 3 });
  assert.deepEqual([...out.left], [1, 2]);
  assert.deepEqual([...left], [0, 1, 2, 3]);
});

test('range 5: rangeSuffix', () => {
  assert.equal(rangeSuffix({ inSec: 12.5, outSec: 30 }), '-12.5-30');
  assert.equal(rangeSuffix(null), '');
  assert.equal(rangeSuffix({ inSec: 0.1, outSec: 2.25 }), '-0.1-2.25');
  assert.equal(rangeSuffix({ inSec: 1.23456, outSec: 2 }), '-1.235-2');
});
