import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const loadStart = panel.indexOf('const loadVoiceInto = async');
const loadEnd = panel.indexOf('const onScopeChange =');
const load = panel.slice(loadStart, loadEnd);

const applyStart = panel.indexOf('const applyMusicFile = async');
const applyEnd = panel.indexOf('const removeMusic =');
const apply = panel.slice(applyStart, applyEnd);

test('musicFileRef is assigned where music is loaded', () => {
  assert.ok(apply.includes('musicFileRef.current = file'), 'applyMusicFile must keep the original File');
});

test('the scope-load success path keeps the music for the clip and loads the voice only', () => {
  const effect = panel.slice(panel.indexOf('engine.load({'));
  assert.equal(/music:\s*getMixMusic\(\)/.test(effect), false, 'the engine no longer takes a music buffer');
  assert.match(effect, /engine\.load\(\{\s*voice:/, 'the engine load takes the voice only');
  assert.ok(load.indexOf('musicRef.current = music') > -1, 'the re-decoded music is stored for buildClipItems');
  assert.ok(panel.includes('fullSec: music.seconds'), 'buildClipItems uses the stored buffer length');
});

test('a sample-rate comparison with a re-decode through the shared load path exists', () => {
  assert.match(load, /music\.sampleRate !== v\.rate/, 'the rate must be compared');
  assert.ok(load.includes('musicFileRejection('), 'the rejection must run first');
  assert.ok(load.includes('loadMusicFile('), 'the shared loader must be used');
  assert.ok(load.indexOf('musicFileRejection(') < load.indexOf('loadMusicFile('), 'rejection before load');
});

test('the exact music warning text for decode failure exists', () => {
  assert.ok(panel.includes('Music could not be used with this voice: '), 'decode-failure warning');
  // The "Music starts after the end of this voice" warning was removed in the longest-lane timeline update
});