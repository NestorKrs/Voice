import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, '..', 'src', 'App.jsx'), 'utf8');
const editor = readFileSync(join(here, '..', 'src', 'ClipEditor.jsx'), 'utf8');

function handlerBody(source, name) {
  const start = source.indexOf('const ' + name + ' =');
  assert.notEqual(start, -1, 'missing handler ' + name);
  const end = source.indexOf('\n  };', start);
  assert.notEqual(end, -1, 'missing end of handler ' + name);
  return source.slice(start, end);
}

test('handleStart resets the player and pause state when the chunk texts changed', () => {
  const body = handlerBody(app, 'handleStart');
  assert.ok(body.includes('lastRunChunksRef.current'), 'handleStart does not read lastRunChunksRef');
  assert.ok(body.includes('playerEngineRef.current.reset()'), 'handleStart does not reset the player engine');
  assert.ok(body.includes('setPauseNotes({})'), 'handleStart does not clear pause notes');
  assert.ok(body.includes('setChunkNotes({})'), 'handleStart does not clear chunk notes');
  assert.ok(body.includes('mapRef.current.clear()'), 'handleStart does not clear the highlight map cache');
  assert.ok(body.includes('lastRunChunksRef.current = chunks'), 'handleStart does not record the run chunks');
});

test('saveClipFile logs Save cancelled and sets no export message on AbortError', () => {
  const body = handlerBody(app, 'saveClipFile');
  const abortAt = body.indexOf("e.name === 'AbortError'");
  assert.notEqual(abortAt, -1, 'saveClipFile has no AbortError branch');
  const branch = body.slice(abortAt, abortAt + 220);
  assert.ok(branch.includes("logEvent('Save cancelled')"), 'AbortError branch does not log Save cancelled');
  assert.ok(!branch.includes('setExportMsg'), 'AbortError branch sets an export message');
  assert.ok(!branch.includes('setNotice'), 'AbortError branch shows a notice');
});

test('ClipEditor renders exportMsg as a strip and never swaps the editor body for it', () => {
  const gateAt = editor.indexOf('{message ? (');
  assert.equal(gateAt, -1, 'the old message gate that replaced the body is still present');
  assert.ok(editor.includes('{exportMsg ? ('), 'exportMsg is not rendered as its own strip');
  assert.ok(editor.includes('{message && message !== exportMsg ? ('), 'the body message strip is not gated against exportMsg');
});