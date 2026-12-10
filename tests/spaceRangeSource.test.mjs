import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('the mixer space guard lets a focused range input through', () => {
  assert.ok(app.includes('mixerIsRange'), 'the mixer branch must recognise a range input');
  assert.ok(app.includes("mixerTag === 'INPUT' && !mixerIsRange"), 'non-range inputs must still be skipped');
  assert.ok(app.includes("mixerTarget.getAttribute('type')"), 'the range type must be read');
});

test('clicking away from a lane slider blurs it so it deselects', () => {
  const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
  assert.ok(panel.includes("document.addEventListener('pointerdown'"), 'the mixer must listen for pointerdown');
  assert.ok(panel.includes('active.blur()'), 'the focused range must be blurred on click-away');
  assert.ok(panel.includes("input[type=\"range\"]"), 'clicks on a slider must not blur it');
});