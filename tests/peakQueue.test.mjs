import test from 'node:test';
import assert from 'node:assert/strict';
import { createPeakQueue } from '../src/peakQueue.js';

const tick = () => new Promise((resolve) => setImmediate(resolve));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test('peakQueue runs at most concurrency decodes and starts them in FIFO order', async () => {
  const gates = new Map();
  const decodes = [];
  let active = 0;
  let maxActive = 0;
  const queue = createPeakQueue({
    concurrency: 2,
    decode: async (entry) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      decodes.push(entry.id);
      const gate = gates.get(entry.id) || deferred();
      gates.set(entry.id, gate);
      try {
        return await gate.promise;
      } finally {
        active -= 1;
      }
    },
  });
  const cbs = {};
  for (const id of ['a', 'b', 'c', 'd']) {
    cbs[id] = [];
    queue.request({ id }, (result) => cbs[id].push(result));
  }
  await tick();
  assert.deepEqual(decodes, ['a', 'b']);
  assert.equal(maxActive, 2);
  gates.get('a').resolve({ peaks: [], durationSec: 1 });
  await tick();
  assert.deepEqual(decodes, ['a', 'b', 'c']);
  gates.get('b').resolve({ peaks: [], durationSec: 2 });
  await tick();
  assert.deepEqual(decodes, ['a', 'b', 'c', 'd']);
  gates.get('c').resolve({ peaks: [], durationSec: 3 });
  gates.get('d').resolve({ peaks: [], durationSec: 4 });
  await tick();
  assert.deepEqual(cbs.a, [{ peaks: [], durationSec: 1 }]);
  assert.deepEqual(cbs.d, [{ peaks: [], durationSec: 4 }]);
});

test('a second request for the same id shares one decode', async () => {
  let calls = 0;
  const gate = deferred();
  const queue = createPeakQueue({
    decode: async (entry) => {
      calls += 1;
      return gate.promise;
    },
  });
  const first = [];
  const second = [];
  queue.request({ id: 'a' }, (result) => first.push(result));
  queue.request({ id: 'a' }, (result) => second.push(result));
  await tick();
  assert.equal(calls, 1);
  gate.resolve({ peaks: [1], durationSec: 3 });
  await tick();
  assert.deepEqual(first, [{ peaks: [1], durationSec: 3 }]);
  assert.deepEqual(second, [{ peaks: [1], durationSec: 3 }]);
});

test('a cached id calls back without decoding again', async () => {
  let calls = 0;
  const queue = createPeakQueue({
    decode: async (entry) => {
      calls += 1;
      return { peaks: [entry.id], durationSec: 1 };
    },
  });
  const out = [];
  queue.request({ id: 'a' }, (result) => out.push(result));
  await tick();
  queue.request({ id: 'a' }, (result) => out.push(result));
  await tick();
  assert.equal(calls, 1);
  assert.equal(out.length, 2);
  assert.deepEqual(out[1], { peaks: ['a'], durationSec: 1 });
});

test('cancel of a waiting id never calls its callback', async () => {
  const gates = new Map();
  const queue = createPeakQueue({
    concurrency: 1,
    decode: (entry) => {
      if (!gates.has(entry.id)) gates.set(entry.id, deferred());
      return gates.get(entry.id).promise;
    },
  });
  const waited = [];
  queue.request({ id: 'a' }, () => {});
  queue.request({ id: 'b' }, (result) => waited.push(result));
  queue.cancel('b');
  await tick();
  gates.get('a').resolve({ peaks: [], durationSec: 1 });
  await tick();
  assert.equal(waited.length, 0);
});

test('cancel of a running id finishes the decode but never calls back', async () => {
  const gate = deferred();
  let calls = 0;
  const queue = createPeakQueue({
    decode: async (entry) => {
      calls += 1;
      return gate.promise;
    },
  });
  const out = [];
  queue.request({ id: 'a' }, (result) => out.push(result));
  queue.cancel('a');
  gate.resolve({ peaks: [], durationSec: 1 });
  await tick();
  assert.equal(calls, 1);
  assert.equal(out.length, 0);
});

test('the LRU cache evicts the least recently used id', async () => {
  const decoded = [];
  const queue = createPeakQueue({
    capacity: 2,
    decode: async (entry) => {
      decoded.push(entry.id);
      return { peaks: [], durationSec: 1 };
    },
  });
  const collect = (id) => new Promise((resolve) => queue.request({ id }, (result) => resolve(result)));

  await collect('a');
  await collect('b');
  await collect('a');
  await collect('c');
  assert.equal(decoded.filter((id) => id === 'b').length, 1);
  assert.equal(decoded.filter((id) => id === 'a').length, 1);

  const aAgain = [];
  queue.request({ id: 'a' }, (result) => aAgain.push(result));
  await tick();
  assert.equal(aAgain.length, 1);
  assert.equal(decoded.filter((id) => id === 'a').length, 1);

  const bAgain = [];
  queue.request({ id: 'b' }, (result) => bAgain.push(result));
  await tick();
  assert.equal(decoded.filter((id) => id === 'b').length, 2);
  assert.equal(bAgain.length, 1);
});

test('a throwing decode gives an error and does not stop the queue', async () => {
  const queue = createPeakQueue({
    decode: async (entry) => {
      if (entry.id === 'bad') throw new Error('decode failed');
      return { peaks: [], durationSec: 2 };
    },
  });
  const bad = [];
  const good = [];
  queue.request({ id: 'bad' }, (result) => bad.push(result));
  queue.request({ id: 'good' }, (result) => good.push(result));
  await tick();
  assert.deepEqual(bad, [{ error: 'decode failed' }]);
  assert.deepEqual(good, [{ peaks: [], durationSec: 2 }]);
});

test('size reports the cache and clear empties it', async () => {
  const queue = createPeakQueue({ decode: async (entry) => ({ peaks: [], durationSec: 1 }) });
  assert.equal(queue.size(), 0);
  queue.request({ id: 'a' }, () => {});
  await tick();
  assert.equal(queue.size(), 1);
  queue.clear();
  assert.equal(queue.size(), 0);
});