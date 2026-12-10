import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ARRANGED_SECONDS,
  arrangeClips,
  arrangedSeconds,
  defaultLayout,
} from '../src/mixArrange.js';

const ramp = (count) => Float32Array.from({ length: count }, (_, i) => i / 20);

const same = (actual, expected) => {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < expected.length; i += 1) {
    assert.ok(Math.abs(actual[i] - expected[i]) <= 1e-6, 'sample ' + i + ': ' + actual[i] + ' != ' + expected[i]);
  }
};

test('arrangeClips places two clips with no overlap and zeros the rest', () => {
  const out = arrangeClips({
    samples: ramp(20),
    rate: 10,
    clips: [
      { startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 0, fadeOutN: 0 },
      { startSample: 4, endSample: 8, offsetSec: 0.5, fadeInN: 0, fadeOutN: 0 },
    ],
    totalSec: 1.5,
  });
  assert.equal(out.length, 15);
  same(out, [0, 0.05, 0.1, 0.15, 0, 0.2, 0.25, 0.3, 0.35, 0, 0, 0, 0, 0, 0]);
});

test('arrangeClips sums overlaps and clamps to 1', () => {
  const out = arrangeClips({
    samples: new Float32Array([1, 1, 1, 1]),
    rate: 10,
    clips: [
      { startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 0, fadeOutN: 0 },
      { startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 0, fadeOutN: 0 },
    ],
    totalSec: 0.4,
  });
  same(out, [1, 1, 1, 1]);
});

test('arrangeClips applies hand-computed two-sample fades in and out', () => {
  const out = arrangeClips({
    samples: new Float32Array([1, 1, 1, 1]),
    rate: 10,
    clips: [{ startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 2, fadeOutN: 2 }],
    totalSec: 0.4,
  });
  same(out, [0, 0.5, 0.5, 0]);
});

test('arrangeClips clamps fadeOut to length minus fadeIn', () => {
  const out = arrangeClips({
    samples: new Float32Array([1, 1, 1, 1]),
    rate: 10,
    clips: [{ startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 3, fadeOutN: 5 }],
    totalSec: 0.4,
  });
  same(out, [0, 1 / 3, 2 / 3, 0]);
});

test('arrangeClips cuts the front for a negative offset', () => {
  const out = arrangeClips({
    samples: ramp(4),
    rate: 10,
    clips: [{ startSample: 0, endSample: 4, offsetSec: -0.2, fadeInN: 0, fadeOutN: 0 }],
    totalSec: 0.5,
  });
  same(out, [0.1, 0.15, 0, 0, 0]);
});

test('arrangeClips cuts past the end and clamps indexes to the buffer', () => {
  const out = arrangeClips({
    samples: ramp(10),
    rate: 10,
    clips: [{ startSample: -5, endSample: 20, offsetSec: 0, fadeInN: 0, fadeOutN: 0 }],
    totalSec: 0.5,
  });
  same(out, [0, 0.05, 0.1, 0.15, 0.2]);
});

test('arrangeClips with totalSec 0 returns an empty buffer', () => {
  const out = arrangeClips({
    samples: ramp(4),
    rate: 10,
    clips: [{ startSample: 0, endSample: 4, offsetSec: 0, fadeInN: 0, fadeOutN: 0 }],
    totalSec: 0,
  });
  assert.equal(out.length, 0);
});

test('defaultLayout packs clips back to back with the gap and does not mutate input', () => {
  const clips = [
    { startSample: 0, endSample: 4, offsetSec: 9, fadeInN: 0, fadeOutN: 0 },
    { startSample: 4, endSample: 8, offsetSec: 9, fadeInN: 0, fadeOutN: 0 },
  ];
  const laid = defaultLayout(clips, 10, 0.3);
  assert.deepEqual(laid.map((clip) => clip.offsetSec), [0, 0.7]);
  assert.deepEqual(clips.map((clip) => clip.offsetSec), [9, 9]);
  assert.equal(arrangedSeconds(laid, 10), 1.1);
  assert.equal(MAX_ARRANGED_SECONDS, 600);
});

test('arrangedSeconds is the end of the latest block and 0 for no clips', () => {
  assert.equal(arrangedSeconds([], 10), 0);
  assert.equal(
    arrangedSeconds([{ startSample: 0, endSample: 4, offsetSec: 0.5 }], 10),
    0.9,
  );
});