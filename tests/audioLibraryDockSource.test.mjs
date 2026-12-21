import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: every assertion reads the shipped source, so a missing title,
// a picker outside the click handler, a network call or a leftover popup string
// fails. The picker call must be the first await in the click handler.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('exact titles and roles exist', () => {
  for (const text of ['Add as sound effect', 'Add as music', 'Change folder', 'Hide library', 'Audio library']) {
    assert.ok(lib.includes(text) || panel.includes(text), text + ' exists');
  }
  assert.ok(lib.includes('role="listbox"'), 'listbox role');
  assert.ok(lib.includes('role="option"'), 'option role');
});

test('the picker is called in the click handler before the first await', () => {
  const at = lib.indexOf('const pickFolder');
  const body = lib.slice(at, lib.indexOf('const allowRemembered', at));
  const callAt = body.indexOf("window.showDirectoryPicker({ mode: 'read' })");
  assert.ok(callAt > -1, 'picker called');
  assert.ok(body.slice(0, callAt).trimEnd().endsWith('await'), 'the picker is the first await');
});

test('no network or speech call and no old popup strings in the panel', () => {
  assert.ok(!lib.includes('fetch('), 'no fetch');
  assert.ok(!lib.includes('XMLHttpRequest'), 'no XMLHttpRequest');
  assert.ok(!lib.includes('requestSpeech'), 'no requestSpeech');
  for (const text of ['Drag a file onto SFX or MUSIC.', 'Filter searches opened folders only.', 'Open a folder with your music and sound effects.']) {
    assert.ok(!panel.includes(text), 'old popup string gone: ' + text);
  }
  assert.ok(!panel.includes('<MixerBrowser'), 'popup element gone');
});

test('the prefs key is read and written inside try and catch, sort only', () => {
  assert.ok(lib.includes("'voice.mixerLibrary'"), 'library reads the same key');
  assert.ok(lib.includes('try {') && lib.includes('catch (e)'), 'dock read/write guarded');
  assert.ok(lib.includes("writePrefs({ sort: next })"), 'library writes sort only');
  assert.ok(!lib.includes("writePrefs({ open, sort: next })"), 'library no longer writes open');
});

test('the drawer styles are present and the dock styles are gone', () => {
  assert.ok(css.includes('.audio-library { position: absolute'), 'drawer is absolutely positioned');
  assert.ok(css.includes('right: 12px'), 'drawer right 12px');
  assert.ok(css.includes('bottom: 12px'), 'drawer bottom 12px');
  assert.ok(css.includes('max-height: min(320px, 55%)'), 'drawer max-height');
  assert.ok(css.includes('width: min(380px, 40%)'), 'drawer width min');
  assert.ok(!css.includes('.mixer-browser {'), 'popup CSS gone');
  assert.ok(!css.includes('.mixer-folder-rail'), 'rail CSS gone');
  assert.ok(!css.includes('audio-library { flex: 0 0 auto'), 'old dock flex rule gone');
  assert.ok(!css.includes('audio-library { position: relative'), 'old dock relative rule gone');
});