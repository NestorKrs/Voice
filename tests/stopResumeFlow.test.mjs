import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScheduler } from '../src/scheduler.js';
import { buildStrip } from '../src/chunkStrip.js';
import { RESUMABLE, resumeDecision } from '../src/resumePlan.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, ms = 3000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(5);
  }
  return false;
}

function makeCache() {
  const m = new Map();
  return {
    async get(k) { return m.get(k) || null; },
    async put(k, v) { m.set(k, v); },
    async has(k) { return m.has(k); },
  };
}

const jsFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = join(dir, entry.name);
  return entry.isDirectory() ? jsFiles(full) : /\.(?:js|jsx)$/.test(entry.name) ? [full] : [];
});
const srcDir = fileURLToPath(new URL('../src', import.meta.url));
const allSrc = jsFiles(srcDir).map((f) => readFileSync(f, 'utf8')).join('\n');

test('resumeDecision: pure cases', () => {
  assert.deepEqual(RESUMABLE, ['paused', 'cancelled', 'waiting_reset', 'error']);
  assert.deepEqual(resumeDecision({ hasScheduler: false, state: 'cancelled' }), { ok: false, message: 'Nothing to resume. Press Narrate.' });
  for (const state of ['cancelled', 'paused', 'waiting_reset', 'error']) {
    assert.deepEqual(resumeDecision({ hasScheduler: true, state }), { ok: true });
  }
  for (const state of ['generating', 'idle']) {
    assert.deepEqual(resumeDecision({ hasScheduler: true, state }), { ok: false, message: 'Nothing to resume.' });
  }
  assert.deepEqual(resumeDecision({ hasScheduler: 'yes', state: 'cancelled' }), { ok: false, message: 'Nothing to resume. Press Narrate.' });
  assert.deepEqual(resumeDecision({ hasScheduler: 1, state: 'paused' }), { ok: false, message: 'Nothing to resume. Press Narrate.' });
});

test('buildStrip keeps the generating busy chunk visible when it is the active row', () => {
  const segments = buildStrip({ statuses: ['generating', 'queued', 'queued'], playingIndex: 0 });
  assert.equal(segments[0].state, 'generating');
  assert.equal(segments[1].state, 'queued');
});

test('stop keeps the scheduler attached, cancel returns chunk 1 to queued, resume regenerates it', async () => {
  const chunks = ['alpha', 'bravo', 'charlie'];
  const cache = makeCache();
  const calls = [];
  const snapshots = [];
  const sched = createScheduler({
    chunks,
    voice: 'v',
    lookahead: 1,
    cache,
    speak: async ({ signal }) => {
      calls.push('speech');
      await new Promise((resolve) => {
        const t = setTimeout(resolve, 300);
        signal.addEventListener('abort', () => { clearTimeout(t); resolve(); });
      });
      if (signal.aborted) return { ok: false, error: { kind: 'aborted', message: 'Aborted.' }, attempts: 0 };
      return { ok: true, bytes: new Uint8Array([1]), attempts: 1 };
    },
    counter: { add() {} },
    makeKey: async ({ text }) => 'k:' + text,
    onChange: (p) => snapshots.push(p),
  });

  const started = sched.start();
  await waitFor(() => calls.length >= 1);
  await sleep(120);
  // The new Stop path: cancel only. The scheduler stays attached.
  sched.cancel();
  await sleep(500);
  assert.equal(calls.length, 1, 'no request starts after the cancel');
  const stopped = sched.getState();
  assert.equal(stopped.state, 'cancelled');
  assert.equal(stopped.chunks[0].status, 'queued', 'the in-flight chunk returns to queued');
  assert.equal(resumeDecision({ hasScheduler: true, state: stopped.state }).ok, true);

  await sched.resume();
  await waitFor(() => snapshots.some((p) => p.chunks[0].status === 'ready'), 3000);
  const resumed = sched.getState();
  assert.equal(resumed.chunks[0].status, 'ready', 'chunk 1 is ready after the resume');
  assert.ok(calls.length === 2 || calls.length === 3, 'the resumed part is requested again, got ' + calls.length);

  const before = calls.length;
  sched.cancel();
  await sleep(500);
  assert.equal(calls.length, before, 'a second stop starts no request');
  assert.equal(sched.getState().state, 'cancelled');
  await started;
});

test('App.jsx stop handler only cancels and leaves the scheduler attached', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const start = app.indexOf('const handleStopGeneration =');
  assert.ok(start > -1, 'handleStopGeneration exists');
  const next = app.indexOf('const ', start + 'const handleStopGeneration ='.length);
  assert.ok(next > start, 'a following const exists');
  const body = app.slice(start, next);
  assert.ok(body.includes('.cancel()'), 'the stop path calls cancel()');
  assert.ok(!body.includes('cancelScheduler('), 'the stop path does not call cancelScheduler');
  assert.ok(!body.includes('schedulerRef.current = null'), 'the stop path does not detach the scheduler');
});

test('App.jsx cancelScheduler still detaches the scheduler', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const start = app.indexOf('const cancelScheduler =');
  assert.ok(start > -1, 'cancelScheduler exists');
  const next = app.indexOf('const ', start + 'const cancelScheduler ='.length);
  assert.ok(next > start, 'a following const exists');
  const body = app.slice(start, next);
  assert.ok(body.includes('schedulerRef.current = null'), 'cancelScheduler still detaches');
});

test('App.jsx handleResume guards with resumeDecision before resuming', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const start = app.indexOf('const handleResume =');
  assert.ok(start > -1, 'handleResume exists');
  const end = app.indexOf('\n  };', start);
  assert.ok(end > start, 'handleResume closes');
  const body = app.slice(start, end);
  assert.ok(body.indexOf('resumeDecision(') > -1, 'handleResume calls resumeDecision');
  assert.ok(body.indexOf('resumeDecision(') < body.indexOf('return'), 'resumeDecision comes before the first return');
  assert.ok(body.includes('setJobError(d.message)'), 'the refusal shows d.message');
  assert.ok(body.includes('await schedulerRef.current.resume()'), 'the handler still resumes the scheduler');
  assert.ok(body.includes("logEvent('Resume pressed')"), 'the handler still logs Resume pressed');
});

test('App.jsx chunkControl play kind requires resumeDecision', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const start = app.indexOf('const chunkControl =');
  const end = app.indexOf('const panelClass', start);
  assert.ok(start > -1 && end > start, 'chunkControl and panelClass exist');
  const block = app.slice(start, end);
  assert.ok(block.includes('resumeDecision('), 'the play kind uses resumeDecision');
  assert.ok(!block.includes('canResume'), 'the old canResume list is gone');
  assert.ok(block.includes("kind: 'play'"), 'the play kind exists');
  assert.ok(block.includes("kind: 'stop'"), 'the stop kind exists');
  assert.ok(block.includes('onClick: handleResume'), 'the play action is handleResume');
  assert.ok(block.includes('onClick: handleStopGeneration'), 'the stop action is handleStopGeneration');
});

test('App.jsx chunk-note shows the stop hint for cancelled and no longer suppresses it', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const start = app.indexOf('chunk-note');
  assert.ok(start > -1, 'chunk-note exists');
  const end = app.indexOf('<ChunkFailure', start);
  assert.ok(end > start, 'ChunkFailure follows the note');
  const block = app.slice(start, end);
  assert.ok(block.includes('Generation stopped. Press the play icon on the part to resume.'), 'the cancelled note shows the stop hint');
  assert.ok(!block.includes("schedState.state !== 'cancelled'"), 'the cancelled suppression is gone');
  assert.ok(!block.includes("!(editorOpen && schedState.state === 'cancelled')"), 'the editor/cancelled suppression is gone');
});

test('App.jsx provider title uses the stop wording and press Cancel is gone from src', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.ok(app.includes("title={switchLocked ? 'Wait for the request or press Stop on the part.'"), 'the provider dropdown title is updated');
  assert.ok(app.includes('Wait for the request or press Stop on the part.'), 'the new title text is in App.jsx');
  assert.ok(!allSrc.includes('press Cancel'), 'press Cancel appears nowhere in src');
});

test('ChunkStrip marks the play chip with chunk-seg-resume', () => {
  const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
  assert.ok(component.includes('chunk-seg-resume'), 'the class is present');
  assert.ok(component.includes("hasControl && control.kind === 'play'"), 'only a play control gets the class');
});

test('App.css has the generating tint and the resume outline, each selector once', () => {
  const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
  const ruleLines = (selector) => css.split('\n').filter((line) => line.trim().startsWith(selector + ' '));
  assert.equal(ruleLines('.chunk-seg-generating').length, 1, 'one generating rule');
  assert.ok(ruleLines('.chunk-seg-generating')[0].includes('background: color-mix(in srgb, var(--accent, #4fa9a2) 18%, var(--bg-panel, #15181c));'), 'the generating tint');
  assert.equal(ruleLines('.chunk-seg-resume').length, 1, 'one resume rule');
  assert.ok(ruleLines('.chunk-seg-resume')[0].includes('border-style: dashed;'), 'the dashed outline');
  assert.ok(ruleLines('.chunk-seg-resume')[0].includes('border-color: var(--accent, #4fa9a2);'), 'the resume accent border');
  const hover = css.split('\n').find((line) => line.trim().startsWith('.chunk-seg:not(.chunk-seg-generating):hover '));
  assert.ok(hover && hover.includes('background: color-mix(in srgb, var(--text, #e9e7e2) 6%, var(--bg-raised, #1c2025));'), 'the generic hover skips generating chips');
});