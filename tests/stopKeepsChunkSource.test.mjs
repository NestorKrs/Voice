import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const core = readFileSync(new URL('../src/playerCore.js', import.meta.url), 'utf8');

// Slice a handler body by matching braces from its `const name = ... {`.
function sliceHandler(name) {
  const startMarker = 'const ' + name + ' = ';
  const start = app.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing ' + startMarker);
  const bodyStart = app.indexOf('{', start) + 1;
  let depth = 1;
  let i = bodyStart;
  while (i < app.length && depth > 0) {
    const ch = app[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  assert.equal(depth, 0, 'unbalanced braces in ' + name);
  return app.slice(start, i);
}

// Slice a `case 'X': { ... }` block from the reducer by matching braces.
function sliceCase(source, label) {
  const marker = "case '" + label + "': {";
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'missing case ' + label);
  const bodyStart = source.indexOf('{', start) + 1;
  let depth = 1;
  let i = bodyStart;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  assert.equal(depth, 0, 'unbalanced braces in case ' + label);
  return source.slice(start, i);
}

test('the STOP case keeps the index (no index assignment)', () => {
  const stop = sliceCase(core, 'STOP');
  assert.ok(!/index\s*[:=]/.test(stop), 'the STOP case must not assign the index');
});

test('the Stop button path does not reset the player (reset would zero the index)', () => {
  const body = sliceHandler('handlePlayerStop');
  assert.ok(!body.includes('.reset()'), 'handlePlayerStop must not call reset()');
});

test('handleStart computes firstChanged and passes a playhead option', () => {
  const body = sliceHandler('handleStart');
  assert.ok(body.includes('firstChanged'), 'handleStart must compute firstChanged');
  assert.ok(body.includes('playhead:'), 'handleStart must pass a playhead option to the scheduler');
});

test('handleStart never calls setPlayhead before sched.start()', () => {
  const body = sliceHandler('handleStart');
  assert.ok(!body.includes('setPlayhead'), 'handleStart must not call setPlayhead (the P1-3 hole)');
});

test('the textarea restore path uses chunkStartInText and scrollTextareaToIndex, never focus()', () => {
  const at = app.indexOf('if (wasReadingRef.current && !isReading');
  assert.notEqual(at, -1, 'missing the restore-to-textarea effect');
  const end = app.indexOf('}, [', at);
  assert.notEqual(end, -1, 'missing the end of the restore effect');
  const slice = app.slice(at, end);
  assert.ok(slice.includes('chunkStartInText('), 'the restore effect must call chunkStartInText');
  assert.ok(slice.includes('scrollTextareaToIndex('), 'the restore effect must call scrollTextareaToIndex');
  assert.ok(!slice.includes('.focus()'), 'the restore effect must not call focus()');
});

test('chunkStartInText is defined in its own module and used by App', () => {
  const mod = readFileSync(new URL('../src/chunkOffset.js', import.meta.url), 'utf8');
  assert.ok(mod.includes('export function chunkStartInText('), 'chunkStartInText must be exported');
  assert.ok(app.includes('chunkStartInText('), 'App must use chunkStartInText');
});