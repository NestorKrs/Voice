import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixStore } from '../src/mixStore.js';
import { buildV2Record, prepareSave, backupKeyFor } from '../src/mixSaveV2.js';

// A fake IndexedDB shaped like the real one: one object store, the same
// get/put/delete transactions createMixStore uses. putBackup writes through
// the same store, under its own key, so the tests exercise the real store.
const fakeRequest = (result) => ({ result, onsuccess: null, onerror: null });

const fakeFactory = (initial = {}, failBackup = false) => {
  const data = { ...initial };
  const store = {
    get: (id) => { const request = fakeRequest(data[id]); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
    put: (value, id) => {
      if (failBackup && String(id).includes('__backup_v1')) {
        const request = fakeRequest(undefined);
        setTimeout(() => { request.error = { message: 'quota exceeded' }; request.onerror && request.onerror(); }, 0);
        return request;
      }
      data[id] = value;
      const request = fakeRequest(id);
      setTimeout(() => request.onsuccess && request.onsuccess(), 0);
      return request;
    },
    delete: (id) => { delete data[id]; const request = fakeRequest(undefined); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
  };
  const db = {
    objectStoreNames: { contains: (name) => name === 'mixes' },
    createObjectStore: () => ({}),
    transaction: () => {
      const tx = {
        oncomplete: null, onerror: null, onabort: null, error: null,
        objectStore: () => store,
        complete: () => { if (tx.oncomplete) tx.oncomplete(); },
        abort: () => { if (tx.onabort) tx.onabort(); },
      };
      setTimeout(() => tx.complete(), 10);
      return tx;
    },
    close: () => {},
  };
  return {
    data,
    idb: { open: () => {
      const request = { onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null, result: db, error: null };
      setTimeout(() => { if (request.onupgradeneeded) request.onupgradeneeded(); if (request.onsuccess) request.onsuccess(); }, 0);
      return request;
    } },
  };
};

const v1 = {
  version: 1,
  scope: 'clips',
  musicFile: { name: 'song.mp3', size: 12, arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer },
  sfxClips: [{ id: 'sfx1', name: 'click', offsetSec: 1 }],
  params: { musicStartSec: 0 },
};

const v2 = (tag) => buildV2Record(
  { scope: 'clips', items: [{ id: 'music', sourceId: 'music', track: 1 }, { id: 'sfx1', sourceId: 'sfx1', track: 2 }], tracks: [{ track: 1, volume: 1 }], tag },
  { music: v1.musicFile, sfx1: { name: 'click.wav', size: 20, arrayBuffer: async () => new Uint8Array([5, 6, 7, 8]).buffer } },
);

test('a v1 save then a v2 save keeps the v1 copy under the backup key and v2 in the main key', async () => {
  const { idb, data } = fakeFactory();
  const store = createMixStore(idb);
  await store.put('project-1', v1);
  const result = await prepareSave(store, 'project-1', v2('first'));
  assert.equal(result.ok, true);
  assert.equal(data['project-1'].version, 2);
  assert.equal(data['project-1'].tag, 'first');
  const backup = data[backupKeyFor('project-1')];
  assert.equal(backup.version, 1);
  assert.deepEqual(backup, v1, 'the v1 copy is byte-for-byte the same record');
  assert.deepEqual(Object.keys(data).filter((key) => !key.endsWith('__backup_v1')), ['project-1'], 'the backup is not in the main mix set');
  assert.deepEqual(await store.get('project-1'), data['project-1']);
});

test('a second v2 save does not overwrite the v1 backup', async () => {
  const { idb, data } = fakeFactory();
  const store = createMixStore(idb);
  await store.put('project-1', v1);
  assert.equal((await prepareSave(store, 'project-1', v2('first'))).ok, true);
  assert.equal((await prepareSave(store, 'project-1', v2('second'))).ok, true);
  assert.equal(data['project-1'].tag, 'second');
  assert.equal(data[backupKeyFor('project-1')].tag, undefined);
  assert.deepEqual(data[backupKeyFor('project-1')], v1, 'the backup is still the first v1');
});

test('saving with no v1 present writes no backup', async () => {
  const { idb, data } = fakeFactory();
  const store = createMixStore(idb);
  const result = await prepareSave(store, 'project-2', v2('new'));
  assert.equal(result.ok, true);
  assert.equal(data['project-2'].version, 2);
  assert.equal(data[backupKeyFor('project-2')], undefined, 'no backup when there was no v1');
});

test('a failing backup writes nothing and keeps the v1 record', async () => {
  const { idb, data } = fakeFactory({ 'project-3': v1 }, true);
  const store = createMixStore(idb);
  const result = await prepareSave(store, 'project-3', v2('blocked'));
  assert.equal(result.ok, false);
  assert.match(result.reason, /Could not back up the previous version 1 mix: quota exceeded/);
  assert.equal(data['project-3'].version, 1, 'the v1 record is untouched');
  assert.equal(data[backupKeyFor('project-3')], undefined, 'nothing was written');
});

test('the backup keeps the file payload readable after a reload', async () => {
  const { idb, data } = fakeFactory();
  const store = createMixStore(idb);
  await store.put('project-4', v1);
  assert.equal((await prepareSave(store, 'project-4', v2('with-file'))).ok, true);
  const backup = data[backupKeyFor('project-4')];
  const bytes = new Uint8Array(await backup.musicFile.arrayBuffer());
  assert.deepEqual([...bytes], [1, 2, 3, 4], 'the file bytes are in the backup');
  assert.equal(backup.musicFile.name, 'song.mp3');
  assert.equal(backup.sfxClips.length, 1);
});

test('without IndexedDB the backup call rejects with the exact message', async () => {
  const store = createMixStore(null);
  await assert.rejects(() => store.putBackup('p', v1), /IndexedDB is not available/);
});