import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectStore } from '../src/projectStore.js';
import { makeRecord, MAX_PROJECTS } from '../src/projectHistory.js';

function makeFakeIdb({ openError = null, blockOpen = false, abortOn = null, holdCompletion = false, seed = [] } = {}) {
  const databases = new Map();
  const controller = { opens: [], transactions: [], keyPaths: new Map(), deleted: [] };

  function makeObjectStore(keyPath) {
    const data = new Map(seed.map((record) => [record.id, record]));
    return {
      keyPath,
      put(record) {
        const request = {};
        if (record === abortOn) controller.abortNext = true;
        queueMicrotask(() => {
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
      getAll() {
        const request = {};
        queueMicrotask(() => {
          request.result = [...data.values()];
          request.onsuccess?.();
        });
        return request;
      },
      delete(id) {
        const request = {};
        queueMicrotask(() => {
          data.delete(id);
          controller.deleted.push(id);
          request.onsuccess?.();
        });
        return request;
      },
      clear() {
        const request = {};
        queueMicrotask(() => {
          data.clear();
          request.onsuccess?.();
        });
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
        if (openError) {
          request.error = openError;
          request.onerror?.();
          return;
        }
        if (blockOpen) {
          request.onblocked?.();
          return;
        }
        let db = databases.get(name);
        if (!db) {
          const stores = new Map();
          db = {
            objectStoreNames: { contains: (storeName) => stores.has(storeName) },
            createObjectStore(storeName, options) {
              controller.keyPaths.set(storeName, options.keyPath);
              const os = makeObjectStore(options.keyPath);
              stores.set(storeName, os);
              return os;
            },
            transaction(_storeNames, mode) {
              const snapshots = new Map([...stores].map(([n, os]) => [n, new Map(os._data)]));
              const tx = {
                mode,
                oncomplete: null,
                onerror: null,
                onabort: null,
                error: null,
                objectStore: (storeName) => stores.get(storeName),
                complete() {
                  if (tx.ended) return;
                  tx.ended = true;
                  tx.oncomplete?.();
                },
                abort() {
                  if (tx.ended) return;
                  tx.ended = true;
                  for (const [n, os] of stores) {
                    os._data.clear();
                    for (const [key, value] of snapshots.get(n)) os._data.set(key, value);
                  }
                  tx.onabort?.();
                },
              };
              controller.transactions.push(tx);
              if (!holdCompletion) {
                setTimeout(() => {
                  if (controller.abortNext) {
                    controller.abortNext = false;
                    tx.abort();
                  } else {
                    tx.complete();
                  }
                }, 0);
              }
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

test('list sorts every record by lastUsedAt descending', async () => {
  const store = createProjectStore(makeFakeIdb());
  const oldest = makeRecord({ text: 'oldest text', now: 10 });
  const newest = makeRecord({ text: 'newest text', now: 30 });
  const middle = makeRecord({ text: 'middle text', now: 20 });
  for (const record of [oldest, newest, middle]) await store.put(record);
  assert.deepEqual((await store.list()).map((record) => record.id), [newest.id, middle.id, oldest.id]);
});

test('list passes stored records through normalizeList', async () => {
  const records = Array.from({ length: 16 }, (_, i) => makeRecord({ text: 'seed ' + i, now: i + 1 }));
  const invalid = { id: 'bad', lastUsedAt: 999 };
  const fake = makeFakeIdb({ seed: [...records.slice(0, 10), invalid, ...records.slice(10)] });
  const list = await createProjectStore(fake).list();
  assert.equal(list.length, MAX_PROJECTS);
  assert.equal(list.some((record) => record.id === 'bad'), false);
  assert.equal(list[0].id, records[15].id);
  assert.equal(list.some((record) => record.id === records[0].id), false);
});

test('put then get round trip uses only the voice-projects database', async () => {
  const fake = makeFakeIdb();
  const store = createProjectStore(fake);
  const record = makeRecord({ text: 'round trip text', now: 42 });
  await store.put(record);
  assert.deepEqual(await store.get(record.id), record);
  assert.equal(await store.get('missing'), null);
  assert.deepEqual(fake.controller.opens, [
    { name: 'voice-projects', version: 1 },
    { name: 'voice-projects', version: 1 },
    { name: 'voice-projects', version: 1 },
  ]);
  assert.equal(fake.controller.keyPaths.get('projects'), 'id');
});

test('put that aborts rejects and leaves nothing stored', async () => {
  const abortRecord = makeRecord({ text: 'abort record text', now: 7 });
  const store = createProjectStore(makeFakeIdb({ abortOn: abortRecord }));
  await assert.rejects(() => store.put(abortRecord));
  assert.deepEqual(await store.list(), []);
});

test('write stays pending until the transaction completes', async () => {
  const fake = makeFakeIdb({ holdCompletion: true });
  const store = createProjectStore(fake);
  let done = false;
  const pending = store.put(makeRecord({ text: 'held text', now: 9 })).then(() => { done = true; });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(done, false);
  assert.equal(fake.controller.transactions.length, 1);
  fake.controller.transactions[0].complete();
  await pending;
  assert.equal(done, true);
});

test('open failure message passes through unchanged', async () => {
  const openError = new Error('boom-open');
  const store = createProjectStore(makeFakeIdb({ openError }));
  await assert.rejects(
    () => store.put(makeRecord({ text: 'open fail text', now: 1 })),
    (error) => error.message === 'IndexedDB unavailable: boom-open',
  );
});

test('blocked open rejects with the exact reason', async () => {
  const store = createProjectStore(makeFakeIdb({ blockOpen: true }));
  await assert.rejects(() => store.list(), (error) => error.message === 'IndexedDB blocked');
});

test('put deletes the oldest records over the cap in the same transaction', async () => {
  const seed = Array.from({ length: MAX_PROJECTS }, (_, i) => makeRecord({ text: 'cap ' + i, now: i + 1 }));
  const fake = makeFakeIdb({ seed });
  const store = createProjectStore(fake);
  const newest = makeRecord({ text: 'cap newest text', now: 100 });
  await store.put(newest);
  const list = await store.list();
  assert.equal(list.length, MAX_PROJECTS);
  assert.equal(list[0].id, newest.id);
  assert.equal(list.some((record) => record.id === seed[0].id), false);
  assert.deepEqual(fake.controller.deleted, [seed[0].id]);
});

test('remove and clear delete records', async () => {
  const store = createProjectStore(makeFakeIdb());
  const a = makeRecord({ text: 'remove a text', now: 1 });
  const b = makeRecord({ text: 'remove b text', now: 2 });
  await store.put(a);
  await store.put(b);
  await store.remove(a.id);
  assert.deepEqual((await store.list()).map((record) => record.id), [b.id]);
  await store.clear();
  assert.deepEqual(await store.list(), []);
});
