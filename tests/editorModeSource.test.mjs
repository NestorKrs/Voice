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
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'mode transition must respect reduced motion');
  assert.ok(css.includes('.columns { transition: none; }'), 'reduced motion must disable the mode slide');
  assert.ok(!css.includes('.columns > .panel { transition:'), 'the panel has no second transition');
});

test('the bottom bar stays visible in editor mode and only Start Reading is hidden there', () => {
  assert.ok(!css.includes('.app.editor-mode:not(.text-fullscreen-mode) .playerbar'), 'no editor-mode rule may hide the player bar');
  assert.ok(css.includes('.app.editor-mode .start-bar-btn { display: none; }'), 'Start Reading is hidden in editor mode, exactly as in Mixer mode');
  const ruleAt = css.indexOf('.app.editor-mode .start-bar-btn');
  const mediaAt = css.indexOf('@media (max-width: 768px)');
  assert.ok(ruleAt !== -1 && ruleAt < mediaAt, 'the editor-mode start-bar-btn rule must be above the phone media block');
});