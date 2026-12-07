import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const loopAt = panel.indexOf('aria-label="Loop"');
const loop = panel.slice(panel.lastIndexOf('<input', loopAt), panel.indexOf('>', loopAt) + 1);

const fadeInAt = panel.indexOf('aria-label="Fade in seconds"');
const fadeIn = panel.slice(panel.lastIndexOf('<input', fadeInAt), panel.indexOf('>', fadeInAt) + 1);

const fadeOutAt = panel.indexOf('aria-label="Fade out seconds"');
const fadeOut = panel.slice(panel.lastIndexOf('<input', fadeOutAt), panel.indexOf('>', fadeOutAt) + 1);

test('Loop writes its param key and the plan is rebuilt on change', () => {
  assert.match(loop, /loop: e\.target\.checked/);
  const effect = panel.slice(panel.indexOf('One params state drives the plan'));
  assert.ok(effect.includes('engine.setPlan(plan)'), 'setPlan must run on params change');
});

test('Fade in writes its param key', () => {
  assert.match(fadeIn, /fadeInSec: Number\(e\.target\.value\)/);
});

test('Fade out writes its param key', () => {
  assert.match(fadeOut, /fadeOutSec: Number\(e\.target\.value\)/);
});

test('the Duck control shows the exact disabled reason', () => {
  assert.ok(panel.includes('Not available in the live preview yet.'), 'expected the Duck disabled reason');
});