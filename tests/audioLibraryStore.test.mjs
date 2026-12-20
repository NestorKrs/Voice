import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowseStore } from '../src/mixBrowseStore.js';

// A minimal IndexedDB double: one object store keyed by 'id', get/put/delete,
// transactions that complete after the request. It is shaped like the old
// records: { id:'root', handle, name, expanded, scrollTop } and
// { id:'recents', items:[{ handle, name }] }.

function fakeIdb(seed) {
  const stores = new Map();
  for (const [name, records] of Object.entries(seed || {})) stores.set(name, new Map(records));
  const req = (result) => {
    const request = { result, onerror: null, onsuccess: null };
    queueMicrotask(() => { if (request.onsuccess) request.onsuccess(); });
    return request;
  };
  const db = {
    objectStoreNames: { contains: (name) => stores.has(name) },
    createObjectStore: (name) => { stores.set(name, new Map()); },
    transaction: (name) => {
      const map = stores.get(name);
      const os = {
        get: (key) => req(map.get(key)),
        put: (record) => { map.set(record.id, record); return req(record); },
        delete: (key) => { map.delete(key); return req(undefined); },
      };
      const tx = { objectStore: () => os, oncomplete: null, onerror: null, onabort: null, error: null };
      queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
      return tx;
    },
  };
  const idb = { open: () => { const request = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null }; queueMicrotask(() => { if (request.onupgradeneeded) request.onupgradeneeded(); if (request.onsuccess) request.onsuccess(); }); return request; } };
  return { idb, stores };
}

const handle = { name: 'Music' };

test('reads a root record written in the old shape and writes it back in the same shape', async () => {
  const { idb, stores } = fakeIdb({ roots: new Map([['root', { id: 'root', handle, name: 'Music', expanded: ['a'], scrollTop: 42 }]]) });
  const store = createBrowseStore({ idb });
  const record = await store.get();
  assert.deepEqual(record, { handle, name: 'Music', expanded: ['a'], scrollTop: 42 });
  await store.put(handle, 'Music');
  const raw = stores.get('roots').get('root');
  assert.equal(raw.id, 'root');
  assert.equal(raw.name, 'Music');
  assert.deepEqual(raw.expanded, []);
  assert.equal(raw.scrollTop, 0);
});

test('reads and rewrites the recents record in the old shape, capped at five', async () => {
  const old = { id: 'recents', items: [{ handle: { name: 'A' }, name: 'A' }, { handle: { name: 'B' }, name: 'B' }] };
  const { idb, stores } = fakeIdb({ roots: new Map([['recents', old]]) });
  const store = createBrowseStore({ idb });
  assert.deepEqual((await store.listRecents()).map((item) => item.name), ['A', 'B']);
  await store.addRecent(handle, 'Music');
  const raw = stores.get('roots').get('recents');
  assert.equal(raw.id, 'recents');
  assert.equal(raw.items.length, 3);
  assert.equal(raw.items[0].name, 'Music');
  assert.equal(raw.items[0].handle, handle);
  for (let i = 0; i < 6; i += 1) await store.addRecent({ name: 'F' + i }, 'F' + i);
  assert.equal((await store.listRecents()).length, 5);
});