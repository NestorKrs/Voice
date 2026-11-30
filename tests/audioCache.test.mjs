import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCacheKey, createMemoryStore, createAudioCache, createIdbStore } from '../src/audioCache.js';

test('same input same key', async () => {
  const a = await makeCacheKey({ model: 'm', voice: 'v', text: 't' });
  const b = await makeCacheKey({ model: 'm', voice: 'v', text: 't' });
  assert.equal(a, b);
});

test('changing model/voice/text changes key', async () => {
  const base = await makeCacheKey({ model: 'm', voice: 'v', text: 't' });
  assert.notEqual(base, await makeCacheKey({ model: 'm2', voice: 'v', text: 't' }));
  assert.notEqual(base, await makeCacheKey({ model: 'm', voice: 'v2', text: 't' }));
  assert.notEqual(base, await makeCacheKey({ model: 'm', voice: 'v', text: 't2' }));
});

test('empty and undefined voice same key', async () => {
  const a = await makeCacheKey({ model: 'm', voice: '', text: 't' });
  const b = await makeCacheKey({ model: 'm', voice: undefined, text: 't' });
  assert.equal(a, b);
});

test('put then get equal bytes', async () => {
  const store = createMemoryStore();
  const cache = createAudioCache(store);
  const bytes = new Uint8Array([1, 2, 3]).buffer;
  const key = await makeCacheKey({ model: 'm', voice: '', text: 't' });
  await cache.put(key, bytes);
  const got = await cache.get(key);
  assert.ok(got instanceof ArrayBuffer);
  assert.equal(got.byteLength, 3);
});

test('miss returns null', async () => {
  const cache = createAudioCache(createMemoryStore());
  const r = await cache.get('nope');
  assert.equal(r, null);
});

test('has', async () => {
  const cache = createAudioCache(createMemoryStore());
  const key = await makeCacheKey({ model: 'm', voice: '', text: 't' });
  assert.equal(await cache.has(key), false);
  await cache.put(key, new Uint8Array([1]).buffer);
  assert.equal(await cache.has(key), true);
});

test('put empty rejects', async () => {
  const cache = createAudioCache(createMemoryStore());
  await assert.rejects(() => cache.put('k', new ArrayBuffer(0)));
});

test('clear empties', async () => {
  const cache = createAudioCache(createMemoryStore());
  await cache.put('k', new Uint8Array([1]).buffer);
  await cache.clear();
  assert.equal(await cache.get('k'), null);
});

test('get rejection propagates', async () => {
  const store = { get: async () => { throw new Error('IndexedDB unavailable: test'); }, put: async () => {}, has: async () => false, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  await assert.rejects(() => cache.get('k'), /IndexedDB unavailable: test/);
  assert.equal(await cache.has('k'), false);
});

test('fake store returns Uint8Array', async () => {
  const arr = new Uint8Array([1, 2, 3]);
  const store = { get: async () => arr, put: async () => {}, has: async () => false, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  const got = await cache.get('k');
  assert.ok(got instanceof Uint8Array);
  assert.equal(got.byteLength, 3);
  assert.equal(await cache.has('k'), false);
});

test('fake store returns ArrayBuffer', async () => {
  const buf = new ArrayBuffer(2);
  const store = { get: async () => buf, put: async () => {}, has: async () => false, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  const got = await cache.get('k');
  assert.ok(got instanceof ArrayBuffer);
  assert.equal(await cache.has('k'), false);
});

test('missing key null/false', async () => {
  const store = { get: async () => null, put: async () => {}, has: async () => false, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  assert.equal(await cache.get('k'), null);
  assert.equal(await cache.has('k'), false);
});

test('empty buffer counts as miss', async () => {
  const store = { get: async () => new Uint8Array([]), put: async () => {}, has: async () => false, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  assert.equal(await cache.get('k'), null);
  assert.equal(await cache.has('k'), false);
});

test('totalBytes adds sizes', async () => {
  const cache = createAudioCache(createMemoryStore());
  await cache.put('a', new Uint8Array([1, 2]).buffer);
  await cache.put('b', new Uint8Array([1, 2, 3]).buffer);
  assert.equal(await cache.totalBytes(), 5);
});

test('idb open that never fires rejects after openTimeoutMs', async () => {
  const realIdb = globalThis.indexedDB;
  globalThis.indexedDB = { open: () => ({}) };
  try {
    const store = createIdbStore('voice-test', 10);
    await assert.rejects(() => store.get('k'), /IndexedDB did not open within 5 s/);
  } finally {
    globalThis.indexedDB = realIdb;
  }
});

test('idb open that fires onblocked rejects with the blocked message', async () => {
  const realIdb = globalThis.indexedDB;
  const req = {};
  globalThis.indexedDB = { open: () => req };
  try {
    const store = createIdbStore('voice-test', 1000);
    const pending = store.get('k');
    req.onblocked();
    await assert.rejects(() => pending, /IndexedDB blocked: close other Voice tabs/);
  } finally {
    globalThis.indexedDB = realIdb;
  }
});

function makeHasFakeIdb({ errorFor = () => null, abortFor = () => null, holdCompletion = false } = {}) {
  const controller = { getCalls: 0, countKeys: [], transactions: [] };
  const factory = {
    open(_name, _version) {
      const request = {};
      queueMicrotask(() => {
        const openError = errorFor(factory);
        if (openError) { request.error = openError; request.onerror?.(); return; }
        const db = {
          objectStoreNames: { contains: () => true },
          transaction(_storeNames, _mode) {
            const tx = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore() {
                return {
                  count(key) {
                    controller.countKeys.push(key);
                    const r = {};
                    queueMicrotask(() => { r.result = key === 'present' ? 1 : 0; r.onsuccess?.(); });
                    return r;
                  },
                  get(key) {
                    controller.getCalls += 1;
                    const r = {};
                    queueMicrotask(() => { r.result = null; r.onsuccess?.(); });
                    return r;
                  },
                };
              },
            };
            controller.transactions.push(tx);
            if (!holdCompletion) {
              setTimeout(() => {
                const abortError = abortFor(factory);
                if (abortError) { tx.error = abortError; tx.onabort?.(); }
                else tx.oncomplete?.();
              }, 0);
            }
            return tx;
          },
        };
        request.result = db;
        request.onsuccess?.();
      });
      return request;
    },
  };
  return { factory, controller };
}

async function withHasIdb(factory, fn) {
  const realIdb = globalThis.indexedDB;
  globalThis.indexedDB = factory;
  try { return await fn(); } finally { globalThis.indexedDB = realIdb; }
}

test('idb has uses count, returns true and false, and never calls get', async () => {
  const idb = makeHasFakeIdb();
  const store = createIdbStore('voice-test', 1000);
  await withHasIdb(idb.factory, async () => {
    assert.equal(await store.has('present'), true);
    assert.equal(await store.has('missing'), false);
    assert.equal(idb.controller.getCalls, 0);
    assert.deepEqual(idb.controller.countKeys, ['present', 'missing']);
  });
});

test('idb has stays pending until the transaction completes', async () => {
  const idb = makeHasFakeIdb({ holdCompletion: true });
  const store = createIdbStore('voice-test', 1000);
  await withHasIdb(idb.factory, async () => {
    let done = false;
    const pending = store.has('present').then((value) => { done = value; });
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(done, false);
    assert.equal(idb.controller.transactions.length, 1);
    idb.controller.transactions[0].oncomplete();
    await pending;
    assert.equal(done, true);
  });
});

test('idb has passes through the open failure message', async () => {
  const openError = new Error('boom-open');
  let failingFactory = null;
  const idb = makeHasFakeIdb({ errorFor: (factory) => (factory === failingFactory ? openError : null) });
  failingFactory = idb.factory;
  const other = makeHasFakeIdb();
  const store = createIdbStore('voice-test', 1000);
  await withHasIdb(other.factory, async () => {
    assert.equal(await store.has('present'), true);
  });
  await withHasIdb(idb.factory, async () => {
    await assert.rejects(() => store.has('present'), (e) => e.message === 'IndexedDB unavailable');
  });
});

test('idb has passes through the abort message', async () => {
  const abortError = new Error('boom-abort');
  let abortingFactory = null;
  const idb = makeHasFakeIdb({ abortFor: (factory) => (factory === abortingFactory ? abortError : null) });
  abortingFactory = idb.factory;
  const store = createIdbStore('voice-test', 1000);
  await withHasIdb(idb.factory, async () => {
    await assert.rejects(() => store.has('present'), (e) => e.message === 'boom-abort');
  });
});

test('facade has falls back to get when the store has no has method', async () => {
  const store = { get: async () => new Uint8Array([1]).buffer, put: async () => {}, clear: async () => {}, totalBytes: async () => 0 };
  const cache = createAudioCache(store);
  assert.equal(await cache.has('k'), true);
  const empty = { get: async () => null, put: async () => {}, clear: async () => {}, totalBytes: async () => 0 };
  assert.equal(await createAudioCache(empty).has('k'), false);
});

test('memory store has detects keys without loading bytes', async () => {
  const store = createMemoryStore();
  assert.equal(await store.has('k'), false);
  await store.put('k', new ArrayBuffer(1));
  assert.equal(await store.has('k'), true);
});