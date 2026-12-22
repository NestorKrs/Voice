import test from 'node:test';
import assert from 'node:assert/strict';
import { preferredPart, partOptions } from '../src/scopeParts.js';

const statuses = (...list) => list;

test('preferredPart opens Part 1 when it is ready', () => {
  assert.equal(preferredPart(partOptions(statuses('ready', 'ready'), -1, false)), 'chunk-0');
});

test('preferredPart opens the first ready part when Part 1 has no audio', () => {
  const options = partOptions(statuses('not-generated', 'ready', 'ready'), -1, false);
  assert.equal(preferredPart(options), 'chunk-1');
});

test('preferredPart falls back to Part 1 when nothing is ready', () => {
  const options = partOptions(statuses('not-generated', 'not-generated'), -1, false);
  assert.equal(preferredPart(options), 'chunk-0');
});

test('preferredPart ignores the joined scope and prefers a real part', () => {
  const options = partOptions(statuses('ready', 'ready'), -1, true);
  assert.equal(options[0].value, 'all');
  assert.equal(preferredPart(options), 'chunk-0');
});

test('preferredPart returns an empty string for an empty list', () => {
  assert.equal(preferredPart([]), '');
});