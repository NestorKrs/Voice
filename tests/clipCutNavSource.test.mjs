import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const shortcuts = readFileSync(new URL('../src/shortcuts.js', import.meta.url), 'utf8');

function navHandler() {
  const start = editor.indexOf("if ((event.key === '[' || event.key === ']')");
  assert.notEqual(start, -1, 'the bracket key handler must exist');
  const end = editor.indexOf('return;', editor.indexOf('goToSample(target);', start)) + 7;
  return editor.slice(start, end);
}

test('neighborMarker is imported from clipCuts.js', () => {
  assert.match(editor, /import \{[^}]*neighborMarker[^}]*\} from '\.\/clipCuts\.js'/, 'the import is missing');
});

test('the handler calls neighborMarker for both directions', () => {
  const body = navHandler();
  assert.ok(body.includes("event.key === ']' ? 'next' : 'prev'"), 'the direction must come from the key');
  assert.ok(body.includes('neighborMarker(cutsRef.current, livePosition()'), 'the handler must call neighborMarker with the live player position');
});

test('the handler moves the playhead through the shared seek function', () => {
  const body = navHandler();
  assert.ok(body.includes('goToSample(target)'), 'the handler must call the shared seek helper');
  assert.ok(body.includes('if (target === null) return;'), 'a missing next marker must do nothing');
});

test('shortcuts.js lists both keys in the editor group', () => {
  assert.ok(shortcuts.includes("id: 'editor-prev-cut'"), 'the previous-cut entry is missing');
  assert.ok(shortcuts.includes("id: 'editor-next-cut'"), 'the next-cut entry is missing');
  assert.ok(shortcuts.includes("keys: ['[']"), 'the [ key entry is missing');
  assert.ok(shortcuts.includes("keys: [']']"), 'the ] key entry is missing');
});