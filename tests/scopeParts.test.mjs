import test from 'node:test';
import assert from 'node:assert/strict';
import { scopeButtonParts } from '../src/scopeParts.js';

test('one part gives only Part 1', () => {
  assert.deepEqual(scopeButtonParts([true]), [
    { value: 'chunk-0', label: 'Part 1', disabled: false, title: undefined },
  ]);
});

test('two ready parts give All first, then every part', () => {
  assert.deepEqual(scopeButtonParts([true, true]), [
    { value: 'all', label: 'All', disabled: false, title: 'All ready parts joined.' },
    { value: 'chunk-0', label: 'Part 1', disabled: false, title: undefined },
    { value: 'chunk-1', label: 'Part 2', disabled: false, title: undefined },
  ]);
});

test('three parts with one not ready keeps All and disables only that part', () => {
  const parts = scopeButtonParts([true, false, true]);
  assert.deepEqual(parts.map((p) => p.value), ['all', 'chunk-0', 'chunk-1', 'chunk-2']);
  assert.deepEqual(parts.map((p) => p.label), ['All', 'Part 1', 'Part 2', 'Part 3']);
  assert.deepEqual(parts.map((p) => p.disabled), [false, false, true, false]);
  assert.equal(parts[2].title, 'Not ready');
  assert.equal(parts[0].title, 'All ready parts joined.');
});

test('one ready part out of three gives no All and disables the others', () => {
  const parts = scopeButtonParts([false, true, false]);
  assert.deepEqual(parts.map((p) => p.value), ['chunk-0', 'chunk-1', 'chunk-2']);
  assert.deepEqual(parts.map((p) => p.disabled), [true, false, true]);
  assert.equal(parts[0].title, 'Not ready');
  assert.equal(parts[2].title, 'Not ready');
});

test('no parts gives an empty list', () => {
  assert.deepEqual(scopeButtonParts([]), []);
});