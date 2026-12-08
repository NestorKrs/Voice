import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_EXTENSIONS } from '../src/mixLoad.js';
import { MAX_SFX_CLIP_SECONDS, MAX_SFX_CLIPS } from '../src/mixSfx.js';
import {
  MAX_SFX_BYTES,
  MAX_SFX_TOTAL_SECONDS,
  checkEffectAdd,
  loadSfxFile,
  newSfxRecord,
  placeOffset,
  pruneRetained,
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
