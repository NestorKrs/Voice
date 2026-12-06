import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

function nameInput() {
  const anchor = src.indexOf('maxLength={60}');
  assert.notEqual(anchor, -1, 'the clip name input must exist');
  const open = src.lastIndexOf('<input', anchor);
  const end = src.indexOf('/>', anchor);
  assert.notEqual(end, -1, 'the clip name input must close');
  return src.slice(open, end);
}

test('the clip name input selects its text on focus', () => {
  const input = nameInput();
  assert.ok(input.includes('onFocus={(e) => e.target.select()}'), 'the name input must select on focus');
});

test('Enter without modifiers leaves the clip name field', () => {
  const input = nameInput();
  assert.ok(input.includes('onKeyDown='), 'the name input must have an onKeyDown');
  assert.ok(input.includes("e.key === 'Enter'"), 'the handler must test for Enter');
  assert.ok(input.includes('e.target.blur()'), 'Enter must blur the field');
  assert.ok(input.includes('e.stopPropagation()'), 'Enter must stop the row handler');
  assert.ok(input.includes('!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey'), 'Enter must ignore modified presses');
});