import test from 'node:test';
import assert from 'node:assert/strict';
import { clipLayout, peakWindow } from '../src/mixLayout.js';

test('clipLayout offset 2, start 1, end 5, duration 10', () => {
  const r = clipLayout({ offsetSec: 2, startSec: 1, endSec: 5, durationSec: 10 });
  assert.equal(r.leftSec, 2);
  assert.equal(r.lengthSec, 4);
  assert.equal(r.leftPct, 20);
  assert.equal(r.widthPct, 40);
});

test('clipLayout offset -1 gives leftPct -10', () => {
  const r = clipLayout({ offsetSec: -1, startSec: 1, endSec: 5, durationSec: 10 });
  assert.equal(r.leftPct, -10);
});

test('clipLayout reversed start 5, end 1 gives lengthSec 0 and widthPct 0', () => {
  const r = clipLayout({ offsetSec: 2, startSec: 5, endSec: 1, durationSec: 10 });
  assert.equal(r.lengthSec, 0);
  assert.equal(r.widthPct, 0);
});

test('clipLayout duration 0 gives leftPct 0 and widthPct 0', () => {
  const r = clipLayout({ offsetSec: 2, startSec: 1, endSec: 5, durationSec: 0 });
  assert.equal(r.leftPct, 0);
  assert.equal(r.widthPct, 0);
});

test('clipLayout offset NaN gives leftSec 0', () => {
  const r = clipLayout({ offsetSec: NaN, startSec: 1, endSec: 5, durationSec: 10 });
  assert.equal(r.leftSec, 0);
});

test('peakWindow offset 2, duration 10, columns 1000, rate 100, start 1, end 5', () => {
  const r = peakWindow({ offsetSec: 2, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 1000 });
  assert.deepEqual(r, { x: 200, width: 400, sampleStart: 100, sampleEnd: 500 });
});

test('peakWindow offset -1 gives x: 0, width: 300, sampleStart: 200, sampleEnd: 500', () => {
  const r = peakWindow({ offsetSec: -1, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 1000 });
  assert.deepEqual(r, { x: 0, width: 300, sampleStart: 200, sampleEnd: 500 });
});

test('peakWindow offset 8 gives x: 800, width: 200, sampleStart: 100, sampleEnd: 300', () => {
  const r = peakWindow({ offsetSec: 8, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 1000 });
  assert.deepEqual(r, { x: 800, width: 200, sampleStart: 100, sampleEnd: 300 });
});

test('peakWindow offset 11 gives null', () => {
  const r = peakWindow({ offsetSec: 11, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 1000 });
  assert.equal(r, null);
});

test('peakWindow offset -5 gives null', () => {
  const r = peakWindow({ offsetSec: -5, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 1000 });
  assert.equal(r, null);
});

test('peakWindow start 3 and end 3 gives null', () => {
  const r = peakWindow({ offsetSec: 0, startSec: 3, endSec: 3, durationSec: 10, rate: 100, columns: 1000 });
  assert.equal(r, null);
});

test('peakWindow rate 0 gives null', () => {
  const r = peakWindow({ offsetSec: 0, startSec: 1, endSec: 5, durationSec: 10, rate: 0, columns: 1000 });
  assert.equal(r, null);
});

test('peakWindow columns 0 gives null', () => {
  const r = peakWindow({ offsetSec: 0, startSec: 1, endSec: 5, durationSec: 10, rate: 100, columns: 0 });
  assert.equal(r, null);
});

test('peakWindow full clip offset 0, start 0, end 10', () => {
  const r = peakWindow({ offsetSec: 0, startSec: 0, endSec: 10, durationSec: 10, rate: 100, columns: 1000 });
  assert.deepEqual(r, { x: 0, width: 1000, sampleStart: 0, sampleEnd: 1000 });
});