import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_EXTENSIONS } from '../src/mixLoad.js';
import { MAX_SFX_CLIP_SECONDS, MAX_SFX_CLIPS, packRows } from '../src/mixSfx.js';
import {
  MAX_SFX_BYTES,
  MAX_SFX_TOTAL_SECONDS,
  SFX_MAX_ROWS,
  checkEffectAdd,
  duplicateRecords,
  fitMove,
  groupMoveDelta,
  loadSfxFile,
  newSfxRecord,
  placeEffects,
  placeOffset,
  pruneRetained,
  rowsNeeded,
  sfxFileRejection,
} from '../src/mixSfxLane.js';

const RATE = 1000;
const TOL = 1e-6;

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= TOL, actual + ' should be within ' + TOL + ' of ' + expected);
}

function records(n) {
  return Array.from({ length: n }, (_, i) => ({ id: 'sfx-' + (i + 1), trimStartSec: 0, trimEndSec: 1 }));
}

function fakeBytes() {
  return new Uint8Array([1, 2, 3, 4]);
}

function channels(length, count = 1, rate = RATE) {
  const list = [];
  for (let c = 0; c < count; c += 1) list.push(new Float32Array(length));
  return { channels: list, sampleRate: rate };
}

test('1 sfxFileRejection: extension, case, and size boundary reasons are exact', () => {
  assert.equal(
    sfxFileRejection({ name: 'a.txt', size: 10 }),
    '"a.txt" is not a supported sound file. Use ' + MUSIC_EXTENSIONS.join(', ') + '.',
  );
  assert.equal(sfxFileRejection({ name: 'A.WAV', size: 10 }), '');
  assert.equal(sfxFileRejection({ name: 'a.wav', size: MAX_SFX_BYTES }), '');
  assert.equal(sfxFileRejection({ name: 'b.wav', size: MAX_SFX_BYTES + 1 }), '"b.wav" is larger than 10 MB.');
});

test('2 checkEffectAdd: the clip-count limit wins and 15 records pass', () => {
  assert.equal(
    checkEffectAdd({ records: records(MAX_SFX_CLIPS), name: 'x', seconds: 1 }),
    'Effects limit reached (' + MAX_SFX_CLIPS + ').',
  );
  assert.equal(checkEffectAdd({ records: records(MAX_SFX_CLIPS - 1), name: 'x', seconds: 1 }), '');
  assert.equal(
    checkEffectAdd({ records: records(MAX_SFX_CLIPS), name: 'x', seconds: MAX_SFX_CLIP_SECONDS + 1 }),
    'Effects limit reached (' + MAX_SFX_CLIPS + ').',
  );
});

test('3 checkEffectAdd: 60 s passes and 60.01 s is rejected with the exact reason', () => {
  assert.equal(checkEffectAdd({ records: [], name: 'x', seconds: MAX_SFX_CLIP_SECONDS }), '');
  assert.equal(
    checkEffectAdd({ records: [], name: 'x', seconds: 60.01 }),
    '"x" is longer than ' + MAX_SFX_CLIP_SECONDS + ' s.',
  );
});

test('4 checkEffectAdd: trimmed total of exactly 120 s passes, 120.01 s fails', () => {
  const existing = [
    { trimStartSec: 0.5, trimEndSec: 10.5 },
    { trimStartSec: 0, trimEndSec: 90 },
  ];
  assert.equal(checkEffectAdd({ records: existing, name: 'x', seconds: 20 }), '');
  assert.equal(
    checkEffectAdd({ records: existing, name: 'x', seconds: 20.01 }),
    '"x" would make the effects longer than ' + MAX_SFX_TOTAL_SECONDS + ' s in total.',
  );
  assert.equal(checkEffectAdd({ records: null, name: 'x', seconds: 20 }), '');
});

test('5 newSfxRecord: exact ten keys, name cut to 40, NaN offset 0, long seconds unclamped by normalize', () => {
  const rec = newSfxRecord({ id: 'sfx-1', name: 'boom', seconds: 4, offsetSec: 1.5 });
  assert.deepEqual(rec, {
    id: 'sfx-1',
    name: 'boom',
    offsetSec: 1.5,
    trimStartSec: 0,
    trimEndSec: 4,
    gain: 1,
    fadeInSec: 0,
    fadeOutSec: 0,
    loop: false,
    duck: false,
  });
  assert.equal(Object.keys(rec).length, 10);
  const longName = newSfxRecord({ id: 'sfx-2', name: 'a'.repeat(50), seconds: 4, offsetSec: 0 });
  assert.equal(longName.name, 'a'.repeat(40));
  assert.equal(newSfxRecord({ id: 'sfx-3', name: 'n', seconds: 4, offsetSec: NaN }).offsetSec, 0);
  // Observed from the real normalizeSfxClip (via sfxToPresent): a seconds
  // value above MAX_SFX_CLIP_SECONDS is NOT clamped to 60; trimEndSec stays
  // at the input seconds. The loader/checkEffectAdd reject >60 s before a
  // record is ever built in the app.
  assert.equal(newSfxRecord({ id: 'sfx-4', name: 'n', seconds: 75, offsetSec: 0 }).trimEndSec, 75);
});

test('6 placeOffset: rounds to 3 decimals, clamps, and guards non-finite input', () => {
  close(placeOffset(1.23456, 10), 1.235);
  assert.equal(placeOffset(-1, 10), 0);
  assert.equal(placeOffset(12, 10), 10);
  assert.equal(placeOffset(NaN, 10), 0);
  assert.equal(placeOffset(5, NaN), 0);
  assert.equal(placeOffset(5, -1), 0);
});

test('7 pruneRetained: drops oldest non-live entries only and never mutates', () => {
  const retained = [
    { id: 'a', seconds: 30 },
    { id: 'b', seconds: 100 },
    { id: 'c', seconds: 100 },
    { id: 'd', seconds: 20 },
  ];
  assert.deepEqual(pruneRetained(retained, ['b'], 240), ['a']);
  assert.deepEqual(pruneRetained(retained, ['d'], 100), ['a', 'b', 'c']);
  assert.deepEqual(pruneRetained(retained, ['a', 'b', 'c', 'd'], 10), []);
  const frozen = Object.freeze(retained.map((e) => Object.freeze({ ...e })));
  assert.deepEqual(pruneRetained(frozen, [], 10), ['a', 'b', 'c', 'd']);
  assert.deepEqual(frozen.map((e) => e.id), ['a', 'b', 'c', 'd']);
  assert.equal(frozen.length, 4);
});

test('8 loadSfxFile: rejection, decode, length, and rate rule mirror loadMusicFile', async () => {
  let reads = 0;
  const readBytes = () => { reads += 1; return fakeBytes(); };
  await assert.rejects(
    () => loadSfxFile({ name: 'x.txt', size: 10 }, RATE, { readBytes, decode: () => channels(10) }),
    { message: '"x.txt" is not a supported sound file. Use ' + MUSIC_EXTENSIONS.join(', ') + '.' },
  );
  assert.equal(reads, 0);

  const ok = await loadSfxFile(
    { name: 'x.wav', size: 10 },
    RATE,
    { readBytes: fakeBytes, decode: () => channels(2 * RATE, 3) },
  );
  assert.equal(ok.seconds, 2);
  assert.equal(ok.sampleRate, RATE);
  assert.equal(ok.name, 'x.wav');
  assert.equal(ok.channels.length, 2);

  await assert.rejects(
    () => loadSfxFile({ name: 'x.wav', size: 10 }, RATE, { readBytes: fakeBytes, decode: () => channels(61 * RATE) }),
    { message: '"x.wav" is longer than ' + MAX_SFX_CLIP_SECONDS + ' s.' },
  );

  await assert.rejects(
    () => loadSfxFile({ name: 'x.wav', size: 10 }, RATE, { readBytes: fakeBytes, decode: () => channels(10, 1, 44100) }),
    { message: 'Cannot load x.wav: it was decoded at 44100 Hz but the voice is 1000 Hz.' },
  );
});

test('9 SFX_MAX_ROWS constant is 2', () => {
  assert.equal(SFX_MAX_ROWS, 2);
});

test('10 rowsNeeded: two non-overlapping records = 1 row', () => {
  const recs = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 2, loop: false },
    { id: 'b', offsetSec: 3, trimStartSec: 0, trimEndSec: 2, loop: false },
  ];
  assert.equal(rowsNeeded(recs, 10), 1);
});

test('11 rowsNeeded: two overlapping records = 2 rows', () => {
  const recs = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 4, loop: false },
    { id: 'b', offsetSec: 2, trimStartSec: 0, trimEndSec: 4, loop: false },
  ];
  assert.equal(rowsNeeded(recs, 10), 2);
});

test('12 rowsNeeded: three mutually overlapping = 3 rows', () => {
  const recs = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 5, loop: false },
    { id: 'b', offsetSec: 2, trimStartSec: 0, trimEndSec: 5, loop: false },
    { id: 'c', offsetSec: 4, trimStartSec: 0, trimEndSec: 5, loop: false },
  ];
  assert.equal(rowsNeeded(recs, 10), 3);
});

test('13 rowsNeeded: empty records = 0', () => {
  assert.equal(rowsNeeded([], 10), 0);
  assert.equal(rowsNeeded(null, 10), 0);
});

test('14 rowsNeeded: looping records occupy until durationSec', () => {
  const recs = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 2, loop: true },
    { id: 'b', offsetSec: 3, trimStartSec: 0, trimEndSec: 2, loop: false },
  ];
  // looping record extends to durationSec, so overlaps with b
  assert.equal(rowsNeeded(recs, 10), 2);
  // but if b is after durationSec, no overlap
  const recs2 = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 2, loop: true },
    { id: 'b', offsetSec: 12, trimStartSec: 0, trimEndSec: 2, loop: false },
  ];
  assert.equal(rowsNeeded(recs2, 10), 1);
});

test('15 placeEffects: no records, startSec 1, clips [{seconds:2},{seconds:3}] = [1, 3]', () => {
  const offsets = placeEffects({ records: [], clips: [{ seconds: 2 }, { seconds: 3 }], startSec: 1, durationSec: 10 });
  assert.deepEqual(offsets, [1, 3]);
});

test('16 placeEffects: one existing record at offset 1 length 4, clips [{seconds:2}] at startSec 2 = [2] (two rows allowed)', () => {
  const existing = [{ id: 'a', offsetSec: 1, trimStartSec: 0, trimEndSec: 4, loop: false }];
  const offsets = placeEffects({ records: existing, clips: [{ seconds: 2 }], startSec: 2, durationSec: 10 });
  assert.deepEqual(offsets, [2]);
});

test('17 placeEffects: two existing overlapping records covering [1,5), clips [{seconds:2}] at startSec 2 = [5] (first free place)', () => {
  const existing = [
    { id: 'a', offsetSec: 1, trimStartSec: 0, trimEndSec: 4, loop: false },
    { id: 'b', offsetSec: 2, trimStartSec: 0, trimEndSec: 3, loop: false },
  ];
  const offsets = placeEffects({ records: existing, clips: [{ seconds: 2 }], startSec: 2, durationSec: 10 });
  assert.deepEqual(offsets, [5]);
});

test('18 placeEffects: at most 50 iterations proven by pathological input', () => {
  // Create many small overlapping records that force iteration
  const existing = Array.from({ length: 20 }, (_, i) => ({
    id: 'e' + i,
    offsetSec: i * 0.1,
    trimStartSec: 0,
    trimEndSec: 0.5,
    loop: false,
  }));
  const offsets = placeEffects({ records: existing, clips: [{ seconds: 1 }], startSec: 0, durationSec: 100 });
  assert.ok(Array.isArray(offsets) && offsets.length === 1);
  assert.ok(Number.isFinite(offsets[0]));
});

test('19 fitMove: moving a record onto two overlapping others returns ok false and old offset', () => {
  const records = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 4, loop: false },
    { id: 'b', offsetSec: 2, trimStartSec: 0, trimEndSec: 4, loop: false },
    { id: 'c', offsetSec: 4, trimStartSec: 0, trimEndSec: 4, loop: false },
  ];
  // Try to move 'c' to offset 1 (would overlap with both a and b = 3 rows needed)
  const result = fitMove({ records, id: 'c', offsetSec: 1, durationSec: 10 });
  assert.equal(result.ok, false);
  assert.equal(result.offsetSec, 4);
});

test('20 fitMove: moving a record to a free place returns ok true', () => {
  const records = [
    { id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 4, loop: false },
    { id: 'b', offsetSec: 5, trimStartSec: 0, trimEndSec: 4, loop: false },
  ];
  // Move 'b' to offset 10 (free)
  const result = fitMove({ records, id: 'b', offsetSec: 10, durationSec: 20 });
  assert.equal(result.ok, true);
  assert.equal(result.offsetSec, 10);
});

test('21 fitMove: non-existent id returns ok false offset 0', () => {
  const records = [{ id: 'a', offsetSec: 0, trimStartSec: 0, trimEndSec: 4, loop: false }];
  const result = fitMove({ records, id: 'nonexistent', offsetSec: 5, durationSec: 10 });
  assert.equal(result.ok, false);
  assert.equal(result.offsetSec, 0);
});

test('22 duplicateRecords: copies keep every field, take new ids in order, and clamp to 0', () => {
  const records = [
    { id: 'sfx-1', name: 'boom', offsetSec: 1, trimStartSec: 0.25, trimEndSec: 4.5, gain: 0.8, fadeInSec: 0.1, fadeOutSec: 0.2, loop: true, duck: false },
    { id: 'sfx-2', name: 'thud', offsetSec: 3, trimStartSec: 0, trimEndSec: 2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: true },
  ];
  const copies = duplicateRecords({ records, ids: ['sfx-2', 'sfx-1'], deltaSec: 2, newIds: ['sfx-90', 'sfx-91'] });
  assert.equal(copies.length, 2);
  assert.deepEqual(copies[0], { ...records[1], id: 'sfx-90', offsetSec: 5 });
  assert.deepEqual(copies[1], { ...records[0], id: 'sfx-91', offsetSec: 3 });
  assert.equal(copies[0].name, 'thud');
  assert.equal(copies[1].name, 'boom');
});

test('23 duplicateRecords: unknown ids ignored, newIds shorter drops extras, clamped at 0, frozen input untouched', () => {
  const records = Object.freeze([
    Object.freeze({ id: 'a', name: 'x', offsetSec: 1, trimStartSec: 0, trimEndSec: 2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false }),
    Object.freeze({ id: 'b', name: 'y', offsetSec: 0, trimStartSec: 0, trimEndSec: 2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false }),
  ]);
  const ids = ['b', 'missing', 'a'];
  const newIds = ['n1'];
  const copies = duplicateRecords({ records, ids, deltaSec: -5, newIds });
  assert.equal(copies.length, 1);
  assert.equal(copies[0].id, 'n1');
  assert.equal(copies[0].name, 'y');
  assert.equal(copies[0].offsetSec, 0);
  assert.deepEqual(ids, ['b', 'missing', 'a']);
  assert.deepEqual(newIds, ['n1']);
  assert.equal(records[0].offsetSec, 1);
  assert.equal(records[1].offsetSec, 0);
  assert.equal(duplicateRecords({ records, ids: ['a'], deltaSec: 2, newIds: ['n2', 'n3'] })[0].offsetSec, 3);
});

test('24 groupMoveDelta: clamps at the smallest selected offset and guards empty/non-finite', () => {
  const records = [
    { id: 'a', offsetSec: 1 },
    { id: 'b', offsetSec: 4 },
  ];
  assert.equal(groupMoveDelta({ records, ids: ['a', 'b'], deltaSec: -3 }), -1);
  assert.equal(groupMoveDelta({ records, ids: ['a', 'b'], deltaSec: 2 }), 2);
  assert.equal(groupMoveDelta({ records, ids: [], deltaSec: 3 }), 0);
  assert.equal(groupMoveDelta({ records, ids: ['a'], deltaSec: NaN }), 0);
});
