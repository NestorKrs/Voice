import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('MixerPanel imports the music loader and the rejection helper from mixLoad.js', () => {
  assert.match(panel, /import \{ loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS, MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS \} from '\.\/mixLoad\.js'/);
  assert.ok(panel.includes('loadMusicFile('));
  assert.ok(panel.includes('musicFileRejection('));
});

test('MixerPanel imports formatTime from clipCuts.js', () => {
  assert.match(panel, /import \{ formatTime \} from '\.\/clipCuts\.js'/);
  assert.ok(panel.includes('formatTime('));
});

test('the file input accept is built from MUSIC_EXTENSIONS', () => {
  assert.match(panel, /accept=\{MUSIC_EXTENSIONS\.join\(','\)\}/);
});

test('the too-long reason text exists', () => {
  assert.ok(app.includes('Voice is too long for the Mixer ('));
  assert.ok(app.includes(' s, maximum 600 s). Choose a single chunk.'));
});

test('App.jsx defines loadMixerVoice and passes it to MixerPanel', () => {
  assert.match(app, /const loadMixerVoice = async \(scopeId\) =>/);
  assert.match(app, /<MixerPanel scopeOptions=\{editorScopes\} loadVoice=\{loadMixerVoice\}/);
});