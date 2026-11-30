import test from 'node:test';
import assert from 'node:assert/strict';

import { nudgeTarget } from '../src/seekNudge.js';

test('forward adds the delta', () => {
  assert.equal(nudgeTarget(10, 100, 5), 15);
});

test('back subtracts the delta', () => {
  assert.equal(nudgeTarget(10, 100, -5), 5);
});

test('a backward target clamps to 0', () => {
  assert.equal(nudgeTarget(3, 100, -5), 0);
});

test('a forward target clamps to the total', () => {
  assert.equal(nudgeTarget(98, 100, 5), 100);
});

test('a zero total clamps to 0', () => {
  assert.equal(nudgeTarget(0, 0, 5), 0);
  assert.equal(nudgeTarget(4, 0, -5), 0);
});

test('a non-finite position or total is treated as 0', () => {
  assert.equal(nudgeTarget(NaN, 100, 5), 5);
  assert.equal(nudgeTarget(10, NaN, 5), 0);
});