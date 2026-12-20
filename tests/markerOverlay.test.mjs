import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markerOverlay } from '../src/markerOverlay.js';

test('two markers are numbered over the whole list and ported into the view', () => {
  assert.deepEqual(markerOverlay({ markers: [144000, 48000], rate: 48000, startSec: 0, endSec: 4 }), [
    { index: 1, sec: 1, pct: 25 },
    { index: 2, sec: 3, pct: 75 },
  ]);
});

test('a later view keeps the original numbers and rescales the percentage', () => {
  assert.deepEqual(markerOverlay({ markers: [144000, 48000], rate: 48000, startSec: 2, endSec: 4 }), [
    { index: 2, sec: 3, pct: 50 },
  ]);
});

test('negative and non-finite entries are ignored before numbering', () => {
  assert.deepEqual(markerOverlay({ markers: [48000, -5, NaN], rate: 48000, startSec: 0, endSec: 4 }), [
    { index: 1, sec: 1, pct: 25 },
  ]);
});

test('an invalid rate or an inverted view gives an empty list', () => {
  assert.deepEqual(markerOverlay({ markers: [48000], rate: 0, startSec: 0, endSec: 4 }), []);
  assert.deepEqual(markerOverlay({ markers: [48000], rate: 48000, startSec: 4, endSec: 4 }), []);
  assert.deepEqual(markerOverlay({ markers: [48000], rate: 48000, startSec: 4, endSec: 2 }), []);
});

test('the input array is not mutated', () => {
  const markers = Object.freeze([144000, 48000]);
  const result = markerOverlay({ markers, rate: 48000, startSec: 0, endSec: 4 });
  assert.deepEqual(result.map((entry) => entry.index), [1, 2]);
  assert.deepEqual(markers, [144000, 48000]);
});