import test from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, fromSavedMix, toSavedMix } from '../src/mixSaveModel.js';

const values = {
  scope: 'voice-1',
  browserOpen: true,
  loopPlay: true,
  voiceInfo: { total: 44100, rate: 44100 },
  voice: { samples: new Float32Array(4), rate: 44100 },
  musicFile: new Blob(['x']),
  sfxBuffers: new Map(),
  history: { present: { markers: [1, 2] }, past: [], future: [] },
};

test('toSavedMix keeps only JSON-safe session fields and stamps the version', () => {
  const record = toSavedMix(values);
  assert.equal(record.version, SAVE_VERSION);
  assert.equal(record.scope, 'voice-1');
  assert.equal(record.browserOpen, true);
  assert.equal(record.loopPlay, true);
  assert.deepEqual(record.voiceInfo, { total: 44100, rate: 44100 });
  assert.deepEqual(record.history, { present: { markers: [1, 2] }, past: [], future: [] });
  assert.equal('voice' in record, false);
  assert.equal('musicFile' in record, false);
  assert.equal('sfxBuffers' in record, false);
});

test('toSavedMix round trips through fromSavedMix and never mutates the input', () => {
  const input = { scope: 'a', browserOpen: true, params: { n: 1, on: true } };
  const snapshot = JSON.parse(JSON.stringify(input));
  const record = toSavedMix(input);
  assert.deepEqual(fromSavedMix(record), input);
  assert.deepEqual(input, snapshot);
});

test('fromSavedMix returns null for a wrong version or a non-object', () => {
  assert.equal(fromSavedMix(null), null);
  assert.equal(fromSavedMix('nope'), null);
  assert.equal(fromSavedMix([]), null);
  assert.equal(fromSavedMix({ version: 0, scope: 'a' }), null);
  assert.equal(fromSavedMix({ version: SAVE_VERSION + 1, scope: 'a' }), null);
});

test('toSavedMix drops non-finite numbers, functions, Blobs and buffers', () => {
  const record = toSavedMix({
    scope: 'keep',
    sfxMasterGain: NaN,
    params: { a: () => 1 },
    musicFile: new Blob(['x']),
    sfxBuffers: new Map(),
    voice: { samples: new Float32Array(2) },
    musicInfo: undefined,
  });
  assert.equal(record.scope, 'keep');
  assert.equal('sfxMasterGain' in record, false);
  assert.equal('params' in record, false);
  assert.equal('musicFile' in record, false);
  assert.equal('sfxBuffers' in record, false);
  assert.equal('voice' in record, false);
  assert.equal('musicInfo' in record, false);
});

test('fromSavedMix copies objects and arrays instead of sharing them', () => {
  const record = toSavedMix({
    scope: 'a',
    params: { n: 1 },
    history: { present: { markers: [1] }, past: [], future: [] },
  });
  const restored = fromSavedMix(record);
  assert.notEqual(restored.params, record.params);
  assert.notEqual(restored.history, record.history);
  assert.notEqual(restored.history.present, record.history.present);
  restored.params.n = 99;
  assert.equal(record.params.n, 1);
});

test('both helpers return a version-only record for a non-object input and never throw', () => {
  assert.deepEqual(toSavedMix(null), { version: SAVE_VERSION });
  assert.deepEqual(toSavedMix('x'), { version: SAVE_VERSION });
  assert.equal(fromSavedMix({ version: SAVE_VERSION, voice: new Float32Array(2) }) !== null, true);
  assert.deepEqual(fromSavedMix({ version: SAVE_VERSION, voice: new Float32Array(2) }), {});
});