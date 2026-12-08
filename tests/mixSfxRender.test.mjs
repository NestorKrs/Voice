import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSfxBus } from '../src/mixSfxRender.js';

// Batch 20261208-11 task 5. Rate 10 unless stated; every expected value hand-derived.

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

function assertSeq(actual, expected, label) {
  assert.equal(actual.length, expected.length, `${label} length`);
  for (let i = 0; i < expected.length; i += 1) {
    assert.ok(near(actual[i], expected[i]), `${label}[${i}]=${actual[i]} want ${expected[i]}`);
  }
}

const mono = (values) => new Float32Array(values);

test('(1) mono clip at offset 1.0 s lands at samples 10-14 on both sides', () => {
  const { left, right } = renderSfxBus({
    clips: [{ buffer: mono([1, 1, 1, 1, 1]), offsetSec: 1.0 }],
    rate: 10,
    totalSec: 3,
  });
  const expected = [...Array(10).fill(0), 1, 1, 1, 1, 1, ...Array(15).fill(0)];
  assertSeq(left, expected, 'left');
  assertSeq(right, expected, 'right');
});

test('(2) clip gain scales, and gain 3 is limited to 2 by normalizeSfxClip', () => {
  const at = (gain) => renderSfxBus({
    clips: [{ buffer: mono([1, 1, 1, 1, 1]), offsetSec: 1.0, gain }],
    rate: 10,
    totalSec: 3,
  }).left;
  assert.ok(near(at(0.5)[10], 0.5));
  assert.ok(near(at(3)[10], 2));
});

test('(3) stereo clip keeps left and right separate', () => {
  const { left, right } = renderSfxBus({
    clips: [{ buffer: [mono([1, 1, 1, 1, 1]), mono([2, 2, 2, 2, 2])], offsetSec: 0 }],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(left, [1, 1, 1, 1, 1, 0, 0, 0, 0, 0], 'left');
  assertSeq(right, [2, 2, 2, 2, 2, 0, 0, 0, 0, 0], 'right');
});

test('(4) trim 0.2-0.5 s of [1..10] gives [3,4,5] then silence', () => {
  const { left } = renderSfxBus({
    clips: [{ buffer: mono([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), offsetSec: 0, trimStartSec: 0.2, trimEndSec: 0.5 }],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(left, [3, 4, 5, 0, 0, 0, 0, 0, 0, 0], 'left');
});

test('(5) negative offset -0.3 s starts inside the clip at sample 3', () => {
  const { left } = renderSfxBus({
    clips: [{ buffer: mono([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), offsetSec: -0.3 }],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(left, [4, 5, 6, 7, 8, 9, 10, 0, 0, 0], 'left');
});

test('(6) loop repeats [1,2,3] from offset 0.5 s to the output end', () => {
  const { left } = renderSfxBus({
    clips: [{ buffer: mono([1, 2, 3]), offsetSec: 0.5, loop: true }],
    rate: 10,
    totalSec: 1.2,
  });
  assertSeq(left, [0, 0, 0, 0, 0, 1, 2, 3, 1, 2, 3, 1], 'left');
});

test('(7) loop with offset -0.1 s starts at the second sample', () => {
  const { left } = renderSfxBus({
    clips: [{ buffer: mono([1, 2, 3]), offsetSec: -0.1, loop: true }],
    rate: 10,
    totalSec: 1.2,
  });
  assertSeq(left, [2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1], 'left');
});

test('(8) fades: in over 0.4 s, out over the last 0.3 s of the clip', () => {
  const { left } = renderSfxBus({
    clips: [{
      buffer: mono([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
      offsetSec: 0,
      fadeInSec: 0.4,
      fadeOutSec: 0.3,
    }],
    rate: 10,
    totalSec: 1.5,
  });
  assertSeq(left, [0, 0.25, 0.5, 0.75, 1, 1, 1, 1, 2 / 3, 1 / 3, 0, 0, 0, 0, 0], 'left');
});

test('(9) two clips are added sample by sample', () => {
  const { left } = renderSfxBus({
    clips: [
      { buffer: mono([1, 1, 1, 1, 1]), offsetSec: 0 },
      { buffer: mono([2, 2, 2, 2, 2]), offsetSec: 0.3 },
    ],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(left, [1, 1, 1, 3, 3, 2, 2, 2, 0, 0], 'left');
});

test('(10) edges: after-end clip, past-end cut, zero total, empty list, non-finite offset', () => {
  const after = renderSfxBus({
    clips: [{ buffer: mono([1, 1, 1]), offsetSec: 5 }],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(after.left, Array(10).fill(0), 'after.left');

  const past = renderSfxBus({
    clips: [{ buffer: mono([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), offsetSec: 0.8 }],
    rate: 10,
    totalSec: 1,
  });
  assertSeq(past.left, [0, 0, 0, 0, 0, 0, 0, 0, 1, 1], 'past.left');

  const zero = renderSfxBus({ clips: [{ buffer: mono([1]), offsetSec: 0 }], rate: 10, totalSec: 0 });
  assert.equal(zero.left.length, 0);
  assert.equal(zero.right.length, 0);

  const empty = renderSfxBus({ clips: [], rate: 10, totalSec: 1 });
  assertSeq(empty.left, Array(10).fill(0), 'empty.left');
  assertSeq(empty.right, Array(10).fill(0), 'empty.right');

  const nanOffset = renderSfxBus({
    clips: [{ buffer: mono([1, 1, 1]), offsetSec: NaN }],
    rate: 10,
    totalSec: 0.5,
  });
  assertSeq(nanOffset.left, [1, 1, 1, 0, 0], 'nanOffset.left');
});

test('(11) inputs are unchanged and the result aliases no input', () => {
  // Typed arrays cannot be Object.frozen (it throws), so buffers are snapshot-compared
  // and the clips array/objects are deep-frozen instead.
  const buffer = mono([1, 2, 3, 4]);
  const clip = Object.freeze({ buffer, offsetSec: 0.1, gain: 0.5 });
  const clips = Object.freeze([clip]);
  const before = Array.from(buffer);
  const { left, right } = renderSfxBus({ clips, rate: 10, totalSec: 1 });
  assert.deepEqual(Array.from(buffer), before);
  assert.notEqual(left, buffer);
  assert.notEqual(right, buffer);
  assert.equal(clips.length, 1);
  assert.equal(clips[0], clip);
  assertSeq(left, [0, 0.5, 1, 1.5, 2, 0, 0, 0, 0, 0], 'left');
});
