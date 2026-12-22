import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the Fish voice row is gone from Settings', () => {
  assert.equal((src.match(/Random \(chunk\)/g) || []).length, 0, 'Random (chunk) is no longer a Settings option');
});

test('the old Random label is gone', () => {
  assert.equal((src.match(/Random \(may change between chunks\)/g) || []).length, 0);
});

test('the Custom ID option is gone from Settings', () => {
  assert.equal((src.match(/Custom ID\.\.\./g) || []).length, 0);
});

test('the custom voice input placeholder is gone from Settings', () => {
  assert.equal((src.match(/placeholder="Paste a voice ID"/g) || []).length, 0);
});

test('the settings voice row markup is gone', () => {
  assert.equal(src.includes('className="settings-row voice-row"'), false, 'the voice row no longer renders');
  assert.equal(src.includes('voice-custom'), false, 'the custom input no longer renders');
});

test('handleVoiceSelect is gone with the Settings voice row', () => {
  assert.equal(src.includes('handleVoiceSelect'), false, 'the voice select handler no longer exists');
});

test('the plain-name voice select is gone from Settings', () => {
  assert.equal(src.includes('plainVoices'), false, 'the plain-voice branch no longer exists');
  assert.equal(src.includes('className="short-input voice-select"'), false, 'the plain voice select no longer renders');
});

test('the reader header shows voiceLabel, not the raw id', () => {
  const line = src.split('\n').find((l) => l.includes('className="now"'));
  assert.ok(line && line.includes('voiceLabel(provider, settings.voice)'), 'the reader header must render voiceLabel(provider, settings.voice)');
  assert.ok(!line.includes('settings.voice ||'), 'the reader header must not fall back to the raw stored value');
});

test('App.css no longer has the settings voice-row rules', () => {
  assert.equal(css.includes('.drawer .voice-row'), false, 'the voice-row CSS is gone');
  assert.equal(css.includes('voice-custom'), false, 'the custom input CSS is gone');
});

test('the old custom input CSS rule is gone', () => {
  assert.equal(css.includes('.drawer .voice-row .voice-custom { flex: 1 0 100%; width: auto; min-width: 0; }'), false);
});
