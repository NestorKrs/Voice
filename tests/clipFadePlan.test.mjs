import assert from 'node:assert/strict';
import test from 'node:test';
import { fadeGain } from '../src/clipFades.js';
import { fadePlan } from '../src/clipFadePlan.js';

function interpolate(points, sample) {
  for (let i = 0; i < points.length; i += 1) {
    if (points[i].sample === sample) return points[i].gain;
    if (i + 1 < points.length && points[i].sample < sample && sample < points[i + 1].sample) {
      const t = (sample - points[i].sample) / (points[i + 1].sample - points[i].sample);
      return points[i].gain + t * (points[i + 1].gain - points[i].gain);
    }
  }
  throw new Error(`sample ${sample} outside the plan`);
}

test('a) no fades returns the two edge points at gain 1', () => {
  const segments = [{ start: 0, end: 100 }];
  const fades = [];
  const before = JSON.stringify([segments, fades]);
  assert.deepEqual(fadePlan(segments, fades, 0, 100), [
    { sample: 0, gain: 1 },
    { sample: 100, gain: 1 },
  ]);
  assert.equal(JSON.stringify([segments, fades]), before);
});

test('b) one clip with fade-in 100 and fade-out 50', () => {
  const plan = fadePlan(
    [{ start: 0, end: 400 }],
    [{ inN: 100, outN: 50 }],
    0, 400,
  );
  // 0/100=0; 100/100=1 and (400-100)/50=1; 350/100=1 and (400-350)/50=1; 0/50=0.
  assert.deepEqual(plan, [
    { sample: 0, gain: 0 },
    { sample: 100, gain: 1 },
    { sample: 350, gain: 1 },
    { sample: 400, gain: 0 },
  ]);
});

test('c) range starting mid fade-in carries the interpolated gain', () => {
  const plan = fadePlan(
    [{ start: 0, end: 400 }],
    [{ inN: 100, outN: 0 }],
    40, 200,
  );
  // 40/100=0.4 at the clamped first edge; 100/100=1; 200 is not on a ramp.
  assert.deepEqual(plan, [
    { sample: 40, gain: 0.4 },
    { sample: 100, gain: 1 },
    { sample: 200, gain: 1 },
  ]);
  assert.equal(plan[0].gain, fadeGain({ inN: 100, outN: 0 }, 400, 40));
});

test('d) a cut emits the fade-out end then the fade-in start at one sample', () => {
  const plan = fadePlan(
    [{ start: 0, end: 200 }, { start: 200, end: 400 }],
    [{ inN: 0, outN: 50 }, { inN: 50, outN: 0 }],
    0, 400,
  );
  // A: (200-150)/50=1 then 0/50=0. B: 0/50=0 then 50/50=1.
  assert.deepEqual(plan, [
    { sample: 0, gain: 1 },
    { sample: 150, gain: 1 },
    { sample: 200, gain: 0 },
    { sample: 200, gain: 0 },
    { sample: 250, gain: 1 },
    { sample: 400, gain: 1 },
  ]);
  assert.equal(plan[2].sample, plan[3].sample);
  assert.notEqual(plan[2], plan[3]);
  assert.equal(plan[2].gain, fadeGain({ inN: 0, outN: 50 }, 200, 200));
  assert.equal(plan[3].gain, fadeGain({ inN: 50, outN: 0 }, 200, 0));
});

test('e) linear interpolation of the plan matches fadeGain at every sample', () => {
  const segments = [
    { start: 0, end: 120 },
    { start: 120, end: 260 },
    { start: 260, end: 400 },
  ];
  const fades = [
    { inN: 30, outN: 20 },
    { inN: 25, outN: 25 },
    { inN: 20, outN: 40 },
  ];
  const plan = fadePlan(segments, fades, 0, 400);
  assert.deepEqual(plan, [
    { sample: 0, gain: 0 },
    { sample: 30, gain: 1 },
    { sample: 100, gain: 1 },
    { sample: 120, gain: 0 },
    { sample: 120, gain: 0 },
    { sample: 145, gain: 1 },
    { sample: 235, gain: 1 },
    { sample: 260, gain: 0 },
    { sample: 260, gain: 0 },
    { sample: 280, gain: 1 },
    { sample: 360, gain: 1 },
    { sample: 400, gain: 0 },
  ]);
  for (let sample = 0; sample <= 400; sample += 1) {
    const index = sample < 120 ? 0 : sample < 260 ? 1 : 2;
    const { start, end } = segments[index];
    const expected = fadeGain(fades[index], end - start, sample - start);
    const actual = interpolate(plan, sample);
    assert.ok(Math.abs(actual - expected) < 1e-6, `sample ${sample}: ${actual} vs ${expected}`);
  }
});

test('f) short fades, missing entries, empty segments and inverted ranges', () => {
  const segments = [
    { start: 0, end: 100 },
    { start: 100, end: 200 },
    { start: 200, end: 300 },
  ];
  assert.deepEqual(fadePlan(segments, [{ inN: 20, outN: 0 }], 0, 300), [
    { sample: 0, gain: 0 },
    { sample: 20, gain: 1 },
    { sample: 300, gain: 1 },
  ]);
  assert.deepEqual(fadePlan(
    segments,
    [{ inN: 0, outN: 10 }, undefined, { inN: 10, outN: 0 }],
    0, 300,
  ), [
    { sample: 0, gain: 1 },
    { sample: 90, gain: 1 },
    { sample: 100, gain: 0 },
    { sample: 200, gain: 0 },
    { sample: 210, gain: 1 },
    { sample: 300, gain: 1 },
  ]);
  const sparse = [];
  sparse[2] = { inN: 10, outN: 0 };
  assert.deepEqual(fadePlan(segments, sparse, 0, 300), [
    { sample: 0, gain: 1 },
    { sample: 200, gain: 0 },
    { sample: 210, gain: 1 },
    { sample: 300, gain: 1 },
  ]);
  assert.deepEqual(fadePlan(segments, [], 100, 100), []);
  assert.deepEqual(fadePlan(segments, [], 200, 100), []);
  assert.deepEqual(fadePlan(
    [{ start: 0, end: 0 }, { start: 100, end: 50 }, { start: 200, end: 300 }],
    [{ inN: 10, outN: 10 }, { inN: 10, outN: 10 }, { inN: 10, outN: 10 }],
    0, 300,
  ), [
    { sample: 0, gain: 1 },
    { sample: 200, gain: 0 },
    { sample: 210, gain: 1 },
    { sample: 290, gain: 1 },
    { sample: 300, gain: 0 },
  ]);
});
