import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFades, clipLengths, setFade, realignFades,
  fadeGain, hasAnyFade, toExportFades,
} from '../src/clipFades.js';

const fade = (inN, outN) => ({ inN, outN });

test('createFades makes count fresh zero fades', () => {
  const fades = createFades(3);
  assert.deepEqual(fades, [fade(0, 0), fade(0, 0), fade(0, 0)]);
  assert.notStrictEqual(fades[0], fades[1]);
  assert.notStrictEqual(fades[1], fades[2]);
  assert.deepEqual(createFades(0), []);
});

test('clipLengths cuts at the markers', () => {
  assert.deepEqual(clipLengths([3, 7], 10), [3, 4, 3]);
  assert.deepEqual(clipLengths([], 10), [10]);
  assert.deepEqual(clipLengths([5], 10), [5, 5]);
  assert.deepEqual(clipLengths([3, 7], 0), []);
});

test('setFade clamps to the clip length minus the other side', () => {
  assert.deepEqual(setFade([fade(0, 4)], 0, 'in', 9, 10), [fade(6, 4)]);
  assert.deepEqual(setFade([fade(6, 0)], 0, 'out', 9, 10), [fade(6, 4)]);
  assert.deepEqual(setFade([fade(0, 12)], 0, 'in', 5, 10), [fade(0, 12)]);
});

test('setFade rounds whole samples', () => {
  assert.deepEqual(setFade([fade(0, 0)], 0, 'in', 2.6, 10), [fade(3, 0)]);
  assert.deepEqual(setFade([fade(0, 0)], 0, 'out', 2.4, 10), [fade(0, 2)]);
});

test('setFade returns the same array for an unchanged value, a bad index or a bad which', () => {
  const fades = [fade(0, 0), fade(0, 0)];
  assert.strictEqual(setFade(fades, 0, 'in', 0, 10), fades);
  assert.strictEqual(setFade(fades, 2, 'in', 3, 10), fades);
  assert.strictEqual(setFade(fades, -1, 'in', 3, 10), fades);
  assert.strictEqual(setFade(fades, 0, 'both', 3, 10), fades);
});

test('setFade changes only the one clip object', () => {
  const fades = [fade(0, 0), fade(0, 0)];
  const next = setFade(fades, 1, 'out', 5, 10);
  assert.notStrictEqual(next, fades);
  assert.strictEqual(next[0], fades[0]);
  assert.notStrictEqual(next[1], fades[1]);
  assert.deepEqual(next[1], fade(0, 5));
  assert.deepEqual(fades[1], fade(0, 0));
});

test('realignFades splits a clip when a marker is added', () => {
  const next = realignFades([fade(2, 3), fade(1, 1)], [5], [3, 5], 10);
  assert.deepEqual(next, [fade(2, 0), fade(0, 2), fade(1, 1)]);
});

test('realignFades splits the first clip when a marker is added at the start', () => {
  const next = realignFades([fade(1, 1)], [4], [2, 4], 10);
  assert.deepEqual(next, [fade(1, 0), fade(0, 1), fade(0, 0)]);
});

test('realignFades splits the last clip when a marker is added at the end', () => {
  const next = realignFades([fade(1, 2), fade(3, 4)], [4], [4, 7], 10);
  assert.deepEqual(next, [fade(1, 2), fade(3, 0), fade(0, 3)]);
});

test('realignFades merges two clips when a marker is removed', () => {
  const next = realignFades([fade(1, 2), fade(3, 4)], [3, 5], [5], 10);
  assert.deepEqual(next, [fade(1, 4), fade(0, 0)]);
});

test('realignFades keeps the values of a moved marker and clamps to the shorter clip', () => {
  const next = realignFades([fade(2, 3)], [5], [4], 10);
  assert.deepEqual(next, [fade(2, 2), fade(0, 0)]);
});

test('realignFades resets every fade when two markers are added at once', () => {
  const next = realignFades([fade(2, 3), fade(1, 1)], [5], [2, 4, 6], 10);
  assert.deepEqual(next, [fade(0, 0), fade(0, 0), fade(0, 0), fade(0, 0)]);
});

test('realignFades pads a too-short fade list with zeros', () => {
  const next = realignFades([fade(1, 1)], [3, 5], [3, 5], 10);
  assert.deepEqual(next, [fade(1, 1), fade(0, 0), fade(0, 0)]);
});

test('fadeGain follows the linear ramp in and out', () => {
  const inOnly = fade(4, 0);
  assert.equal(fadeGain(inOnly, 10, 0), 0);
  assert.equal(fadeGain(inOnly, 10, 2), 0.5);
  assert.equal(fadeGain(inOnly, 10, 5), 1);
  assert.equal(fadeGain(inOnly, 10, 10), 1);

  const outOnly = fade(0, 4);
  assert.equal(fadeGain(outOnly, 10, 6), 1);
  assert.equal(fadeGain(outOnly, 10, 8), 0.5);
  assert.equal(fadeGain(outOnly, 10, 10), 0);

  const flat = fade(0, 0);
  assert.equal(fadeGain(flat, 10, 0), 1);
  assert.equal(fadeGain(flat, 10, 5), 1);
  assert.equal(fadeGain(flat, 10, 10), 1);

  const both = fade(2, 2);
  assert.equal(fadeGain(both, 10, 1), 0.5);
  assert.equal(fadeGain(both, 10, 5), 1);
  assert.equal(fadeGain(both, 10, 9), 0.5);

  assert.equal(fadeGain(inOnly, 10, -5), 0);
  assert.equal(fadeGain(inOnly, 10, 20), 1);
});

test('hasAnyFade is true only when a side is above zero', () => {
  assert.equal(hasAnyFade([]), false);
  assert.equal(hasAnyFade([fade(0, 0)]), false);
  assert.equal(hasAnyFade([fade(0, 0), fade(0, 3)]), true);
  assert.equal(hasAnyFade([fade(2, 0)]), true);
});

test('toExportFades is a deep copy with integers', () => {
  const src = [fade(2.6, 1.2)];
  const out = toExportFades(src);
  assert.notStrictEqual(out, src);
  assert.notStrictEqual(out[0], src[0]);
  assert.equal(Number.isInteger(out[0].inN), true);
  assert.equal(Number.isInteger(out[0].outN), true);
  assert.deepEqual(out, [fade(3, 1)]);
  out[0].inN = 99;
  assert.equal(src[0].inN, 2.6);
});

test('no function mutates its inputs', () => {
  const fades = [fade(2, 3), fade(1, 1)];
  const oldMarkers = [5];
  const newMarkers = [3, 5];
  const snapshot = JSON.parse(JSON.stringify({ fades, oldMarkers, newMarkers }));
  createFades(2);
  clipLengths(oldMarkers, 10);
  setFade(fades, 0, 'in', 4, 10);
  realignFades(fades, oldMarkers, newMarkers, 10);
  fadeGain(fades[0], 10, 2);
  hasAnyFade(fades);
  toExportFades(fades);
  assert.deepEqual({ fades, oldMarkers, newMarkers }, snapshot);
});