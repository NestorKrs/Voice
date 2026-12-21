import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

function studioTabsBlock() {
  const start = app.indexOf('className="studio-tabs"');
  assert.ok(start >= 0, 'studio tabs block exists');
  const end = app.indexOf('</div>', start);
  return app.slice(start, end);
}

test('studio tabs read Script, Clip editor, Mixer left to right', () => {
  const block = studioTabsBlock();
  const found = [...block.matchAll(/>\s*(Script|Clip editor|Mixer)\s*</g)].map((m) => m[1]);
  assert.deepEqual(found.slice(0, 3), ['Script', 'Clip editor', 'Mixer']);
});

test('collapse button stays rendered whenever the editor is open, in both drawer states', () => {
  const i = app.indexOf('className="text-panel-collapse"');
  assert.ok(i >= 0, 'collapse button exists');
  const before = app.slice(Math.max(0, i - 900), i);
  assert.ok(/editorOpen \? \(/.test(before), 'the button is inside the editorOpen branch');
  assert.ok(!/studioTextOpen \? \(/.test(before), 'the button is not conditional on the drawer state');
});

test('editor mode uses the split width and the swapped-order class, and Script mode pins the text panel to column 1', () => {
  assert.ok(app.includes('editorSplitWidths(boxWidth, savedScriptWidth, studioTextOpen)'), 'App computes the editor split');
  assert.ok(app.includes("'--editor-w': `${split.editor}px`"), 'App sets the editor width');
  assert.ok(app.includes("editorOpen && !scriptFirst ? ' editor-first'"), 'App toggles the swapped-order class');
  assert.ok(/\.app\.editor-mode \.columns\.editor-first\s*\{\s*grid-template-columns:\s*var\(--editor-w\)\s+12px\s+var\(--script-w\)/.test(css), 'CSS swaps the tracks when the editor is first');
  assert.ok(/\.app\.reader-idle \.columns > \.text-panel\s*\{\s*grid-column:\s*1\s*!important/.test(css), 'Script mode pins the Script panel to column 1');
});