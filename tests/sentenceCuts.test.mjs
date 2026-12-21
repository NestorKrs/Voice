import test from 'node:test';
import assert from 'node:assert/strict';
import { cutsAtSentences } from '../src/sentenceCuts.js';
import { stripDirectives } from '../src/directives.js';
import { sentenceRanges } from '../src/highlight.js';

// rate 100, one character == one sample, total 1000 samples.
const map = (index) => index / 100;
const pause = (start, end) => ({ start, end });

test('cutsAtSentences maps every sentence end inside a pause to the pause middle', () => {
  const result = cutsAtSentences({
    sentenceEnds: [150, 50, 100],
    indexToTime: map,
    total: 1000,
    rate: 100,
    silences: [pause(0.4, 0.6), pause(0.9, 1.1), pause(1.4, 1.6)],
  });
  assert.deepEqual(result.cuts, [50, 100, 150]);
  assert.equal(result.matched, 3);
  assert.equal(result.skipped, 0);
});

test('cutsAtSentences places the cut in the middle, not at the boundary', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100],
    indexToTime: map,
    total: 1000,
    rate: 100,
    silences: [pause(0.8, 1.4)],
  });
  assert.deepEqual(result.cuts, [110]);
  assert.equal(result.matched, 1);
});

test('cutsAtSentences gives no cut to a boundary without a pause', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 500],
    indexToTime: map,
    total: 1000,
    rate: 100,
    silences: [pause(0.9, 1.1)],
  });
  assert.deepEqual(result.cuts, [100]);
  assert.equal(result.matched, 1);
});

test('cutsAtSentences applies the part offset in whole-text scope', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 300],
    indexToTime: map,
    total: 1000,
    rate: 100,
    offset: 500,
    silences: [pause(0.9, 1.1), pause(2.9, 3.1)],
  });
  assert.deepEqual(result.cuts, [600, 800]);
  assert.equal(result.matched, 2);
});

test('cutsAtSentences drops a pause middle outside (0, part length)', () => {
  const result = cutsAtSentences({
    sentenceEnds: [1000],
    indexToTime: map,
    total: 1000,
    rate: 100,
    silences: [pause(9.95, 10.05)],
  });
  assert.deepEqual(result.cuts, []);
  assert.equal(result.matched, 1);
  assert.equal(result.skipped, 1);
});

test('cutsAtSentences enforces the minimum gap from the previous cut', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 110],
    indexToTime: map,
    total: 1000,
    rate: 100,
    minGapMs: 200,
    silences: [pause(0.9, 1.1), pause(1.09, 1.11)],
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
    silences: [pause(0.0, 0.2)],
  });
  assert.deepEqual(closeStart.cuts, []);
  assert.equal(closeStart.skipped, 1);

  const closeEnd = cutsAtSentences({
    sentenceEnds: [990],
    indexToTime: map,
    total: 1000,
    rate: 100,
    minGapMs: 200,
    silences: [pause(9.8, 10.0)],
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
    silences: [pause(0.9, 1.1)],
  });
  assert.deepEqual(result.cuts, [100]);
  assert.equal(result.matched, 2);
  assert.equal(result.skipped, 1);
});

test('cutsAtSentences uses 200 ms by default and tolerates a non-array input', () => {
  const result = cutsAtSentences({
    sentenceEnds: [100, 110],
    indexToTime: map,
    total: 1000,
    rate: 100,
    silences: [pause(0.9, 1.1), pause(1.09, 1.11)],
  });
  assert.deepEqual(result.cuts, [100]);
  assert.deepEqual(cutsAtSentences({ indexToTime: map, total: 1000, rate: 100 }), { cuts: [], skipped: 0, matched: 0 });
});

test('tags and pause markers do not shift the sentence boundaries', () => {
  const marked = 'One two. [pause] Three four. <break time="0.5s"/>Five six.';
  const clean = 'One two. Three four. Five six.';
  assert.deepEqual(sentenceRanges(stripDirectives(marked)).map((range) => range.end), sentenceRanges(clean).map((range) => range.end));
});