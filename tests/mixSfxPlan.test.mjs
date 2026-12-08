import test from 'node:test';
import assert from 'node:assert/strict';
import { sfxGainAt, sfxGainPoints, sfxSchedule } from '../src/mixSfxPlan.js';
import { renderSfxBus } from '../src/mixSfxRender.js';
import { normalizeSfxClip } from '../src/mixSfx.js';

const RATE = 10;

function clip(over = {}) {
  return {
    id: 'a', lengthSamples: 5, offsetSec: 1.0, gain: 1,
    fadeInSec: 0, fadeOutSec: 0, loop: false, ...over,
  };
}

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${label}: expected ${expected}, got ${actual}`);
}

function assertPoints(actual, expected, label) {
  assert.equal(actual.length, expected.length, `${label}: point count`);
  actual.forEach((point, i) => {
    close(point.t, expected[i][0], `${label} point ${i} t`);
    close(point.v, expected[i][1], `${label} point ${i} v`);
  });
}

test('plan 1: clip starting later at position 0', () => {
  const out = sfxSchedule({ clips: [clip()], rate: RATE, durationSec: 3, positionSec: 0 });
  assert.equal(out.length, 1);
  close(out[0].whenSec, 1, 'whenSec');
  close(out[0].bufferOffsetSec, 0, 'bufferOffsetSec');
  assert.equal(out[0].loop, false);
  close(out[0].endSec, 1.5, 'endSec');
  assertPoints(out[0].points, [[1, 1], [1.5, 1]], 'plan1');
});

test('plan 2: same clip at position 1.2', () => {
  const out = sfxSchedule({ clips: [clip()], rate: RATE, durationSec: 3, positionSec: 1.2 });
  assert.equal(out.length, 1);
  close(out[0].whenSec, 0, 'whenSec');
  close(out[0].bufferOffsetSec, 0.2, 'bufferOffsetSec');
  close(out[0].endSec, 1.5, 'endSec');
  assertPoints(out[0].points, [[0, 1], [0.3, 1]], 'plan2');
});

test('plan 3: at and past endSec gives [], just before gives one entry', () => {
  assert.deepEqual(sfxSchedule({ clips: [clip()], rate: RATE, durationSec: 3, positionSec: 1.5 }), []);
  assert.deepEqual(sfxSchedule({ clips: [clip()], rate: RATE, durationSec: 3, positionSec: 2.0 }), []);
  const out = sfxSchedule({ clips: [clip()], rate: RATE, durationSec: 3, positionSec: 1.4999 });
  assert.equal(out.length, 1);
});

test('plan 4: negative offset starts part-way into the clip', () => {
  const out = sfxSchedule({ clips: [clip({ lengthSamples: 10, offsetSec: -0.3 })], rate: RATE, durationSec: 2, positionSec: 0 });
  assert.equal(out.length, 1);
  close(out[0].whenSec, 0, 'whenSec');
  close(out[0].bufferOffsetSec, 0.3, 'bufferOffsetSec');
  close(out[0].endSec, 0.7, 'endSec');
});

test('plan 5: looping clip wraps the buffer offset', () => {
  const c = clip({ lengthSamples: 3, offsetSec: 0.5, loop: true });
  const before = sfxSchedule({ clips: [c], rate: RATE, durationSec: 1.2, positionSec: 0.2 });
  assert.equal(before.length, 1);
  close(before[0].whenSec, 0.3, 'whenSec before');
  close(before[0].bufferOffsetSec, 0, 'bufferOffsetSec before');
  close(before[0].endSec, 1.2, 'endSec before');
  assert.equal(before[0].loop, true);
  const inside = sfxSchedule({ clips: [c], rate: RATE, durationSec: 1.2, positionSec: 0.9 });
  close(inside[0].whenSec, 0, 'whenSec inside');
  close(inside[0].bufferOffsetSec, 0.1, 'bufferOffsetSec inside (0.4 % 0.3)');
});

test('plan 6: fades in sfxGainAt and sfxGainPoints', () => {
  const c = clip({ lengthSamples: 10, offsetSec: 0, fadeInSec: 0.4, fadeOutSec: 0.3 });
  close(sfxGainAt(c, RATE, 0, 1.0), 0, 't=0');
  close(sfxGainAt(c, RATE, 0.1, 1.0), 0.25, 't=0.1');
  close(sfxGainAt(c, RATE, 0.2, 1.0), 0.5, 't=0.2');
  close(sfxGainAt(c, RATE, 0.3, 1.0), 0.75, 't=0.3');
  close(sfxGainAt(c, RATE, 0.4, 1.0), 1, 't=0.4');
  close(sfxGainAt(c, RATE, 0.5, 1.0), 1, 't=0.5');
  close(sfxGainAt(c, RATE, 0.6, 1.0), 1, 't=0.6');
  close(sfxGainAt(c, RATE, 0.7, 1.0), 1, 't=0.7');
  close(sfxGainAt(c, RATE, 0.8, 1.0), 2 / 3, 't=0.8');
  close(sfxGainAt(c, RATE, 0.9, 1.0), 1 / 3, 't=0.9');
  close(sfxGainAt(c, RATE, 1.0, 1.0), 0, 't=1.0');
  close(sfxGainAt(c, RATE, -0.1, 1.0), 0, 't<0');
  close(sfxGainAt(c, RATE, 1.1, 1.0), 0, 't>end');
  assertPoints(sfxGainPoints(c, RATE, 1.0, 0), [[0, 0], [0.4, 1], [0.7, 1], [1.0, 0]], 'from 0');
  assertPoints(sfxGainPoints(c, RATE, 1.0, 0.5), [[0.5, 1], [0.7, 1], [1.0, 0]], 'from 0.5');
});

test('plan 7: overlapping fades are clamped by normalizeSfxClip, crossing used when audible is shorter', () => {
  // normalizeSfxClip clamps fadeOutSec to length - fadeInSec (0.4 here), so
  // fi+fo == audible for a non-looping clip and the peak point is (0.6, 1).
  const norm = normalizeSfxClip({ fullSec: 1, trimStartSec: 0, trimEndSec: 1, fadeInSec: 0.6, fadeOutSec: 0.6 });
  close(norm.fadeOutSec, 0.4, 'clamped fadeOutSec');
  const c = clip({ lengthSamples: 10, offsetSec: 0, fadeInSec: 0.6, fadeOutSec: 0.6 });
  assertPoints(sfxGainPoints(c, RATE, 1.0, 0), [[0, 0], [0.6, 1], [1.0, 0]], 'clamped points');
  // Looping with audible 0.8 < fi+fo (1.0): the crossing point replaces the middle.
  assertPoints(sfxGainPoints(c, RATE, 0.8, 0), [[0, 0], [0.48, 0.8], [0.8, 0]], 'crossing points');
});

test('plan 8: gain is applied and clamped to the normalize limit', () => {
  const half = sfxSchedule({ clips: [clip({ gain: 0.5 })], rate: RATE, durationSec: 3, positionSec: 0 });
  close(half[0].points[0].v, 0.5, 'gain 0.5 point');
  const over = sfxSchedule({ clips: [clip({ gain: 5 })], rate: RATE, durationSec: 3, positionSec: 0 });
  close(over[0].points[0].v, 2, 'gain clamped to 2');
  close(sfxGainAt(clip({ gain: 5 }), RATE, 0.25, 0.5), 2, 'sfxGainAt clamped');
});

test('plan 9: parity with renderSfxBus (non-looping and looping)', () => {
  const sliced = { id: 'x', lengthSamples: 10, offsetSec: 0.2, gain: 0.5, fadeInSec: 0.4, fadeOutSec: 0.3, loop: false };
  const bus = renderSfxBus({
    clips: [{ buffer: new Float32Array(10).fill(1), offsetSec: 0.2, gain: 0.5, fadeInSec: 0.4, fadeOutSec: 0.3 }],
    rate: RATE, totalSec: 2,
  });
  assert.equal(bus.left.length, 20);
  for (let i = 0; i < 20; i += 1) {
    const expected = (i >= 2 && i < 12) ? sfxGainAt(sliced, RATE, (i - 2) / 10, 1.0) : 0;
    close(bus.left[i], expected, `non-loop i=${i}`);
    close(bus.right[i], expected, `non-loop right i=${i}`);
  }

  const slicedLoop = { id: 'y', lengthSamples: 3, offsetSec: 0.5, gain: 1, fadeInSec: 0, fadeOutSec: 0.4, loop: true };
  const busLoop = renderSfxBus({
    clips: [{ buffer: new Float32Array([1, 1, 1]), offsetSec: 0.5, gain: 1, fadeOutSec: 0.4, loop: true }],
    rate: RATE, totalSec: 1.2,
  });
  assert.equal(busLoop.left.length, 12);
  for (let i = 0; i < 12; i += 1) {
    const expected = i >= 5 ? sfxGainAt(slicedLoop, RATE, (i - 5) / 10, 0.7) : 0;
    close(busLoop.left[i], expected, `loop i=${i}`);
    close(busLoop.right[i], expected, `loop right i=${i}`);
  }
});

test('plan 10: clip order and ids kept, non-finite rate/duration give [], inputs untouched and unaliased', () => {
  const a = clip({ id: 'second-time', offsetSec: 2.0 });
  const b = clip({ id: 'first-time', offsetSec: 0.5 });
  const input = Object.freeze([Object.freeze(a), Object.freeze(b)]);
  const snapshot = JSON.stringify(input);
  const out = sfxSchedule({ clips: input, rate: RATE, durationSec: 3, positionSec: 0 });
  assert.deepEqual(out.map((e) => e.id), ['second-time', 'first-time']);
  assert.equal(JSON.stringify(input), snapshot);
  assert.notEqual(out, input);
  assert.notEqual(out[0].points, input[0].points);
  out[0].points.push({ t: 99, v: 99 });
  assert.equal(JSON.stringify(input), snapshot);

  assert.deepEqual(sfxSchedule({ clips: [clip()], rate: NaN, durationSec: 3, positionSec: 0 }), []);
  assert.deepEqual(sfxSchedule({ clips: [clip()], rate: Infinity, durationSec: 3, positionSec: 0 }), []);
  assert.deepEqual(sfxSchedule({ clips: [clip()], rate: RATE, durationSec: NaN, positionSec: 0 }), []);
  assert.deepEqual(sfxSchedule({ clips: [clip({ lengthSamples: 0 })], rate: RATE, durationSec: 3, positionSec: 0 }), []);
});
