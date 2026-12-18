import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_SEGMENTS, groupSize, buildStrip } from '../src/chunkStrip.js';

test('five ready chunks with no playing index give five ready segments of one chunk', () => {
  const segments = buildStrip({ statuses: ['ready', 'ready', 'ready', 'ready', 'ready'], playingIndex: -1 });
  assert.equal(segments.length, 5);
  segments.forEach((s, i) => {
    assert.equal(s.state, 'ready');
    assert.equal(s.from, i);
    assert.equal(s.to, i);
    assert.equal(s.count, 1);
  });
});

test('the strip caps at 60 segments and groups above that', () => {
  assert.equal(groupSize(60), 1);
  assert.equal(groupSize(61), 2);
  assert.equal(groupSize(120), 2);
  assert.equal(groupSize(0), 1);
  assert.equal(groupSize(Infinity), 1);

  const sixty = buildStrip({ statuses: Array(60).fill('ready'), playingIndex: -1 });
  assert.equal(sixty.length, 60);
  assert.ok(sixty.every((s) => s.count === 1));

  const sixtyOne = buildStrip({ statuses: Array(61).fill('ready'), playingIndex: -1 });
  assert.equal(sixtyOne.length, 31);
  assert.equal(sixtyOne[0].from, 0);
  assert.equal(sixtyOne[0].to, 1);
  assert.equal(sixtyOne[0].count, 2);
  assert.equal(sixtyOne[30].from, 60);
  assert.equal(sixtyOne[30].to, 60);
  assert.equal(sixtyOne[30].count, 1);

  const hundredTwenty = buildStrip({ statuses: Array(120).fill('ready'), playingIndex: -1 });
  assert.equal(hundredTwenty.length, 60);
  assert.ok(hundredTwenty.every((s) => s.count === 2));
  assert.equal(hundredTwenty[0].from, 0);
  assert.equal(hundredTwenty[0].to, 1);
  assert.equal(hundredTwenty[59].from, 118);
  assert.equal(hundredTwenty[59].to, 119);
});

test('a playing chunk and played chunks below it drive the single-chunk states', () => {
  const segments = buildStrip({
    statuses: ['ready', 'ready', 'ready', 'queued', 'queued'],
    playingIndex: 1,
  });
  assert.deepEqual(segments.map((s) => s.state), ['played', 'playing', 'ready', 'queued', 'queued']);
  assert.deepEqual(segments.map((s) => s.from), [0, 1, 2, 3, 4]);
});

test('group priority is failed, playing, generating, queued, partial, played, ready', () => {
  const cases = [
    { statuses: ['failed', 'ready', 'queued', 'queued'], playingIndex: -1, expected: 'failed' },
    { statuses: ['ready', 'generating', 'queued', 'queued'], playingIndex: -1, expected: 'generating' },
    { statuses: ['queued', 'ready', 'queued', 'queued'], playingIndex: -1, expected: 'partial' },
    { statuses: ['queued', 'queued', 'queued', 'queued'], playingIndex: -1, expected: 'queued' },
    { statuses: ['ready', 'ready', 'queued', 'queued'], playingIndex: 5, expected: 'played' },
  ];
  for (const c of cases) {
    const segments = buildStrip({ statuses: c.statuses, playingIndex: c.playingIndex, max: 2 });
    assert.equal(segments.length, 2, 'two groups of two');
    assert.equal(segments[0].state, c.expected, 'first group of ' + c.statuses.join(','));
    assert.equal(segments[0].from, 0);
    assert.equal(segments[0].to, 1);
    assert.equal(segments[0].count, 2);
  }
});

test('a playing chunk inside a two-chunk group wins over a ready neighbour', () => {
  const segments = buildStrip({
    statuses: ['ready', 'ready', 'queued', 'queued'],
    playingIndex: 1,
    max: 2,
  });
  assert.equal(segments.length, 2);
  assert.equal(segments[0].state, 'playing');
  assert.deepEqual([segments[0].from, segments[0].to], [0, 1]);
});

test('empty and non-array statuses give [] and the input is not mutated', () => {
  assert.deepEqual(buildStrip({ statuses: [], playingIndex: -1 }), []);
  assert.deepEqual(buildStrip({ statuses: 'ready', playingIndex: -1 }), []);
  assert.deepEqual(buildStrip({ playingIndex: -1 }), []);

  const frozen = Object.freeze(['ready', 'ready', 'queued']);
  const before = frozen.slice();
  const segments = buildStrip({ statuses: frozen, playingIndex: -1 });
  assert.deepEqual(frozen, before);
  assert.equal(segments.length, 3);
  assert.deepEqual(segments.map((s) => s.state), ['ready', 'ready', 'queued']);

  const fractional = buildStrip({ statuses: ['ready', 'ready'], playingIndex: 1.5, max: 2 });
  assert.deepEqual(fractional.map((s) => s.state), ['ready', 'ready']);
});