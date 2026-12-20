import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const editorColors = readFileSync(new URL('../src/editorColors.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('ClipEditor imports rulerTicks and renders edit-ruler before the waveform frame', () => {
  assert.ok(clipEditor.includes("import { rulerTicks } from './editorTicks.js';"), 'clip editor imports rulerTicks');
  assert.ok(clipEditor.indexOf('className="edit-ruler"') > 0, 'edit-ruler row is rendered');
  assert.ok(clipEditor.indexOf('edit-ruler') < clipEditor.indexOf('className={`clip-wave'), 'edit-ruler sits directly above the waveform frame');
});

test('edit-ruler CSS exists once with pointer-events none and fixed height', () => {
  const rule = '.edit-ruler { position: relative; height: 20px; overflow: hidden; pointer-events: none; box-sizing: border-box; background: rgba(0, 0, 0, 0.35); border-bottom: 1px solid var(--line, #262b32); }';
  assert.equal((css.match(/\.edit-ruler\s*\{/g) || []).length, 1, 'exactly one edit-ruler rule');
  assert.ok(css.includes(rule), 'edit-ruler rule set: relative, 20px, overflow hidden, pointer-events none, border-box, the Mixer band and a 1px bottom line');
});

test('edit-tick labels are positioned absolutely with mono dim text and a strong 1px line', () => {
  assert.ok(css.includes('.edit-tick { position: absolute; top: 2px; font: 10px var(--font-mono); color: var(--text-dim, #a0a5ac);'), 'tick label style');
  assert.ok(css.includes('.edit-tick-line { flex: none; width: 1px; height: 6px; background: var(--line-strong, #363c45); margin-right: 4px; }'), '1px tick line at the left of the label');
});

test('editorColors playhead #ff6f6f and marker #e9b25f', () => {
  assert.ok(editorColors.includes("playhead: '#ff6f6f'"), 'playhead role stays coral');
  assert.ok(editorColors.includes("marker: '#e9b25f'"), 'marker role is amber');
});

test('ClipEditor playhead and marker code carries no hex colour literal', () => {
  assert.equal(clipEditor.indexOf('#ff6f6f'), -1, 'no coral literal in ClipEditor.jsx');
  assert.equal(clipEditor.indexOf('#e9b25f'), -1, 'no amber literal in ClipEditor.jsx');
  assert.equal(clipEditor.indexOf('EDITOR_COLORS.marker'), -1, 'markers coloured through the palette, not a literal');
  assert.equal(clipEditor.indexOf('EDITOR_COLORS.playhead'), -1, 'playhead coloured through CSS vars, not a literal');
});

test('Mixer playhead keeps its coral line and gains a CSS-only triangle handle', () => {
  assert.ok(css.includes('.mixer-playhead { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--coral);'), 'Mixer playhead line unchanged, coral');
  assert.ok(css.includes('.mixer-playhead::after'), 'Mixer playhead handle added through CSS only');
  assert.equal(css.indexOf('.mixer-playhead-handle'), -1, 'no .mixer-playhead-handle class (old ruler handle stays gone)');
});
