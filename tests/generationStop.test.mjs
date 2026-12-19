import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('cancel while a chunk is in flight returns that chunk to queued with no failure', async () => {
  const chunks = ['a', 'b', 'c'];
  const cache = makeCache();
  let calls = 0;
  const speak = async ({ signal }) => {
    calls += 1;
    return new Promise((resolve) => {
      signal.addEventListener('abort', () => {
        resolve({ ok: false, error: { kind: 'aborted', message: 'aborted' }, attempts: 1 });
      });
    });
  };
  const counter = { add() {}, resetAt() { return 0; } };
  const makeKey = async ({ text }) => 'k:' + text;
  const s = createScheduler({ chunks, voice: 'v', lookahead: 0, cache, speak, counter, makeKey });
  s.start();
  await wait(20);
  assert.equal(calls, 1);
  s.cancel();
  await wait(20);
  const st = s.getState();
  assert.equal(st.state, 'cancelled');
  assert.equal(st.chunks[0].status, 'queued');
  assert.equal(st.chunks[0].error, null);
  assert.equal(st.chunks[1].status, 'queued');
  assert.equal(calls, 1, 'no request starts after the cancel');
});

test('the footer Stop button is gone and the chip carries the stop control', () => {
  const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

  assert.ok(!component.includes('export function ChunkBusy'), 'ChunkBusy is no longer exported');
  assert.ok(!app.includes('ChunkBusy'), 'App.jsx has no ChunkBusy');
  assert.ok(app.includes('import { ChunkFailure }'), 'App.jsx imports only ChunkFailure');
  assert.ok(!app.includes('title="Stop generation"'), 'the footer square Stop button is gone');
  assert.ok(app.includes('control={chunkControl}'), 'ChunkStrip gets the control');
  const block = app.slice(app.indexOf('const chunkControl ='), app.indexOf('const panelClass'));
  assert.ok(block.includes("kind: 'stop'") && block.includes("kind: 'play'"), 'the control has stop and play kinds');
  assert.ok(block.includes('onClick: handleStopGeneration'), 'the stop action is the handler');
  assert.ok(block.includes('onClick: handleResume'), 'the play action is the resume handler');
  assert.ok(!css.includes('.chunk-busy'), 'the chunk-busy CSS is gone');
  assert.ok(css.includes('animation: chunk-sweep 1.2s linear infinite'), 'the generating chip sweeps');
});