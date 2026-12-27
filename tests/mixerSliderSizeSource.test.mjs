import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const laneHeader = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the shared track slider stops at 1.5 and no slider stops at 2', () => {
  assert.equal((panel.match(/max="1\.5"/g) || []).length, 1, 'the shared track header slider max is 1.5');
  assert.equal((panel.match(/max="2"/g) || []).length, 0, 'the removed per-clip effect slider must be gone');
  assert.ok(panel.includes("'--val': volume / 1.5"), 'the shared fill scales by 1.5');
  assert.ok(panel.includes('volume={params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain}'), 'the voice slider keeps the last gain while muted');
  assert.ok(panel.includes('volume={track.mute ? track.volume : track.volume || 1}'), 'the track slider keeps the value while muted');
  assert.ok(panel.includes('volume={videoVolume}'), 'the video slider');
  assert.ok(laneHeader.includes("'--val': volume / (volumeMax || 1)"), 'LaneHeader fills by volumeMax');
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
