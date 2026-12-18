import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { allShortcuts } from '../src/shortcuts.js';

// Fails-if notes: if the range tint goes back to an opaque fill the lane
// waveforms hide again; if the Loop button loses play-active it stops
// highlighting; if a shortcut is added to shortcuts.js without documenting
// it in README.md the docs check fails.

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('range tint leaves lane waveforms visible and marks the edges', () => {
  const at = css.indexOf('.mixer-range-tint {');
  assert.ok(at > -1, 'tint rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('background: color-mix(in srgb, var(--accent) 10%, transparent)'), 'slight faded teal wash over the range');
  assert.ok(!rule.includes('var(--accent-fill)'), 'no opaque fill over the lanes');
  assert.ok(rule.includes('border-left: 2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'left edge coral dashed faded in lanes');
  assert.ok(rule.includes('border-right: 2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'right edge coral dashed faded in lanes');
  assert.ok(rule.includes('pointer-events: none'), 'tint stays click-through');
});

test('preview Loop button highlights like mute and play', () => {
  assert.ok(panel.includes("(loopPlay ? ' play-active' : '')"), 'Loop button uses play-active');
  const at = css.indexOf('.mixer-mix-row .icon-btn.play-active');
  assert.ok(at > -1, 'mix row play-active selector exists');
  const ruleStart = css.lastIndexOf('{', at);
  const ruleEnd = css.indexOf('}', at);
  const rule = css.slice(ruleStart, ruleEnd + 1);
  assert.ok(rule.includes('background: var(--accent-fill)'), 'mix row play-active paints accent-filled background');
  assert.ok(rule.includes('color: var(--accent-strong)'), 'mix row play-active paints accent-strong color');
  assert.ok(rule.includes('border-color: var(--accent)'), 'mix row play-active paints accent border');
});

test('Mixer group is first in the shortcuts panel while the Mixer is open', () => {
  assert.ok(app.includes("mixerOpen ? 'mixer'"), 'panel view picks mixer');
  const ids = allShortcuts().filter((i) => i.group === 'mixer').map((i) => i.id);
  for (const want of ['mixer-range-in', 'mixer-range-out', 'mixer-range-clear', 'mixer-range-drag', 'mixer-delete-effect', 'mixer-browser-keys', 'mixer-browser-type']) {
    assert.ok(ids.includes(want), 'mixer group has ' + want);
  }
});

test('README documents every shortcut in the catalog', () => {
  assert.ok(readme.includes('## Shortcuts'), 'README has a Shortcuts section');
  for (const item of allShortcuts()) {
    assert.ok(readme.includes(item.text), 'README lists: ' + item.id);
  }
});
