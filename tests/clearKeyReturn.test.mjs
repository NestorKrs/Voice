import test from 'node:test';
import assert from 'node:assert/strict';
import { clearKey, saveKey, hasKey } from '../src/settingsStore.js';

function makeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('clearKey returns true and removes the key', () => {
  const s = makeStorage();
  saveKey(s, 'abc');
  assert.equal(clearKey(s), true);
  assert.equal(hasKey(s), false);
});

test('clearKey returns false when removeItem throws and leaves the key in place', () => {
  const s = makeStorage();
  saveKey(s, 'abc');
  const failing = {
    getItem: (k) => s.getItem(k),
    setItem: (k, v) => s.setItem(k, v),
    removeItem() { throw new Error('denied'); },
  };
  assert.equal(clearKey(failing), false);
  assert.equal(hasKey(s), true, 'the key must still be there when removal failed');
});