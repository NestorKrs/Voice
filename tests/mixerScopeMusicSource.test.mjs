import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the scope-load success path keeps the music for the clip and loads the voice only', () => {
  const effect = panel.slice(panel.indexOf('engine.load({'));
  assert.equal(/music:\s*getMixMusic\(\)/.test(effect), false, 'the engine no longer takes a music buffer');
  assert.match(effect, /engine\.load\(\{\s*voice:/, 'the engine load takes the voice only');
  assert.ok(panel.includes('const engineItems = () =>'), 'engineItems builds the clips');
  assert.ok(panel.includes('fullSec: entry.seconds'), 'the clip carries the loaded buffer length');
});

test('the exact music rejection text for a failed load exists', () => {
  assert.ok(panel.includes("logEvent('Mixer music rejected: '"), 'decode/rejection warning');
});