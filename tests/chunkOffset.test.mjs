import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkStartInText } from '../src/chunkOffset.js';

test('finds chunk starts when whitespace was collapsed', () => {
  const text = 'First sentence.\n\nSecond   sentence.  Third.';
  const chunks = ['First sentence.', 'Second sentence.', 'Third.'];
  assert.equal(chunkStartInText(text, chunks, 0), 0);
  assert.equal(chunkStartInText(text, chunks, 1), text.indexOf('Second'));
  assert.equal(chunkStartInText(text, chunks, 2), text.indexOf('Third'));
});

test('handles tags and break tags inside chunks', () => {
  const text = 'Intro [firm] here. <break time="1s"/> Then next.';
  const chunks = ['Intro [firm] here.', '<break time="1s"/> Then next.'];
  assert.equal(chunkStartInText(text, chunks, 0), 0);
  assert.equal(chunkStartInText(text, chunks, 1), text.indexOf('<break'));
});

test('repeated identical sentences map to the right occurrence', () => {
  const text = 'Same. Same. Same.';
  const chunks = ['Same.', 'Same.', 'Same.'];
  assert.equal(chunkStartInText(text, chunks, 0), 0);
  assert.equal(chunkStartInText(text, chunks, 1), 6);
  assert.equal(chunkStartInText(text, chunks, 2), 12);
});

test('CRLF text', () => {
  const text = 'First line.\r\nSecond line.';
  const chunks = ['First line.', 'Second line.'];
  assert.equal(chunkStartInText(text, chunks, 0), 0);
  assert.equal(chunkStartInText(text, chunks, 1), text.indexOf('Second'));
});

test('returns -1 when a chunk cannot be found', () => {
  const text = 'Only one chunk here.';
  const chunks = ['Only one chunk here.', 'Missing chunk.'];
  assert.equal(chunkStartInText(text, chunks, 1), -1);
});

test('returns -1 for an out-of-range or non-integer index', () => {
  const text = 'A. B.';
  const chunks = ['A.', 'B.'];
  assert.equal(chunkStartInText(text, chunks, 2), -1);
  assert.equal(chunkStartInText(text, chunks, -1), -1);
  assert.equal(chunkStartInText(text, chunks, 1.5), -1);
});

test('does not mutate its inputs', () => {
  const text = 'A. B.';
  const chunks = Object.freeze(['A.', 'B.']);
  const snapshot = JSON.stringify({ text, chunks });
  chunkStartInText(text, chunks, 1);
  assert.equal(JSON.stringify({ text, chunks }), snapshot);
});