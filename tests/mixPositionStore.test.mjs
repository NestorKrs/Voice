import test from 'node:test';
import assert from 'node:assert/strict';
import { readMixerPosition, restoreMixerPosition, STORE_KEY, writeMixerPosition } from '../src/mixPositionStore.js';

function makeStorage(initial = null) {
  const entries = new Map(initial === null ? [] : [[STORE_KEY, initial]]);
  return {
    entries,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}

test('one storage key round-trips Mixer view in seconds and playhead', () => {
  const storage = makeStorage();
  assert.equal(writeMixerPosition(storage, { view: { start: 48000, span: 96000 }, positionSec: 3.5, rate: 48000 }), true);
  assert.deepEqual([...storage.entries.keys()], [STORE_KEY]);
  assert.deepEqual(readMixerPosition(storage), { viewStartSec: 1, viewSpanSec: 2, positionSec: 3.5, rate: 48000 });
});

test('restore scales the view to the new rate and clamps both view and playhead', () => {
  const saved = { viewStartSec: 8, viewSpanSec: 6, positionSec: 20, rate: 48000 };
  assert.deepEqual(restoreMixerPosition(saved, 480000, 10, 24000), {
    view: { start: 192000, span: 144000 },
    positionSec: 10,
  });
  assert.deepEqual(restoreMixerPosition(saved, 100000, 10, 24000), {
    view: { start: 0, span: 100000 },
    positionSec: 10,
  });
});

test('invalid storage and unavailable storage fail closed', () => {
  assert.equal(readMixerPosition(makeStorage('{')), null);
  assert.equal(readMixerPosition({ getItem() { throw new Error('blocked'); } }), null);
  assert.equal(writeMixerPosition({ setItem() { throw new Error('blocked'); } }, { view: { start: 1, span: 2 }, positionSec: 1, rate: 1 }), false);
  assert.equal(restoreMixerPosition(null, 100, 1, 1), null);
  assert.equal(restoreMixerPosition({ viewStartSec: 0, viewSpanSec: 1, positionSec: 0, rate: 1 }, 0, 1, 1), null);
});
