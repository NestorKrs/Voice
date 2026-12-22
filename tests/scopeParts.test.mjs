import test from 'node:test';
import assert from 'node:assert/strict';
import { partOptions, partState } from '../src/scopeParts.js';

test('one part gives only Part 1 and its ready state', () => {
  assert.deepEqual(partOptions(['ready'], 0), [
    { value: 'chunk-0', label: 'Part 1', state: 'ready', active: true, disabled: false, title: 'Part 1', ariaLabel: 'Part 1, ready, active' },
  ]);
});

test('two ready parts give All first only when asked, then every part', () => {
  const parts = partOptions(['ready', 'ready'], 1, true);
  assert.deepEqual(parts.map((p) => p.value), ['all', 'chunk-0', 'chunk-1']);
  assert.equal(parts[0].label, 'All');
  assert.deepEqual(parts.slice(1).map((p) => p.label), ['Part 1', 'Part 2']);
  assert.deepEqual(parts.slice(1).map((p) => p.active), [false, true]);
});

test('a not ready part is disabled and says so in its aria-label', () => {
  const parts = partOptions(['ready', 'queued'], 0);
  assert.equal(parts[1].disabled, true);
  assert.equal(parts[1].state, 'not-generated');
  assert.equal(parts[1].title, 'Part 2');
  assert.equal(parts[1].ariaLabel, 'Part 2, not generated');
});

test('generating and failed keep their own states', () => {
  const parts = partOptions(['generating', 'failed'], 0);
  assert.equal(parts[0].state, 'generating');
  assert.equal(parts[0].active, true);
  assert.equal(parts[1].state, 'failed');
  assert.equal(parts[1].active, false);
});

test('active combines with ready and generating', () => {
  const parts = partOptions(['ready', 'generating'], 1);
  assert.equal(parts[0].active, false);
  assert.equal(parts[1].active, true);
  assert.equal(parts[1].state, 'generating');
  assert.equal(parts[1].ariaLabel, 'Part 2, generating, active');
});

test('no parts gives an empty list and no All without two ready parts', () => {
  assert.deepEqual(partOptions([], 0, true), []);
  assert.deepEqual(partOptions(['ready'], 0, true).map((p) => p.value), ['chunk-0']);
});

test('partState maps every status', () => {
  assert.equal(partState('ready'), 'ready');
  assert.equal(partState('generating'), 'generating');
  assert.equal(partState('failed'), 'failed');
  assert.equal(partState('queued'), 'not-generated');
});