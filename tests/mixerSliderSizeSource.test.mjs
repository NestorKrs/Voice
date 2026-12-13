import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('voice, music, SFX and video-audio sliders stop at 1.5 and no slider stops at 2', () => {
  assert.equal((panel.match(/max="1\.5"/g) || []).length, 4, 'the voice, music, SFX and video-audio track sliders must have max 1.5');
  assert.equal((panel.match(/max="2"/g) || []).length, 0, 'the removed per-clip effect slider must be gone');
  assert.ok(panel.includes("'--val': (params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain) / 1.5"), 'the voice fill must scale by 1.5 and retain its muted value');
  assert.ok(panel.includes("'--val': (params.musicGain === 0 ? musicLastGainRef.current : params.musicGain) / 1.5"), 'the music fill must scale by 1.5 and retain its muted value');
  assert.ok(panel.includes("'--val': (sfxMasterGain === 0 ? sfxLastGainRef.current : sfxMasterGain) / 1.5"), 'the SFX fill must scale by 1.5 and retain its muted value');
  assert.ok(panel.includes("'--val': videoVolume / 1.5"), 'the video audio fill must scale by 1.5');
});

test('the track head row scopes the volume sliders to 140px', () => {
  const match = css.match(/\.mixer-head-row \.mixer-volume \{([^}]*)\}/);
  assert.ok(match, 'a scoped .mixer-head-row .mixer-volume rule must exist');
  const rule = match[1];
  assert.ok(rule.includes('width: 140px'), 'the head row must set width 140px');
  assert.ok(rule.includes('flex: none'), 'the head row must not shrink');
});

test('no unscoped pill-slider width declaration exists', () => {
  const base = css.match(/^\.pill-slider \{([^}]*)\}/m);
  assert.ok(base, 'the base .pill-slider rule must exist');
  assert.equal(base[1].includes('width:'), false, 'the unscoped base rule must not set a width');
  assert.equal((css.match(/540px/g) || []).length, 0, 'the old 540px rule is gone');
});
