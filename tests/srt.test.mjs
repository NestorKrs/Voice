import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSrt, formatSrtTime } from '../src/srt.js';

test('formatSrtTime builds HH:MM:SS,mmm and rounds to milliseconds', () => {
  assert.equal(formatSrtTime(0), '00:00:00,000');
  assert.equal(formatSrtTime(1.5), '00:00:01,500');
  assert.equal(formatSrtTime(3661.0075), '01:01:01,008');
  assert.equal(formatSrtTime(59.9996), '00:01:00,000');
});

test('formatSrtTime gives zero for negative or non-finite input', () => {
  assert.equal(formatSrtTime(-1), '00:00:00,000');
  assert.equal(formatSrtTime(NaN), '00:00:00,000');
  assert.equal(formatSrtTime(Infinity), '00:00:00,000');
});

test('buildSrt skips empty text and non-positive spans and renumbers', () => {
  const items = [
    { startSec: 0, endSec: 1.5, text: 'Hello' },
    { startSec: 2, endSec: 3, text: '   ' },
    { startSec: 4, endSec: 4, text: 'no span' },
    { startSec: 5, endSec: 6, text: 'Bye' },
  ];
  assert.equal(
    buildSrt(items),
    '1\n00:00:00,000 --> 00:00:01,500\nHello\n\n2\n00:00:05,000 --> 00:00:06,000\nBye\n',
  );
});

test('buildSrt keeps inner newlines and trims the ends', () => {
  assert.equal(
    buildSrt([{ startSec: 0, endSec: 1, text: '  line one\nline two  ' }]),
    '1\n00:00:00,000 --> 00:00:01,000\nline one\nline two\n',
  );
});

test('buildSrt does not mutate its input and returns empty for no usable items', () => {
  const items = [{ startSec: 2, endSec: 1, text: 'skip' }];
  const snapshot = JSON.parse(JSON.stringify(items));
  assert.equal(buildSrt(items), '');
  assert.deepEqual(items, snapshot);
  assert.equal(buildSrt([]), '');
  assert.equal(buildSrt(null), '');
});