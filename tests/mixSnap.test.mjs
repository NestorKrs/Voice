import test from 'node:test';
import assert from 'node:assert/strict';
import { SNAP_PX, snapSeconds, snapClipOffset } from '../src/mixSnap.js';

test('SNAP_PX is 12', () => {
  assert.equal(SNAP_PX, 12);
});

test('snapSeconds snaps 9.95 to 10 within 0.1', () => {
  assert.deepEqual(snapSeconds(9.95, [0, 10], 0.1), { value: 10, snapped: true, target: 10 });
});

test('snapSeconds leaves 5 unchanged with targets 0 and 10 at threshold 0.1', () => {
  assert.deepEqual(snapSeconds(5, [0, 10], 0.1), { value: 5, snapped: false, target: null });
});

test('snapSeconds snaps 0.04 to 0 within 0.05', () => {
  assert.deepEqual(snapSeconds(0.04, [0, 10], 0.05), { value: 0, snapped: true, target: 0 });
});

test('snapSeconds tie between 4 and 6 at threshold 2 returns the smaller target', () => {
  assert.deepEqual(snapSeconds(5, [4, 6], 2), { value: 4, snapped: true, target: 4 });
  assert.deepEqual(snapSeconds(5, [6, 4], 2), { value: 4, snapped: true, target: 4 });
});

test('snapSeconds NaN value gives 0 unsnapped', () => {
  assert.deepEqual(snapSeconds(NaN, [0, 10], 0.1), { value: 0, snapped: false, target: null });
});

test('snapSeconds empty target list is unchanged', () => {
  assert.deepEqual(snapSeconds(9.95, [], 0.1), { value: 9.95, snapped: false, target: null });
});

test('snapSeconds non-finite or negative threshold is unchanged', () => {
  assert.deepEqual(snapSeconds(9.95, [10], NaN), { value: 9.95, snapped: false, target: null });
  assert.deepEqual(snapSeconds(9.95, [10], -1), { value: 9.95, snapped: false, target: null });
});

test('snapClipOffset offset 0.4 length 40 duration 100 threshold 1 snaps left to 0', () => {
  assert.deepEqual(
    snapClipOffset({ offsetSec: 0.4, lengthSec: 40, durationSec: 100, thresholdSec: 1 }),
    { offsetSec: 0, snapped: 'left' },
  );
});

test('snapClipOffset offset 59.5 (right edge 99.5) snaps right to 60', () => {
  assert.deepEqual(
    snapClipOffset({ offsetSec: 59.5, lengthSec: 40, durationSec: 100, thresholdSec: 1 }),
    { offsetSec: 60, snapped: 'right' },
  );
});

test('snapClipOffset offset 30 is unchanged with null', () => {
  assert.deepEqual(
    snapClipOffset({ offsetSec: 30, lengthSec: 40, durationSec: 100, thresholdSec: 1 }),
    { offsetSec: 30, snapped: null },
  );
});

test('snapClipOffset length 99.7 offset 0.5 picks the closer right edge', () => {
  const result = snapClipOffset({ offsetSec: 0.5, lengthSec: 99.7, durationSec: 100, thresholdSec: 1 });
  assert.equal(result.snapped, 'right');
  assert.ok(Math.abs(result.offsetSec - 0.3) < 1e-9, `expected about 0.3, got ${result.offsetSec}`);
});

test('snapClipOffset offset -0.5 length 40 snaps left to 0', () => {
  assert.deepEqual(
    snapClipOffset({ offsetSec: -0.5, lengthSec: 40, durationSec: 100, thresholdSec: 1 }),
    { offsetSec: 0, snapped: 'left' },
  );
});

test('snapClipOffset duration 0 returns the input unsnapped', () => {
  assert.deepEqual(
    snapClipOffset({ offsetSec: 10, lengthSec: 40, durationSec: 0, thresholdSec: 1 }),
    { offsetSec: 10, snapped: null },
  );
});
