import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const bodyStart = app.indexOf('{mixerOpen ? (');
const bodyEnd = app.indexOf('</section>', bodyStart);
const body = app.slice(bodyStart, bodyEnd);

test('the Reader body chain tests mixerOpen before libraryOpen', () => {
  assert.ok(bodyStart !== -1, 'mixerOpen body chain not found');
  const mixerAt = body.indexOf('mixerOpen ?');
  const libraryAt = body.indexOf('libraryOpen && !editorOpen');
  assert.ok(mixerAt !== -1, 'mixer branch missing');
  assert.ok(libraryAt !== -1, 'library branch missing');
  assert.ok(mixerAt < libraryAt, 'mixerOpen must be tested before libraryOpen');
});

test('MixerPanel is rendered exactly once and not inside the library branch', () => {
  const uses = app.match(/<MixerPanel /g) || [];
  assert.equal(uses.length, 1, 'MixerPanel must render exactly once');
  const libraryAt = app.indexOf('<LibraryPanel ');
  const mixerAt = app.indexOf('<MixerPanel ');
  assert.ok(libraryAt !== -1 && mixerAt !== -1, 'both panels must exist');
  assert.ok(mixerAt < libraryAt, 'MixerPanel must not sit inside the library branch');
});

test('the Reader head Close is bound to closeMixer when mixerOpen', () => {
  const headClose = app.indexOf('onClick={closeMixer}');
  assert.ok(headClose !== -1, 'head Close bound to closeMixer missing');
  const around = app.slice(headClose - 120, headClose + 40);
  assert.ok(around.includes('close-editor-btn'), 'head Close must use the close-editor-btn class');
});

test('the library opener guards against mixerOpen', () => {
  const libBtn = app.slice(app.indexOf('className="icon-btn library-btn"'), app.indexOf('</button>', app.indexOf('className="icon-btn library-btn"')));
  assert.ok(libBtn.includes('if (editorOpen || mixerOpen) return;'), 'library opener must return when mixerOpen');
});

test('openMixer guards against libraryOpen and editorOpen', () => {
  const openMixer = app.slice(app.indexOf('const openMixer = () => {'), app.indexOf('const closeMixer = () => {'));
  assert.ok(openMixer.includes('if (libraryOpen || editorOpen) return;'), 'openMixer must return when libraryOpen or editorOpen');
  assert.ok(!openMixer.includes('setLibraryOpen(false)'), 'openMixer must not silently close the library');
});
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel.jsx has no Close button and no onClose prop', () => {
  assert.ok(!panel.includes('onClose'), 'onClose must be gone');
  assert.ok(!panel.includes('close-editor-btn'), 'no Close button in MixerPanel');
  assert.ok(!panel.includes('mixer-head'), 'no mixer head block');
});

test('MixerPanel.jsx has the timeline blocks and the mixer-panel class', () => {
  const bars = panel.match(/className="mixer-bar"/g) || [];
  assert.ok(bars.length >= 1, 'mixer-bar block');
  const tracks = panel.match(/className="mixer-track"/g) || [];
  assert.ok(tracks.length >= 2, 'two track rows');
  assert.ok(panel.includes('className="mixer-panel"'), 'mixer-panel class');
});

test('App.css defines .mixer-panel and the timeline classes', () => {
  assert.ok(css.includes('.mixer-panel {'), '.mixer-panel rule');
  assert.ok(css.includes('.mixer-timeline {'), '.mixer-timeline rule');
});
