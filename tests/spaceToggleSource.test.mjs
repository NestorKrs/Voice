import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('Space toggle listener guards repeat, isComposing, editorOpen and preventDefault', () => {
  const anchor = src.indexOf('isComposing');
  assert.ok(anchor >= 0, 'App.jsx must have an isComposing guard');
  const block = src.slice(Math.max(0, anchor - 800), anchor + 1200);
  assert.ok(block.includes("code === 'Space'"), "Space listener must test code === 'Space'");
  assert.ok(block.includes('repeat'), 'Space listener must guard event.repeat');
  assert.ok(block.includes('editorOpen'), 'Space listener must skip when editorOpen');
  assert.ok(block.includes('preventDefault'), 'Space listener must preventDefault');
});

test('Space toggle logs play and pause', () => {
  assert.ok(src.includes('Space: play'), 'must log Space: play');
  assert.ok(src.includes('Space: pause'), 'must log Space: pause');
});

test('Ctrl+Shift+Space fullscreen shortcut is untouched', () => {
  assert.ok(
    src.includes("event.ctrlKey && event.shiftKey && (event.code === 'Space' || event.key === ' ')"),
    'the Ctrl+Shift+Space fullscreen handler must remain',
  );
});