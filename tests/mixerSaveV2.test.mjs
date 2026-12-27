import test from 'node:test';
import assert from 'node:assert/strict';
import { buildV2Record, prepareSave, restoreV2, backupKeyFor } from '../src/mixSaveV2.js';

// Fake store: a Map of main records plus backups; the normal list is the main
// keys only, so a backup never shows in it.
function makeStore() {
  const main = new Map();
  const backups = new Map();
  return {
    main,
    backups,
    async get(id) { return main.has(id) ? main.get(id) : undefined; },
    async put(id, record) { main.set(id, record); },
    async putBackup(id, record) { backups.set(id, record); },
    async remove(id) { main.delete(id); },
    list() { return [...main.keys()]; },
  };
}

const v1 = {
  version: 1,
  scope: 'clips',
  musicFile: { name: 'song.mp3', size: 10, arrayBuffer: async () => new ArrayBuffer(10) },
  sfxClips: [{ id: 'sfx1', name: 'click', offsetSec: 1 }],
  params: { musicStartSec: 0 },
};

const v2 = buildV2Record(
  { scope: 'clips', items: [{ id: 'music', sourceId: 'music', track: 1 }, { id: 'sfx1', sourceId: 'sfx1', track: 2 }], tracks: [{ track: 1, volume: 1 }] },
  { music: v1.musicFile, sfx1: { name: 'click.wav', size: 20, arrayBuffer: async () => new ArrayBuffer(20) } },
);

test('buildV2Record stores the values and the files keyed by sourceId', () => {
  assert.equal(v2.version, 2);
  assert.deepEqual(v2.items.map((item) => item.id), ['music', 'sfx1']);
  assert.equal(v2.files.music.name, 'song.mp3');
  assert.equal(v2.files.sfx1.name, 'click.wav');
});

test('preparing a save over a v1 record backs it up first and then writes v2', async () => {
  const store = makeStore();
  await store.put('p1', v1);
  const result = await prepareSave(store, 'p1', v2);
  assert.equal(result.ok, true);
  assert.equal(store.main.get('p1').version, 2);
  assert.equal(store.backups.get(backupKeyFor('p1')).version, 1);
  assert.deepEqual(store.backups.get(backupKeyFor('p1')), v1);
  assert.ok(!store.list().includes(backupKeyFor('p1')), 'the backup does not show in the normal list');
  assert.deepEqual(store.list(), ['p1']);
});

test('a failed backup writes nothing and returns the exact reason', async () => {
  const store = makeStore();
  await store.put('p1', v1);
  store.putBackup = async () => { throw new Error('quota exceeded'); };
  const result = await prepareSave(store, 'p1', v2);
  assert.equal(result.ok, false);
  assert.match(result.reason, /quota exceeded/);
  assert.equal(store.main.get('p1').version, 1, 'the v1 record is untouched');
  assert.equal(store.backups.size, 0);
});

test('restoreV2 reads the v2 values and files and reports the warnings', async () => {
  const store = makeStore();
  await store.put('p1', v2);
  const result = await restoreV2(store, 'p1');
  assert.equal(result.ok, true);
  assert.equal(result.values.items.length, 2);
  assert.equal(result.files.sfx1.name, 'click.wav');
  assert.deepEqual(result.warnings, []);
});

test('restoreV2 migrates a v1 record with the choose-again warnings and no effect files', async () => {
  const store = makeStore();
  await store.put('p1', v1);
  const result = await restoreV2(store, 'p1');
  assert.equal(result.ok, true);
  assert.equal(result.values.items[0].id, 'music');
  assert.ok(result.warnings.some((w) => /sound effects were not saved/i.test(w)), 'the effects warning is present');
  assert.equal(result.files.sfx1, undefined, 'a v1 record has no effect files');
});

test('restoreV2 reports a missing record and a non-record without throwing', async () => {
  const store = makeStore();
  const missing = await restoreV2(store, 'nope');
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /No saved mix found/);
  await store.put('bad', { version: 99 });
  const junk = await restoreV2(store, 'bad');
  assert.equal(junk.ok, false);
  assert.match(junk.reason, /not a version 1 or 2 record/);
});

test('prepareSave with no existing record just writes v2', async () => {
  const store = makeStore();
  const result = await prepareSave(store, 'p2', v2);
  assert.equal(result.ok, true);
  assert.equal(store.main.get('p2').version, 2);
  assert.equal(store.backups.size, 0);
});