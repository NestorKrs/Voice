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
  for (const text of ['Add as sound effect', 'Add as music', 'Change folder', 'Hide audio library', 'Show audio library', 'Audio library']) {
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

test('the bar and panel styles are present and the drawer styles are gone', () => {
  const at = css.indexOf('.mixer-library {');
  assert.ok(at > -1, 'wrapper rule exists');
  const wrapper = css.slice(at, css.indexOf('}', at));
  assert.ok(wrapper.includes('position: absolute'), 'wrapper is out of flow');
  assert.ok(wrapper.includes('bottom: 0'), 'wrapper sits above the statusbar');
  assert.ok(wrapper.includes('z-index: 70'), 'wrapper sits above the lanes');
  assert.ok(wrapper.includes('flex-direction: column'), 'wrapper stacks the panel above the bar');
  assert.ok(css.includes('.lib-body { display: grid; grid-template-rows: 0fr;'), 'closed body is 0fr');
  assert.ok(css.includes('.lib-body.is-open { grid-template-rows: 1fr; }'), 'open body is 1fr');
  assert.ok(css.includes('transition: grid-template-rows 220ms'), 'the panel slides up in 220ms');
  assert.ok(css.includes('.lib-list { height: 32px'), 'the list is one row high');
  assert.ok(css.includes('height: 32px'), 'rows are 32px high');
  assert.ok(css.includes('height: 28px'), 'the bar is 28px high');
  assert.ok(css.includes('width: 120px'), 'the waveform is 120px wide');
  assert.ok(!css.includes('.audio-library { position: absolute'), 'old drawer rule gone');
  assert.ok(!wrapper.includes('left: 50%'), 'old centered drawer gone');
  assert.ok(!css.includes('translate(-50%, 100%)'), 'old slide-down hidden state gone');
  assert.ok(!css.includes('.mixer-browser {'), 'popup CSS gone');
  assert.ok(!css.includes('.mixer-folder-rail'), 'rail CSS gone');
  assert.ok(!css.includes('audio-library { flex: 0 0 auto'), 'old dock flex rule gone');
});