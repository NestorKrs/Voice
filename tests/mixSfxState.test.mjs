import test from 'node:test';
import assert from 'node:assert/strict';
import { sfxToPresent, sfxFromPresent, sfxSameRecords } from '../src/mixSfxState.js';
import { createHistory, push, undo, redo, canUndo, canRedo } from '../src/mixHistory.js';

function rawClip(over = {}) {
  return {
    id: 'sfx-1', name: ' Bell ', fullSec: 2, offsetSec: 0.5,
    trimStartSec: 0.25, trimEndSec: 1.5, gain: 5,
    fadeInSec: 0.2, fadeOutSec: 0.3, loop: true, duck: true,
    buffer: new Float32Array([1, 2, 3]), ...over,
  };
}

test('state 1: sfxToPresent returns exactly ten plain normalized keys, no buffer data', () => {
  const input = rawClip();
  const out = sfxToPresent([input]);
  assert.equal(out.length, 1);
  assert.deepEqual(
    Object.keys(out[0]).sort(),
    ['duck', 'fadeInSec', 'fadeOutSec', 'gain', 'id', 'loop', 'name', 'offsetSec', 'trimEndSec', 'trimStartSec'],
  );
  assert.equal(out[0].gain, 2); // clamped from 5 by normalizeSfxClip
  assert.equal(out[0].name, 'Bell');
  assert.equal(out[0].trimStartSec, 0.25);
  assert.equal(out[0].trimEndSec, 1.5);
  assert.equal(out[0].loop, true);
  assert.equal(out[0].duck, true);
  assert.ok(!JSON.stringify(out).includes('buffer'));
  assert.notEqual(out[0], input);
  assert.equal(input.gain, 5);
  out[0].gain = 9;
  assert.equal(input.gain, 5);

  assert.deepEqual(sfxToPresent(null), []);
  assert.deepEqual(sfxToPresent('nope'), []);
  assert.deepEqual(sfxToPresent([]), []);
});

test('state 2: sfxFromPresent drops records without a buffer, keeps order', () => {
  const bufA = new Float32Array([1]);
  const bufC = new Float32Array([3]);
  const records = [
    { id: 'a', offsetSec: 1 },
    { id: 'b', offsetSec: 2 },
    { id: 'c', offsetSec: 3 },
  ];
  const clips = sfxFromPresent(records, { a: bufA, c: bufC });
  assert.deepEqual(clips.map((c) => c.id), ['a', 'c']);
  assert.equal(clips[0].buffer, bufA);
  assert.equal(clips[1].buffer, bufC);
  assert.equal(clips[0].offsetSec, 1);
  assert.ok(!('buffer' in records[0])); // inputs not mutated

  const viaMap = sfxFromPresent(records, new Map([['b', bufA]]));
  assert.deepEqual(viaMap.map((c) => c.id), ['b']);

  assert.deepEqual(sfxFromPresent(null, { a: bufA }), []);
  assert.deepEqual(sfxFromPresent(records, null), []);
  assert.deepEqual(sfxFromPresent(records, undefined), []);
});

test('state 3: records ride through the real mixHistory unchanged', () => {
  const record = sfxToPresent([rawClip()])[0];
  const first = { musicStartSec: 0, sfx: [] };
  const second = { musicStartSec: 0, sfx: [record] };

  let history = createHistory(first);
  assert.equal(canUndo(history), false);
  history = push(history, second);
  assert.equal(canUndo(history), true);
  assert.equal(canRedo(history), false);

  const undone = undo(history);
  assert.deepEqual(undone.present, first);
  assert.equal(canRedo(undone), true);
  assert.deepEqual(redo(undone).present, second);

  // Pushing an identical present (equal by JSON, per mixHistory S4) adds nothing.
  const clone = JSON.parse(JSON.stringify(second));
  const again = push(history, clone);
  assert.equal(again, history);
  assert.equal(again.past.length, 1);

  assert.equal(sfxSameRecords([record], JSON.parse(JSON.stringify([record]))), true);
  const moved = { ...record, offsetSec: record.offsetSec + 1 };
  assert.equal(sfxSameRecords([record], [moved]), false);
  assert.equal(sfxSameRecords([], []), true);
  assert.equal(sfxSameRecords(null, []), false);
  assert.equal(sfxSameRecords(null, null), true);
});
