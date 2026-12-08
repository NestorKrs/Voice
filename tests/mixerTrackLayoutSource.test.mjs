import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

const waveIndex = panel.indexOf('ref={voiceCanvasRef}');
const controlsIndex = panel.indexOf('className="mixer-track-controls"');
const musicWaveIndex = panel.indexOf('ref={musicCanvasRef}');
const musicControlsIndex = panel.indexOf('className="mixer-track-controls"', musicWaveIndex);

test('each track renders its wave area before its controls row', () => {
  assert.ok(waveIndex > -1, 'expected the voice wave canvas');
  assert.ok(controlsIndex > -1, 'expected a controls row');
  assert.ok(musicWaveIndex > -1, 'expected the music wave canvas');
  assert.ok(musicControlsIndex > -1, 'expected the music controls row after its wave');
  assert.ok(waveIndex < controlsIndex, 'voice wave must come before its controls');
  assert.ok(musicWaveIndex < musicControlsIndex, 'music wave must come before its controls');
});

test('no left label column class remains', () => {
  assert.equal(panel.includes('mixer-track-head'), false, 'mixer-track-head must be gone');
  assert.equal(css.includes('.mixer-track-head'), false, 'the mixer-track-head rule must be gone');
});

test('all three mute buttons carry an aria-pressed state and a title', () => {
  const muteVoice = panel.indexOf('aria-label={params.voiceGain === 0 ?');
  const muteMusic = panel.indexOf('aria-label={params.musicGain === 0 ?');
  const muteSfx = panel.indexOf('aria-label={sfxMasterGain === 0 ?');
  assert.ok(muteVoice > -1, 'expected the voice mute aria-label');
  assert.ok(muteMusic > -1, 'expected the music mute aria-label');
  assert.ok(muteSfx > -1, 'expected the SFX mute aria-label');
  assert.ok(panel.includes('aria-pressed={params.voiceGain === 0}'), 'expected the voice aria-pressed');
  assert.ok(panel.includes('aria-pressed={params.musicGain === 0}'), 'expected the music aria-pressed');
  assert.ok(panel.includes('aria-pressed={sfxMasterGain === 0}'), 'expected the SFX aria-pressed');
  assert.ok(panel.includes("title={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}"), 'expected the voice title');
  assert.ok(panel.includes("title={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}"), 'expected the music title');
  assert.ok(panel.includes("title={sfxMasterGain === 0 ? 'Unmute SFX' : 'Mute SFX'}"), 'expected the SFX title');
});

test('the Duck/Loop row still exists', () => {
  assert.ok(panel.includes('className="mixer-mix-row"'), 'expected the mix row');
  assert.equal(panel.includes('>Duck<'), false, 'the Duck text label is gone (icon button)');
  assert.equal(panel.includes('>Loop<'), false, 'the Loop text label is gone (icon button)');
  assert.ok(panel.includes('aria-label="Duck the music under the voice"'), 'expected the Duck button');
  assert.ok(panel.includes('aria-label="Loop the music until the end of the voice"'), 'expected the Loop button');
});