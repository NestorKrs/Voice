import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIDEO_MIN_PX,
  VIDEO_MAX_FRACTION,
  LANES_MIN_PX,
  FOLDER_PANEL_PX,
  videoWidthLimits,
  videoWidthPx,
} from '../src/mixVideoWidth.js';

test('exports exist', (t) => {
  assert.strictEqual(VIDEO_MIN_PX, 360);
  assert.strictEqual(VIDEO_MAX_FRACTION, 0.5);
  assert.strictEqual(LANES_MIN_PX, 420);
  assert.strictEqual(FOLDER_PANEL_PX, 280);
  assert.strictEqual(typeof videoWidthLimits, 'function');
  assert.strictEqual(typeof videoWidthPx, 'function');
});

test('videoWidthLimits area 1800 reserved 0 -> { min 360, max 900 }', (t) => {
  const { min, max } = videoWidthLimits(1800, 0);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 900);
});

test('videoWidthLimits area 1800 reserved 0 values', (t) => {
  const limits = videoWidthLimits(1800, 0);
  assert.strictEqual(videoWidthPx(0, 1800, 0), 360);
  assert.strictEqual(videoWidthPx(100, 1800, 0), 900);
  assert.strictEqual(videoWidthPx(50, 1800, 0), 630);
});

test('videoWidthLimits area 1800 reserved 280 -> max stays 900', (t) => {
  const { min, max } = videoWidthLimits(1800, 280);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 900);
});

test('videoWidthLimits area 1200 reserved 280 -> hi 600 roomy 500 max 500', (t) => {
  const { min, max } = videoWidthLimits(1200, 280);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 500);
  assert.strictEqual(videoWidthPx(100, 1200, 280), 500);
  assert.strictEqual(videoWidthPx(50, 1200, 280), 430);
});

test('videoWidthLimits area 600 -> max 360 every value gives 360', (t) => {
  const { min, max } = videoWidthLimits(600, 0);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 360);
  assert.strictEqual(videoWidthPx(0, 600, 0), 360);
  assert.strictEqual(videoWidthPx(50, 600, 0), 360);
  assert.strictEqual(videoWidthPx(100, 600, 0), 360);
});

test('videoWidthLimits area NaN 0 -5 -> 360', (t) => {
  assert.deepStrictEqual(videoWidthLimits(NaN, 0), { min: 360, max: 360 });
  assert.deepStrictEqual(videoWidthLimits(0, 0), { min: 360, max: 360 });
  assert.deepStrictEqual(videoWidthLimits(-5, 0), { min: 360, max: 360 });
});

test('videoWidthPx value x -5 250 -> min min max', (t) => {
  const limits = videoWidthLimits(1800, 0);
  assert.strictEqual(videoWidthPx('x', 1800, 0), limits.min);
  assert.strictEqual(videoWidthPx(-5, 1800, 0), limits.min);
  assert.strictEqual(videoWidthPx(250, 1800, 0), limits.max);
});

test('videoWidthPx fraction rounds area 1801 value 33 -> 538', (t) => {
  assert.strictEqual(videoWidthPx(33, 1801, 0), 538);
});

test('non-finite reservedPx counts as 0', (t) => {
  assert.deepStrictEqual(videoWidthLimits(1800, NaN), videoWidthLimits(1800, 0));
  assert.deepStrictEqual(videoWidthLimits(1800, Infinity), videoWidthLimits(1800, 0));
});

test('videoWidthLimits maxPx 280 caps below the 360 floor', (t) => {
  const { min, max } = videoWidthLimits(1800, 0, 280);
  assert.strictEqual(min, 280);
  assert.strictEqual(max, 280);
  assert.strictEqual(videoWidthPx(0, 1800, 0, 280), 280);
  assert.strictEqual(videoWidthPx(100, 1800, 0, 280), 280);
});

test('videoWidthLimits maxPx 500 caps above the floor but below the normal max', (t) => {
  const { min, max } = videoWidthLimits(1800, 0, 500);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 500);
  assert.strictEqual(videoWidthPx(0, 1800, 0, 500), 360);
  assert.strictEqual(videoWidthPx(100, 1800, 0, 500), 500);
});

test('videoWidthLimits maxPx 1200 leaves the normal max at 900', (t) => {
  const { min, max } = videoWidthLimits(1800, 0, 1200);
  assert.strictEqual(min, 360);
  assert.strictEqual(max, 900);
  assert.strictEqual(videoWidthPx(100, 1800, 0, 1200), 900);
});
