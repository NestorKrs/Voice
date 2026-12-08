import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('voice, music and SFX sliders stop at 1.5 and the effect slider stops at 2', () => {
  assert.equal((panel.match(/max="1\.5"/g) || []).length, 3, 'the voice, music and SFX track sliders must have max 1.5');
  assert.equal((panel.match(/max="2"/g) || []).length, 1, 'the effect gain slider must have max 2');
  assert.ok(panel.includes("'--val': params.voiceGain / 1.5"), 'the voice fill must scale by 1.5');
  assert.ok(panel.includes("'--val': params.musicGain / 1.5"), 'the music fill must scale by 1.5');
  assert.ok(panel.includes("'--val': sfxMasterGain / 1.5"), 'the SFX fill must scale by 1.5');
});

test('a rule scoped to the Mixer track controls widens the sliders to 540px', () => {
  const match = css.match(/\.mixer-track-controls \.pill-slider \{([^}]*)\}/);
  assert.ok(match, 'a scoped .mixer-track-controls .pill-slider rule must exist');
  const rule = match[1];
  assert.ok(rule.includes('width: 540px'), 'the scoped rule must set width 540px');
  assert.ok(rule.includes('flex: 0 1 540px'), 'the scoped rule must flex from 540px');
  assert.ok(rule.includes('min-width: 240px'), 'the scoped rule must keep a 240px minimum');
});

test('no unscoped pill-slider width declaration exists', () => {
  const base = css.match(/^\.pill-slider \{([^}]*)\}/m);
  assert.ok(base, 'the base .pill-slider rule must exist');
  assert.equal(base[1].includes('width:'), false, 'the unscoped base rule must not set a width');
  assert.equal((css.match(/540px/g) || []).length, 2, '540px must appear only in the scoped rule');
});
