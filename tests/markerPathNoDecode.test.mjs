import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STORE_KEY } from '../src/clipMarkerStore.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const helperStart = app.indexOf('function markersFromStoredRecord');
const helperEnd = app.indexOf('\n  const [mixerCutMarkers', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'markersFromStoredRecord helper not found in App.jsx');
const helperSource = app.slice(helperStart, helperEnd);
const markersFromStoredRecord = new Function('STORE_KEY', helperSource + '\nreturn markersFromStoredRecord;')(STORE_KEY);

test('marker path reads the stored record and never decodes', () => {
  const record = {
    v: 1,
    items: [{
      k: 'akey',
      total: 96000,
      rate: 48000,
      markers: [12000, 24000],
      names: ['a', 'b', ''],
      fades: [],
    }],
  };
  const storage = {
    getItem: (key) => (key === STORE_KEY ? JSON.stringify(record) : null),
    setItem: () => {},
    removeItem: () => {},
  };
  const result = markersFromStoredRecord(storage, 'akey');
  assert.deepEqual(result, { samples: [12000, 24000], rate: 48000 });
  assert.equal(markersFromStoredRecord.length, 2, 'helper takes storage and key only (no decode seam)');
});

test('marker path returns empty when the stored record is missing', () => {
  const storage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  assert.equal(markersFromStoredRecord(storage, 'akey'), null);
});

test('marker effect uses the stored record and never calls the audio decoder', () => {
  const effectStart = app.indexOf('const load = async () => {', app.indexOf('mixerCutMarkers'));
  const effectEnd = app.indexOf('load().then', effectStart);
  assert.ok(effectStart > 0 && effectEnd > effectStart, 'marker effect not found in App.jsx');
  const effectSource = app.slice(effectStart, effectEnd);
  assert.ok(effectSource.includes('markersFromStoredRecord'), 'marker effect does not read the stored record');
  assert.ok(!effectSource.includes('loadEditorAudio'), 'marker effect still calls loadEditorAudio');
  assert.ok(!effectSource.includes('decodeChunk'), 'marker effect still calls decodeChunk');
});