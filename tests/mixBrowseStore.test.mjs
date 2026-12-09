import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowseStore } from '../src/mixBrowseStore.js';

// Hand-written fake indexedDB shaped like tests/projectStore.test.mjs.
function makeFakeIdb({ holdCompletion = false, failPut = null } = {}) {
  const databases = new Map();
  const controller = { opens: [], transactions: [], keyPaths: new Map() };
  function makeObjectStore(keyPath) {
    const data = new Map();
    return {
      keyPath,
      put(record) {
        const request = {};
        queueMicrotask(() => {
          if (failPut) { request.error = failPut; request.onerror?.(); return; }
          data.set(record[keyPath], record);
          request.result = record[keyPath];
          request.onsuccess?.();
        });
        return request;
      },
      get(id) {
        const request = {};
        queueMicrotask(() => {
          request.result = data.has(id) ? data.get(id) : undefined;
          request.onsuccess?.();
        });
        return request;
      },
      delete(id) {
        const request = {};
        queueMicrotask(() => { data.delete(id); request.onsuccess?.(); });
        return request;
      },
      _data: data,
    };
  }
  const factory = {
    open(name, version) {
      controller.opens.push({ name, version });
      const request = {};
      queueMicrotask(() => {
        let db = databases.get(name);
        if (!db) {
          const stores = new Map();
          db = {
            objectStoreNames: { contains: (n) => stores.has(n) },
            createObjectStore(storeName, options) {
              controller.keyPaths.set(storeName, options.keyPath);
              const os = makeObjectStore(options.keyPath);
              stores.set(storeName, os);
              return os;
            },
            transaction(_names, mode) {
              const tx = {
                mode, oncomplete: null, onerror: null, onabort: null, error: null,
                objectStore: (n) => stores.get(n),
                complete() { if (tx.ended) return; tx.ended = true; tx.oncomplete?.(); },
              };
              controller.transactions.push(tx);
              if (!holdCompletion) setTimeout(() => tx.complete(), 0);
              return tx;
            },
          };
          databases.set(name, db);
          request.result = db;
          request.onupgradeneeded?.();
        } else {
          request.result = db;
        }
        queueMicrotask(() => request.onsuccess?.());
      });
      return request;
    },
  };
  factory.controller = controller;
  return factory;
}

test('put then get returns the same handle and name', async () => {
  const fake = makeFakeIdb();
  const store = createBrowseStore({ idb: fake });
  const handle = { kind: 'directory', name: 'Music' };
  await store.put(handle, 'Music');
  assert.deepEqual(await store.get(), { handle, name: 'Music', expanded: [], scrollTop: 0 });
  assert.deepEqual(fake.controller.opens[0], { name: 'voice-mixer-browser', version: 1 });
  assert.equal(fake.controller.keyPaths.get('roots'), 'id');
});

test('get on empty returns null', async () => {
  const store = createBrowseStore({ idb: makeFakeIdb() });
  assert.equal(await store.get(), null);
});

test('clear then get returns null', async () => {
  const store = createBrowseStore({ idb: makeFakeIdb() });
  await store.put({ name: 'Music' }, 'Music');
  await store.clear();
  assert.equal(await store.get(), null);
});

test('a failing request rejects with its exact message', async () => {
  const store = createBrowseStore({ idb: makeFakeIdb({ failPut: new Error('boom-put') }) });
  await assert.rejects(() => store.put({ name: 'Music' }, 'Music'), (e) => e.message === 'boom-put');
});

test('put resolves only after the transaction completes', async () => {
  const fake = makeFakeIdb({ holdCompletion: true });
  const store = createBrowseStore({ idb: fake });
  let done = false;
  const pending = store.put({ name: 'Music' }, 'Music').then(() => { done = true; });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(done, false);
  assert.equal(fake.controller.transactions.length, 1);
  fake.controller.transactions[0].complete();
  await pending;
  assert.equal(done, true);
});

test('expanded and scroll state round trip, recents dedupe and cap at five', async () => {
  const store = createBrowseStore({ idb: makeFakeIdb() });
  const handle = { kind: 'directory', name: 'Music' };
  await store.put(handle, 'Music');
  await store.setFolderState(['Music', 'Music/Ambient'], 120);
  const got = await store.get();
  assert.deepEqual(got.expanded, ['Music', 'Music/Ambient']);
  assert.equal(got.scrollTop, 120);
  assert.equal(got.handle, handle);
  for (let i = 0; i < 7; i += 1) await store.addRecent({ name: 'f' + i }, 'f' + i);
  await store.addRecent(handle, 'Music');
  const recents = await store.listRecents();
  assert.equal(recents.length, 5);
  assert.equal(recents[0].name, 'Music');
  assert.equal(recents.filter((r) => r.name === 'Music').length, 1);
});
