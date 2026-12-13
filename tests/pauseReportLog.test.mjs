import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduler } from '../src/scheduler.js';

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function makeCache() {
  const m = new Map();
  return {
    async get(k) { return m.get(k) || null; },
    async put(k, v) { m.set(k, v); },
    async has(k) { return m.has(k); },
  };
}

test('a throwing pause report is logged with chunk number and error message, and the chunk stays ready', async () => {
  const chunks = ['a <break time="1s"/>', 'b <break time="1s"/>'];
  const cache = makeCache();
  const makeKey = async ({ text }) => 'k:' + text;
  const logs = [];
  const pauses = {
    prepare: (t) => ({ requestText: t[0] }),
    derive: async () => ({ bytes: new Uint8Array([1]), report: [] }),
    onReport: () => { throw new Error('report boom'); },
  };
  const speak = async () => ({ ok: true, bytes: new Uint8Array([1]), attempts: 1 });
  const counter = { add() {}, resetAt() { return 0; } };
  const s = createScheduler({
    chunks, voice: 'v', lookahead: 2, cache, speak, counter, makeKey, pauses,
    onLog: (msg) => logs.push(msg),
  });
  await s.start();
  await wait(50);

  assert.equal(s.getState().chunks[0].status, 'ready');
  assert.equal(s.getState().chunks[1].status, 'ready');
  assert.equal(s.getState().chunks[0].error, null);
  assert.equal(s.getState().chunks[1].error, null);
  assert.equal(logs.length, 2, 'both chunks must log their failed pause report');
  for (const line of logs) {
    assert.match(line, /chunk [12]: report boom/, 'log must carry the chunk number and the error message: ' + line);
  }
});