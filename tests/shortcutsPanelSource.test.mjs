import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const shortcuts = readFileSync(new URL('../src/ShortcutsPanel.jsx', import.meta.url), 'utf8');

test('ShortcutsPanel imports groupsFor and App.jsx renders the shortcuts panel', () => {
  assert.ok(shortcuts.includes("import { groupsFor } from './shortcuts.js'"));
  assert.ok(app.includes('ShortcutsPanel'));
  assert.ok(app.includes('shortcutsOpen'));
  assert.ok(app.includes('aria-label="Shortcuts"'));
  assert.ok(app.includes("e.key === '?'"));
  assert.ok(app.includes("closest('.shortcuts-panel, .shortcuts-btn')"));
  assert.ok(app.includes('isComposing'));
});

test('ClipEditor.jsx drops the removed shortcut hint and marker parenthetical', () => {
  assert.ok(!editor.includes('Press ? for all shortcuts.'));
  assert.ok(!editor.includes('arrows: 1 ms'));
});

test('App.css puts the panel above the media line and hides it on phones below it', () => {
  const mediaLine = css.indexOf('@media (max-width: 768px)');
  const panelRule = css.indexOf('.shortcuts-panel {');
  assert.ok(panelRule >= 0 && panelRule < mediaLine, '.shortcuts-panel must sit above the media block');
  const phoneRule = css.indexOf('.shortcuts-btn, .shortcuts-panel { display: none; }');
  assert.ok(phoneRule > mediaLine, 'the phone hide rule must sit inside the media block');
});

test('ShortcutsPanel is defined only in the new file and App.jsx imports and renders it', () => {
  assert.ok(shortcuts.includes('export function ShortcutsPanel({ view, onClose })'));
  assert.ok(!app.includes('function ShortcutsPanel'));
  assert.ok(app.includes("import { ShortcutsPanel } from './ShortcutsPanel.jsx'"));
  assert.ok(app.includes('<ShortcutsPanel'));
});