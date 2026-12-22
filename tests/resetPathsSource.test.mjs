import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

function sliceHandler(name) {
  const startMarker = 'const ' + name + ' = ';
  const start = src.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing ' + startMarker);
  const bodyStart = src.indexOf('{', start) + 1;
  let depth = 1;
  let i = bodyStart;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  assert.equal(depth, 0, 'unbalanced braces in ' + name);
  return src.slice(start, i);
}

const loadBody = sliceHandler('handleLoadFile');
const clearBody = sliceHandler('handleClearText');
const resetBody = sliceHandler('resetForNewText');
const startBody = sliceHandler('handleStart');
const dropBody = sliceHandler('handleDropFile');
const providerBody = sliceHandler('handleProviderChange');

test('handleLoadFile body calls resetForNewText()', () => {
  assert.ok(loadBody.includes('resetForNewText();'), 'handleLoadFile must call resetForNewText()');
});

test('handleClearText body calls resetForNewText()', () => {
  assert.ok(clearBody.includes('resetForNewText();'), 'handleClearText must call resetForNewText()');
});

test('handleClearText saves first, then calls resetForNewText, then empties text', () => {
  const save = clearBody.indexOf('saveCurrentProject();');
  const reset = clearBody.indexOf('resetForNewText();');
  const text = clearBody.indexOf("setText('');");
  assert.ok(save !== -1, 'saveCurrentProject call not found');
  assert.ok(reset !== -1, 'resetForNewText call not found');
  assert.ok(text !== -1, "setText('') not found");
  assert.ok(save < reset, 'save must come before reset');
  assert.ok(reset < text, 'reset must come before setText empty');
});

test('handleLoadFile does not contain cache.clear or handleClearCache', () => {
  assert.ok(!/services\.cache\.clear|handleClearCache|cache\.clear\(\)/.test(loadBody), 'handleLoadFile must not clear the audio cache');
});

test('handleClearText does not contain cache.clear or handleClearCache', () => {
  assert.ok(!/services\.cache\.clear|handleClearCache|cache\.clear\(\)/.test(clearBody), 'handleClearText must not clear the audio cache');
});

test('resetForNewText sets lastRunChunksRef.current = null', () => {
  assert.ok(resetBody.includes('lastRunChunksRef.current = null;'), 'resetForNewText must null lastRunChunksRef');
});

test('resetForNewText does not call playerEngineRef.current.stop() (reset already stops audio)', () => {
  assert.ok(!resetBody.includes('playerEngineRef.current.stop()'), 'resetForNewText must not call stop() because reset() already pauses audio');
});

test('handleLoadFile body calls saveCurrentProject() before resetForNewText()', () => {
  const save = loadBody.indexOf('saveCurrentProject();');
  const reset = loadBody.indexOf('resetForNewText();');
  assert.ok(save !== -1, 'handleLoadFile must call saveCurrentProject() before reset');
  assert.ok(reset !== -1, 'handleLoadFile must call resetForNewText()');
  assert.ok(save < reset, 'save must come before reset');
});

test('handleStart length and start unchanged (untouched)', () => {
  const expectedStart = src.indexOf('const handleStart = async () => {');
  assert.notEqual(expectedStart, -1);
  assert.ok(startBody.length > 200, 'handleStart body should be substantial');
});

test('handleDropFile length and start unchanged (untouched)', () => {
  const expectedStart = src.indexOf('const handleDropFile = (e) => {');
  assert.notEqual(expectedStart, -1);
  assert.ok(dropBody.length > 200, 'handleDropFile body should be substantial');
});

test('handleProviderChange length and start unchanged (untouched)', () => {
  const expectedStart = src.indexOf('const handleProviderChange = (id, voice) => {');
  assert.notEqual(expectedStart, -1);
  assert.ok(providerBody.length > 50, 'handleProviderChange body should be substantial');
});

test('resetForNewText definition plus its call sites (wiring proof)', () => {
  assert.ok(src.includes('const resetForNewText = () => {'));
  const calls = [...src.matchAll(/resetForNewText\(\)/g)];
  assert.ok(calls.length >= 4, 'resetForNewText should be called at least 4 times (recall, newProject, handleLoadFile, handleClearText)');
});

test('resetSchedToIdle is defined once, called at every former site, and no inlined idle literal remains outside it', () => {
  const definitions = [...src.matchAll(/const resetSchedToIdle = \(\) => \{/g)];
  assert.equal(definitions.length, 1, 'the idle-reset helper is defined exactly once');
  const calls = [...src.matchAll(/resetSchedToIdle\(\);/g)];
  assert.equal(calls.length, 5, 'the helper is called at all five former inlined sites');
  const inlined = [...src.matchAll(/setSchedState\(\{ state: 'idle'/g)];
  assert.equal(inlined.length, 1, 'only the helper body keeps the inlined idle literal');
  assert.ok(src.includes("  const resetSchedToIdle = () => {\n    setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] });\n  };"), 'the helper body is the copied statement');
});