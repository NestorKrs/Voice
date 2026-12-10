import test from 'node:test';
import assert from 'node:assert/strict';
import { cutsAtSentences } from '../src/sentenceCuts.js';

// rate 100, one character == one sample, total 1000 samples.
const map = (index) => index / 100;

test('cutsAtSentences maps sentence ends to sorted unique samples', () => {
  const result = cutsAtSentences({
    sentenceEnds: [150, 50, 100],
    indexToTime: map,
    total: 1000,
    rate: 100,
  });
  assert.deepEqual(result.cuts, [50, 100, 150]);
  assert.equal(result.skipped, 0);
});

test('cutsAtSentences drops positions outside (0, total) and counts them', () => {
  const result = cutsAtSentences({
    sentenceEnds: [0, 1000],
    indexToTime: map,
    total: 1000,
    rate: 100,
  });
  assert.deepEqual(result.cuts, []);
  assert.equal(result.skipped, 2);
});

test('cutsAtSentences enforces the minimum gap from the previous cut', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 110],
    indexToTime: map,
    total: 1000,
    rate: 100,
    minGapMs: 200,
  });
  assert.deepEqual(result.cuts, [100]);
  assert.equal(result.skipped, 1);
});

test('cutsAtSentences keeps the minimum gap from 0 and from the end', () => {
  const closeStart = cutsAtSentences({
    sentenceEnds: [10],
    indexToTime: map,
    total: 1000,
    rate: 100,
    minGapMs: 200,
  });
  assert.deepEqual(closeStart.cuts, []);
  assert.equal(closeStart.skipped, 1);

  const closeEnd = cutsAtSentences({
    sentenceEnds: [990],
    indexToTime: map,
    total: 1000,
    rate: 100,
    minGapMs: 200,
  });
  assert.deepEqual(closeEnd.cuts, []);
  assert.equal(closeEnd.skipped, 1);
});

test('cutsAtSentences drops duplicate positions and counts them', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 100],
    indexToTime: map,
    total: 1000,
    rate: 100,
  });
  assert.deepEqual(result.cuts, [100]);
  assert.equal(result.skipped, 1);
});

test('cutsAtSentences uses 200 ms by default and tolerates a non-array input', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 110],
    indexToTime: map,
    total: 1000,
    rate: 100,
  });
  assert.deepEqual(result.cuts, [100]);
  assert.deepEqual(cutsAtSentences({ indexToTime: map, total: 1000, rate: 100 }), { cuts: [], skipped: 0 });
});