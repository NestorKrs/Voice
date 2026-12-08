import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SFX_CLIPS,
  MAX_SFX_CLIP_SECONDS,
  sfxClipLength,
  normalizeSfxClip,
  addSfxClip,
  removeSfxClip,
  updateSfxClip,
  totalSfxSeconds,
  packRows,
} from '../src/mixSfx.js';

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

function clip(id, offsetSec, length) {
  return normalizeSfxClip({ id, fullSec: length, offsetSec });
}

test('the first-pass limits are the agreed numbers', () => {
  assert.equal(MAX_SFX_CLIPS, 16);
  assert.equal(MAX_SFX_CLIP_SECONDS, 60);
});

test('normalizeSfxClip fills defaults for a bare raw clip', () => {
  const out = normalizeSfxClip({ id: 7, name: '  boom  ', fullSec: 4 });
  assert.deepEqual(out, {
    id: '7',
    name: 'boom',
    fullSec: 4,
    offsetSec: 0,
    trimStartSec: 0,
    trimEndSec: 4,
    gain: 1,
    fadeInSec: 0,
    fadeOutSec: 0,
    loop: false,
    duck: false,
  });
});

test('normalizeSfxClip clamps gain and offset, and defaults a NaN gain to 1', () => {
  assert.equal(normalizeSfxClip({ fullSec: 4, gain: 3 }).gain, 2);
  assert.equal(normalizeSfxClip({ fullSec: 4, gain: -1 }).gain, 0);
  assert.equal(normalizeSfxClip({ fullSec: 4, gain: NaN }).gain, 1);
  assert.equal(normalizeSfxClip({ fullSec: 4, offsetSec: 5000 }).offsetSec, 3600);
  assert.equal(normalizeSfxClip({ fullSec: 4, offsetSec: -5000 }).offsetSec, -3600);
});

test('normalizeSfxClip trims, limits fades to the length, and rounds fades to 0.01', () => {
  const trimmed = normalizeSfxClip({ fullSec: 4, trimStartSec: 1, trimEndSec: 3 });
  assert.equal(sfxClipLength(trimmed), 2);
  const faded = normalizeSfxClip({ fullSec: 4, fadeInSec: 3, fadeOutSec: 3 });
  assert.equal(faded.fadeInSec, 3);
  assert.equal(faded.fadeOutSec, 1);
  assert.equal(normalizeSfxClip({ fullSec: 4, fadeInSec: 0.234 }).fadeInSec, 0.23);
});

test('normalizeSfxClip cuts the name to 80 characters', () => {
  const out = normalizeSfxClip({ fullSec: 4, name: 'x'.repeat(100) });
  assert.equal(out.name.length, 80);
  assert.equal(out.name, 'x'.repeat(80));
});

test('normalizeSfxClip widens a sub-minimum trim to 0.1 seconds', () => {
  const out = normalizeSfxClip({ fullSec: 4, trimStartSec: 1, trimEndSec: 1.05 });
  assert.equal(out.trimStartSec, 1);
  assert.ok(Math.abs(out.trimEndSec - 1.1) < 1e-9, `trimEndSec ${out.trimEndSec} !== 1.1`);
});

test('normalizeSfxClip never mutates its input', () => {
  const raw = deepFreeze({ id: 'a', name: ' boom ', fullSec: 4, trimStartSec: 1, trimEndSec: 3, gain: 3 });
  const out = normalizeSfxClip(raw);
  assert.deepEqual(raw, { id: 'a', name: ' boom ', fullSec: 4, trimStartSec: 1, trimEndSec: 3, gain: 3 });
  assert.notEqual(out, raw);
});

test('sfxClipLength is never negative and is 0 for non-finite values', () => {
  assert.equal(sfxClipLength({ trimStartSec: 3, trimEndSec: 1 }), 0);
  assert.equal(sfxClipLength({ trimStartSec: NaN, trimEndSec: 2 }), 0);
  assert.equal(sfxClipLength({ trimStartSec: 0, trimEndSec: Infinity }), 0);
  assert.equal(sfxClipLength(clip('a', 0, 4)), 4);
});

test('addSfxClip assigns sfx-1 to an empty list and continues past the highest id', () => {
  const first = addSfxClip([], { fullSec: 2 });
  assert.equal(first.error, '');
  assert.equal(first.list.length, 1);
  assert.equal(first.list[0].id, 'sfx-1');
  const list = [clip('sfx-1', 0, 1), clip('sfx-3', 0, 1)];
  const out = addSfxClip(list, { fullSec: 2 });
  assert.equal(out.list[2].id, 'sfx-4');
});

test('addSfxClip replaces a duplicate id with the next free id', () => {
  const list = [clip('sfx-1', 0, 1), clip('sfx-3', 0, 1)];
  const out = addSfxClip(list, { id: 'sfx-1', fullSec: 2 });
  assert.equal(out.list[2].id, 'sfx-4');
  assert.equal(out.error, '');
});

test('addSfxClip at 16 clips returns the identical list and the exact error', () => {
  const list = Array.from({ length: 16 }, (_, i) => clip(`sfx-${i + 1}`, 0, 1));
  const out = addSfxClip(list, { fullSec: 2 });
  assert.equal(out.list, list);
  assert.equal(out.error, 'Sound effect limit reached (16).');
});

test('addSfxClip never mutates the input list', () => {
  const list = deepFreeze([clip('sfx-1', 0, 1)]);
  const out = addSfxClip(list, { fullSec: 2 });
  assert.notEqual(out.list, list);
  assert.equal(list.length, 1);
  assert.equal(out.list.length, 2);
});

test('removeSfxClip removes the right clip and keeps identity for an unknown id', () => {
  const list = [clip('a', 0, 1), clip('b', 0, 1), clip('c', 0, 1)];
  const out = removeSfxClip(list, 'b');
  assert.deepEqual(out.map((c) => c.id), ['a', 'c']);
  assert.notEqual(out, list);
  assert.equal(removeSfxClip(list, 'missing'), list);
});

test('updateSfxClip clamps through normalize and cannot change the id', () => {
  const list = [clip('a', 0, 4)];
  const out = updateSfxClip(list, 'a', { id: 'changed', gain: 5 });
  assert.equal(out[0].id, 'a');
  assert.equal(out[0].gain, 2);
  assert.notEqual(out, list);
  assert.equal(updateSfxClip(list, 'missing', { gain: 0.5 }), list);
});

test('totalSfxSeconds sums clip lengths and is 0 for an empty list', () => {
  const list = [clip('a', 0, 4), clip('b', 0, 4), clip('c', 0, 2), clip('d', 0, 1)];
  assert.equal(totalSfxSeconds(list), 11);
  assert.equal(totalSfxSeconds([]), 0);
});

test('packRows shares a row when a clip starts exactly at the previous end', () => {
  const a = clip('a', 0, 4);
  const b = clip('b', 2, 4);
  const c = clip('c', 4, 2);
  const d = clip('d', 10, 1);
  assert.deepEqual(packRows([a, b, c, d]), { rows: [0, 1, 0, 0], rowCount: 2 });
});

test('packRows reports rows in the original list order', () => {
  const a = clip('a', 0, 4);
  const b = clip('b', 2, 4);
  const c = clip('c', 4, 2);
  const d = clip('d', 10, 1);
  assert.deepEqual(packRows([d, c, b, a]), { rows: [0, 0, 1, 0], rowCount: 2 });
});

test('packRows stacks identical overlapping clips on separate rows', () => {
  const list = [clip('a', 0, 4), clip('b', 0, 4), clip('c', 0, 4)];
  assert.deepEqual(packRows(list), { rows: [0, 1, 2], rowCount: 3 });
});

test('packRows gives an empty list no rows', () => {
  assert.deepEqual(packRows([]), { rows: [], rowCount: 0 });
});

test('packRows still places a zero-length clip on the first fitting row', () => {
  const zero = clip('z', 0, 0);
  const a = clip('a', 0, 4);
  assert.deepEqual(packRows([zero, a]), { rows: [0, 0], rowCount: 1 });
});
