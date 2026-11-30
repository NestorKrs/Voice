import assert from 'node:assert/strict';
import test from 'node:test';
import { fadeGain } from '../src/clipFades.js';
import { fadePlan } from '../src/clipFadePlan.js';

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
    { sample: 250, gain: 1 },
    { sample: 400, gain: 1 },
  ]);
  assert.equal(plan[2].sample, 200);
  assert.equal(plan[2].gain, fadeGain({ inN: 0, outN: 50 }, 200, 200));
  assert.equal(plan[2].gain, fadeGain({ inN: 50, outN: 0 }, 200, 0));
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
    { sample: 145, gain: 1 },
    { sample: 235, gain: 1 },
    { sample: 260, gain: 0 },
    { sample: 280, gain: 1 },
    { sample: 360, gain: 1 },
    { sample: 400, gain: 0 },
  ]);
  for (let sample = 0; sample <= 400; sample += 1) {
    const index = sample < 120 ? 0 : sample < 260 ? 1 : 2;
    const { start, end } = segments[index];
    const expected = fadeGain(fades[index], end - start, sample - start);
    const actual = planGain(plan, sample);
    assert.ok(Math.abs(actual - expected) < 1e-6, `sample ${sample}: ${actual} vs ${expected}`);
  }

  const mixedSegments = [
    { start: 0, end: 100 },
    { start: 100, end: 200 },
    { start: 200, end: 300 },
    { start: 300, end: 420 },
    { start: 420, end: 500 },
  ];
  const mixedFades = [
    { inN: 0, outN: 0 },
    { inN: 20, outN: 0 },
    { inN: 0, outN: 30 },
    { inN: 25, outN: 35 },
    { inN: 0, outN: 0 },
  ];
  const mixedPlan = fadePlan(mixedSegments, mixedFades, 0, 500);
  for (let sample = 0; sample < 500; sample += 1) {
    const index = mixedSegments.findIndex((item) => sample >= item.start && sample < item.end);
    const { start, end } = mixedSegments[index];
    const expected = fadeGain(mixedFades[index], end - start, sample - start);
    const actual = planGain(mixedPlan, sample);
    assert.ok(Math.abs(actual - expected) < 1e-6, `mixed sample ${sample}: ${actual} vs ${expected}`);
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
    { sample: 100, gain: 1 },
    { sample: 200, gain: 1 },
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
    { sample: 100, gain: 1 },
    { sample: 200, gain: 1 },
    { sample: 200, gain: 0 },
    { sample: 210, gain: 1 },
    { sample: 300, gain: 1 },
  ]);
  const sparse = [];
  sparse[2] = { inN: 10, outN: 0 };
  assert.deepEqual(fadePlan(segments, sparse, 0, 300), [
    { sample: 0, gain: 1 },
    { sample: 100, gain: 1 },
    { sample: 200, gain: 1 },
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

// Interpret a plan the way the player does: linear between points, and where
// two points share a sample the later set gain wins from that sample onward.
function planGain(points, sample) {
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    if (point.sample === sample) {
      let gain = point.gain;
      while (i + 1 < points.length && points[i + 1].sample === sample) {
        i += 1;
        gain = points[i].gain;
      }
      return gain;
    }
    if (i + 1 < points.length && point.sample < sample && sample < points[i + 1].sample) {
      const t = (sample - point.sample) / (points[i + 1].sample - point.sample);
      return point.gain + t * (points[i + 1].gain - point.gain);
    }
  }
  throw new Error(`sample ${sample} outside the plan`);
}

const noFade = { inN: 0, outN: 0 };
const expectedGain = (segments, fades, sample) => {
  const segment = segments.find((item) => sample >= item.start && sample < item.end);
  const index = segments.indexOf(segment);
  return fadeGain(fades[index] || noFade, segment.end - segment.start, sample - segment.start);
};
const assertPlanMatchesFades = (points, segments, fades, from, to) => {
  for (let sample = from; sample < to; sample += 1) {
    const expected = expectedGain(segments, fades, sample);
    const actual = planGain(points, sample);
    assert.ok(Math.abs(actual - expected) < 1e-6, `sample ${sample}: ${actual} vs ${expected}`);
  }
};

test('g) a fade-out followed by a clip with no fades stays at gain 1 over the next clip', () => {
  const segments = [{ start: 0, end: 400 }, { start: 400, end: 800 }];
  const fades = [{ inN: 0, outN: 100 }, noFade];
  const plan = fadePlan(segments, fades, 0, 800);
  assertPlanMatchesFades(plan, segments, fades, 400, 800);
  assert.ok(Math.abs(planGain(plan, 400) - 1) < 1e-6);
  assert.ok(Math.abs(planGain(plan, 401) - 1) < 1e-6);
});

test('h) a fade-in only clip returns to 1 for the rest of the range', () => {
  const segments = [{ start: 0, end: 400 }, { start: 400, end: 800 }];
  const fades = [{ inN: 100, outN: 0 }, noFade];
  assertPlanMatchesFades(fadePlan(segments, fades, 0, 800), segments, fades, 100, 800);
});

test('i) a clip with no fades before a fade-in stays at gain 1', () => {
  const segments = [{ start: 0, end: 400 }, { start: 400, end: 800 }];
  const fades = [noFade, { inN: 100, outN: 0 }];
  assertPlanMatchesFades(fadePlan(segments, fades, 0, 800), segments, fades, 0, 800);
});

test('j) a range starting in a no-fade clip after a fade-out is all gain 1', () => {
  const segments = [{ start: 0, end: 400 }, { start: 400, end: 800 }];
  const fades = [{ inN: 0, outN: 100 }, noFade];
  assertPlanMatchesFades(fadePlan(segments, fades, 400, 800), segments, fades, 400, 800);
});

test('k) a no-fade clip after a clip with only a fade-out stays at gain 1', () => {
  const segments = [
    { start: 0, end: 400 },
    { start: 400, end: 800 },
    { start: 800, end: 1200 },
  ];
  const fades = [noFade, { inN: 0, outN: 100 }, noFade];
  assertPlanMatchesFades(fadePlan(segments, fades, 0, 1200), segments, fades, 800, 1200);
});
