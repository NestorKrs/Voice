import test from 'node:test';
import assert from 'node:assert/strict';
import { clearKeyOutcome } from '../src/settingsStore.js';

test('clearKeyOutcome keeps the key shown as set and exposes the exact failure notice', () => {
  assert.deepEqual(clearKeyOutcome(true, false), { keySet: true, notice: 'Key could not be cleared.', failed: true });
});

test('clearKeyOutcome hides the key and shows the success notice on success', () => {
  assert.deepEqual(clearKeyOutcome(true, true), { keySet: false, notice: 'Key cleared.', failed: false });
});

test('clearKeyOutcome never reports a failed clear as a cleared key', () => {
  const outcome = clearKeyOutcome(false, false);
  assert.equal(outcome.keySet, false);
  assert.equal(outcome.notice, 'Key could not be cleared.');
  assert.equal(outcome.failed, true);
});