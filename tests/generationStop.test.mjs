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

test('the progress line is a named component that renders its text and Stop action, and the app puts it above the failure line', () => {
  const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

  assert.ok(component.includes('export function ChunkBusy'), 'ChunkBusy is exported');
  assert.ok(component.includes('if (!text) return null;'), 'ChunkBusy renders null without text');
  assert.ok(component.includes('className="chunk-busy"'), 'ChunkBusy uses the chunk-busy class');
  assert.ok(component.includes('btn-secondary'), 'ChunkBusy uses the shared secondary button class');

  assert.ok(app.includes('import { ChunkBusy, ChunkFailure }'), 'App.jsx imports ChunkBusy');
  assert.ok(app.includes('const busyIndex = schedState.chunks.findIndex'), 'the first generating chunk drives the line');
  assert.ok(app.includes("'Generating part ' + (busyIndex + 1) + '...'"), 'the line reads Generating part N...');
  assert.ok(app.includes('const handleStopGeneration = () => {'), 'one stop handler');
  assert.ok(app.includes('onClick={handleStopGeneration}'), 'the footer Stop reuses the handler');

  const busy = app.indexOf('<ChunkBusy text={busy.text} actions={busy.actions} />');
  const failure = app.indexOf('<ChunkFailure');
  assert.ok(busy > 0, 'ChunkBusy is rendered');
  assert.ok(busy < failure, 'ChunkBusy renders directly above ChunkFailure');

  assert.equal(css.split('\n').filter((line) => line.trim().startsWith('.chunk-busy {')).length, 1, '.chunk-busy defined once');
  assert.equal(css.split('\n').filter((line) => line.trim().startsWith('.chunk-busy > span {')).length, 1, '.chunk-busy span defined once');
  assert.ok(css.includes('.app.mixer-mode .text-panel .chunk-busy'), 'hidden in Mixer mode');
  assert.ok(css.includes('.app:has(.reader-panel.library-open) .text-panel .chunk-busy'), 'hidden in the Tag library');
});