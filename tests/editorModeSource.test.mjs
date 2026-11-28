import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, '..', 'src', 'App.jsx'), 'utf8');
const css = readFileSync(join(here, '..', 'src', 'App.css'), 'utf8');

test('App.jsx root carries the editor-mode class while the editor is open', () => {
  assert.ok(app.includes('editor-mode'), 'App.jsx must contain editor-mode');
  assert.match(app, /editorOpen \? "editor-mode" : ""/);
});

test('App.css has at least three .app.editor-mode rules', () => {
  const count = (css.match(/\.app\.editor-mode/g) || []).length;
  assert.ok(count >= 3, `expected >= 3 .app.editor-mode rules, found ${count}`);
});

test('the editor-mode rules animate with a transition and disable pointer events', () => {
  const start = css.indexOf('.app.editor-mode');
  const end = css.indexOf('@media (max-width: 768px)');
  const block = css.slice(start, end);
  assert.ok(block.includes('transition'), 'editor-mode block must use transition');
  assert.ok(block.includes('pointer-events: none'), 'editor-mode block must set pointer-events: none');
});

test('the bottom-bar editor-mode rule sits above the phone media block', () => {
  const ruleAt = css.indexOf('.app.editor-mode:not(.text-fullscreen-mode) .playerbar');
  const mediaAt = css.indexOf('@media (max-width: 768px)');
  assert.ok(ruleAt !== -1, 'bottom-bar editor-mode rule must exist');
  assert.ok(ruleAt < mediaAt, 'bottom-bar editor-mode rule must be above the phone media block');
});