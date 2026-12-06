import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editorSource = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const shortcutsSource = readFileSync(new URL('../src/shortcuts.js', import.meta.url), 'utf8');

function handlerBody(source) {
  const start = source.indexOf('const onKey = (event) => {');
  assert.notEqual(start, -1, 'onKey handler not found');
  const end = source.indexOf('const onBlur = () =>', start);
  assert.notEqual(end, -1, 'onKey handler end not found');
  return source.slice(start, end);
}

test('ArrowLeft and ArrowRight are handled in the same function as Delete/Backspace', () => {
  const body = handlerBody(editorSource);
  assert.ok(body.includes("event.code === 'Delete' || event.code === 'Backspace'"), 'Delete/Backspace missing');
  assert.ok(body.includes("event.code === 'ArrowLeft' || event.code === 'ArrowRight'"), 'arrow keys missing');
});

test('nudgeMarker is imported from clipCuts.js and called', () => {
  assert.match(editorSource, /import \{[^}]*nudgeMarker[^}]*\} from '\.\/clipCuts\.js'/, 'nudgeMarker import missing');
  const body = handlerBody(editorSource);
  assert.ok(body.includes('nudgeMarker('), 'nudgeMarker call missing');
});

test('shiftKey selects the larger step', () => {
  const body = handlerBody(editorSource);
  assert.match(body, /event\.shiftKey \? 10 : 1/, 'shift step missing');
});

test('shortcuts.js contains both new entries', () => {
  assert.ok(shortcutsSource.includes('editor-nudge-cut'), 'entry id missing');
  assert.ok(shortcutsSource.includes('Nudge the selected cut 1 ms; Shift nudges 10 ms'), 'entry text missing');
  assert.ok(shortcutsSource.includes("token: 'nudgeMarker('"), 'entry token missing');
});