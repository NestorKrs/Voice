import test from 'node:test';
import assert from 'node:assert/strict';
import { readyRun, editorScopeOptions } from '../src/editorScopes.js';

const labelOf = (i) => 'Chunk ' + (i + 1);

test('none ready gives no options', () => {
  assert.equal(readyRun([false, false, false]), 0);
  assert.deepEqual(editorScopeOptions([false, false, false], labelOf), []);
  assert.deepEqual(editorScopeOptions([], labelOf), []);
});

test('all ready puts Whole text (joined) first', () => {
  assert.equal(readyRun([true, true, true]), 3);
  assert.deepEqual(editorScopeOptions([true, true, true], labelOf), [
    { value: 'all', label: 'Whole text (joined)' },
    { value: 'chunk-0', label: 'Chunk 1' },
    { value: 'chunk-1', label: 'Chunk 2' },
    { value: 'chunk-2', label: 'Chunk 3' },
  ]);
});

test('three ready in a row of six give a ready option and three chunk options', () => {
  assert.equal(readyRun([true, true, true, false, false, false]), 3);
  assert.deepEqual(editorScopeOptions([true, true, true, false, false, false], labelOf), [
    { value: 'ready', label: 'Ready chunks 1 to 3 (joined)' },
    { value: 'chunk-0', label: 'Chunk 1' },
    { value: 'chunk-1', label: 'Chunk 2' },
    { value: 'chunk-2', label: 'Chunk 3' },
  ]);
});

test('a gap after the first chunk gives no ready option but offers both ready chunks', () => {
  const options = editorScopeOptions([true, false, true], labelOf);
  assert.equal(readyRun([true, false, true]), 1);
  assert.equal(options.some((o) => o.value === 'ready' || o.value === 'all'), false);
  assert.deepEqual(options, [
    { value: 'chunk-0', label: 'Chunk 1' },
    { value: 'chunk-2', label: 'Chunk 3' },
  ]);
});

test('one ready chunk gives only its chunk option', () => {
  assert.deepEqual(editorScopeOptions([false, true, false], labelOf), [
    { value: 'chunk-1', label: 'Chunk 2' },
  ]);
});

test('changing the flag length changes the options', () => {
  assert.deepEqual(editorScopeOptions([true, true], labelOf), [
    { value: 'all', label: 'Whole text (joined)' },
    { value: 'chunk-0', label: 'Chunk 1' },
    { value: 'chunk-1', label: 'Chunk 2' },
  ]);
  assert.deepEqual(editorScopeOptions([true, true, false, true], labelOf), [
    { value: 'ready', label: 'Ready chunks 1 to 2 (joined)' },
    { value: 'chunk-0', label: 'Chunk 1' },
    { value: 'chunk-1', label: 'Chunk 2' },
    { value: 'chunk-3', label: 'Chunk 4' },
  ]);
});
