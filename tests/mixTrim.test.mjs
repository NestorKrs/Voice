import test from 'node:test';
import assert from 'node:assert/strict';

import { MIN_TRIM_SECONDS, clampTrim, sliceTrim, trimmedSeconds } from '../src/mixTrim.js';

const CLOSE = 1e-9;

test('clampTrim keeps a valid range unchanged', () => {
  assert.deepEqual(clampTrim({ startSec: 1, endSec: 3, totalSec: 5 }), { startSec: 1, endSec: 3 });
});

test('clampTrim swaps reversed values', () => {
  assert.deepEqual(clampTrim({ startSec: 3, endSec: 1, totalSec: 5 }), { startSec: 1, endSec: 3 });
});

test('clampTrim clamps start below 0 and end above total', () => {
  assert.deepEqual(clampTrim({ startSec: -2, endSec: 9, totalSec: 5 }), { startSec: 0, endSec: 5 });
});

test('clampTrim enforces the 0.1 s minimum', () => {
  const out = clampTrim({ startSec: 1.0, endSec: 1.05, totalSec: 5 });
  assert.ok(Math.abs(out.startSec - 1.0) < CLOSE, `start ${out.startSec}`);
  assert.ok(Math.abs(out.endSec - 1.1) < CLOSE, `end ${out.endSec}`);
  assert.ok(out.endSec - out.startSec >= MIN_TRIM_SECONDS - CLOSE);
});

test('clampTrim gives the full range for non-finite input', () => {
  assert.deepEqual(clampTrim({ startSec: NaN, endSec: 2, totalSec: 5 }), { startSec: 0, endSec: 5 });
  assert.deepEqual(clampTrim({ startSec: 1, endSec: Infinity, totalSec: 5 }), { startSec: 0, endSec: 5 });
});

test('clampTrim gives { 0, totalSec } when total is below the minimum', () => {
  assert.deepEqual(clampTrim({ startSec: 0, endSec: 0.05, totalSec: 0.05 }), { startSec: 0, endSec: 0.05 });
});

test('trimmedSeconds is never negative', () => {
  assert.equal(trimmedSeconds(1, 3), 2);
  assert.equal(trimmedSeconds(3, 1), 0);
});

test('sliceTrim copies the requested range', () => {
  const samples = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  const out = sliceTrim(samples, 1, 2, 5);
  assert.deepEqual(Array.from(out), [12, 13, 14]);
});

test('sliceTrim returns a different buffer than the input', () => {
  const samples = new Float32Array([10, 11, 12, 13, 14]);
  const out = sliceTrim(samples, 1, 1, 3);
  out[0] = 99;
  assert.equal(samples[1], 11);
});

test('sliceTrim clamps indexes into the array', () => {
  const samples = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  assert.deepEqual(Array.from(sliceTrim(samples, 1, 8, 20)), [18, 19]);
});

test('sliceTrim returns empty for an empty range', () => {
  const out = sliceTrim([1, 2, 3], 1, 2, 2);
  assert.ok(out instanceof Float32Array);
  assert.equal(out.length, 0);
});