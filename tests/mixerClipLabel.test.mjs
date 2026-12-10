import test from 'node:test';
import assert from 'node:assert/strict';
import { mixerClipLabel } from '../src/mixerClipLabel.js';

test('mixerClipLabel takes the first two words', () => {
  assert.equal(mixerClipLabel('Hello world from me', 3, []), 'Hello world');
});

test('mixerClipLabel keeps a single word', () => {
  assert.equal(mixerClipLabel('Solo', 1, []), 'Solo');
});

test('mixerClipLabel collapses extra spaces', () => {
  assert.equal(mixerClipLabel('  Hello   world  ', 2, []), 'Hello world');
});

test('mixerClipLabel splits tabs and newlines', () => {
  assert.equal(mixerClipLabel('Hello\tworld\nagain', 4, []), 'Hello world');
});

test('mixerClipLabel falls back to the row number for an empty name', () => {
  assert.equal(mixerClipLabel('', 7, []), 'Clip 7');
});

test('mixerClipLabel falls back for a whitespace-only name', () => {
  assert.equal(mixerClipLabel(' \t\n ', 8, []), 'Clip 8');
});

test('mixerClipLabel ignores words after the second', () => {
  assert.equal(mixerClipLabel('one two three four', 5, []), 'one two');
});

test('mixerClipLabel suffixes a duplicate', () => {
  assert.equal(mixerClipLabel('Hello world', 1, ['Hello world']), 'Hello world 2');
});

test('mixerClipLabel finds the next free suffix after triples', () => {
  assert.equal(
    mixerClipLabel('Hello world', 1, ['Hello world', 'Hello world 2', 'Hello world 3']),
    'Hello world 4',
  );
});

test('mixerClipLabel compares taken labels case-insensitively', () => {
  assert.equal(mixerClipLabel('Hello World', 1, ['hello world']), 'Hello World 2');
});

test('mixerClipLabel keeps accents and non-Latin letters as typed', () => {
  assert.equal(mixerClipLabel('Café crème', 2, []), 'Café crème');
  assert.equal(mixerClipLabel('Привет мир', 3, []), 'Привет мир');
});