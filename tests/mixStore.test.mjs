import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixStore, MIX_DB, MIX_STORE } from '../src/mixStore.js';

const fakeRequest = (result) => ({ result, onsuccess: null, onerror: null });

const fakeDB = (initial = {}) => {
  const data = { ...initial };
  const store = {
    get: (id) => { const request = fakeRequest(data[id]); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
    put: (value, id) => { data[id] = value; const request = fakeRequest(id); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
    delete: (id) => { delete data[id]; const request = fakeRequest(undefined); setTimeout(() => request.onsuccess && request.onsuccess(), 0); return request; },
  };
  const db = {
    objectStoreNames: { contains: (name) => name === MIX_STORE },
    createObjectStore: () => ({}),
    transaction: () => {
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: () => store,
        complete: () => { if (tx.oncomplete) tx.oncomplete(); },
        abort: () => { if (tx.onabort) tx.onabort(); },
      };
      setTimeout(() => tx.complete(), 10);
      return tx;
    },
    close: () => {},
  };
  return { db, data };
};

const factory = (initial) => {
  const { db, data } = fakeDB(initial);
  return { idb: { open: () => {
    const request = { onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null, result: db, error: null };
    setTimeout(() => { if (request.onupgradeneeded) request.onupgradeneeded(); if (request.onsuccess) request.onsuccess(); }, 0);
    return request;
  } }, data };
};

test('the store uses the voice-mix database and the mixes store', () => {
  assert.equal(MIX_DB, 'voice-mix');
  assert.equal(MIX_STORE, 'mixes');
});

test('a round trip get/put/remove works with a fake IndexedDB', async () => {
  const { idb, data } = factory();
  const store = createMixStore(idb);
  const record = { version: 1, scope: 'voice-1', count: 2 };
  await store.put('project-1', record);
  assert.deepEqual(data['project-1'], record);
  assert.deepEqual(await store.get('project-1'), record);
  assert.equal(await store.get('missing'), undefined);
  await store.remove('project-1');
  assert.equal(await store.get('project-1'), undefined);
});

test('put resolves only when the transaction completes', async () => {
  const { idb } = factory();
  const store = createMixStore(idb);
  let settled = false;
  const promise = store.put('p', { a: 1 }).then(() => { settled = true; });
  await Promise.resolve();
  assert.equal(settled, false, 'must not resolve before the transaction completes');
  await promise;
  assert.equal(settled, true);
});

test('an aborted write rejects with the abort reason', async () => {
  const { idb } = factory();
  const store = createMixStore(idb);
  const realOpen = idb.open;
  idb.open = () => {
    const request = realOpen();
    const original = request.result.transaction;
    request.result.transaction = () => {
      const tx = original();
      setTimeout(() => tx.abort(), 0);
      return tx;
    };
    return request;
  };
  await assert.rejects(() => store.put('p', { a: 1 }), /the write was aborted/);
});

test('a failing request rejects with the write reason', async () => {
  const { idb } = factory();
  const store = createMixStore(idb);
  const realOpen = idb.open;
  idb.open = () => {
    const request = realOpen();
    request.result.transaction = () => {
      const tx = {
        oncomplete: null, onerror: null, onabort: null, error: null,
        objectStore: () => ({ put: () => { const r = fakeRequest(undefined); r.error = { message: 'quota' }; setTimeout(() => r.onerror && r.onerror(), 0); return r; } }),
        complete: () => {},
      };
      return tx;
    };
    return request;
  };
  await assert.rejects(() => store.put('p', { a: 1 }), /Could not save the mix/);
});

test('without IndexedDB the store rejects with an exact message', async () => {
  const store = createMixStore(null);
  await assert.rejects(() => store.get('p'), /IndexedDB is not available/);
  await assert.rejects(() => store.put('p', {}), /IndexedDB is not available/);
  await assert.rejects(() => store.remove('p'), /IndexedDB is not available/);
});