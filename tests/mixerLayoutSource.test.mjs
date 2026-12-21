import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const bodyStart = app.indexOf('{mixerOpen ? (', app.indexOf('className={panelClass(\'reader\''));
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

test('the Script tab in the reader head closes both modes', () => {
  assert.ok(!app.includes('mixerOpen ? closeMixer'), 'the reader head must not bind a mode Close');
  assert.ok(!app.includes('title="Back to the script"'), 'the Script tab has no title');
  const scriptAt = app.indexOf("switchStudio('script')");
  assert.ok(scriptAt > -1, 'the Script tab is missing');
  const around = app.slice(Math.max(0, scriptAt - 800), scriptAt + 800);
  const switchStudio = app.slice(app.indexOf('const switchStudio ='), app.indexOf('return (', app.indexOf('const switchStudio =')));
  assert.ok(around.includes("switchStudio('script')"), 'the Script tab goes through switchStudio');
  assert.ok(switchStudio.includes('if (mixerOpen) closeMixer();') && switchStudio.includes('if (editorOpen) closeClipEditor();'), 'switchStudio closes both modes');
});

test('the library opener guards against mixerOpen', () => {
  const libAt = app.indexOf('className="icon-btn library-btn text-head-tags"');
  assert.ok(libAt > -1, 'the library button sits in the Text head with text-head-tags');
  const libBtn = app.slice(libAt, app.indexOf('</button>', libAt));
  assert.ok(libBtn.includes('if (mixerOpen) return;'), 'library opener returns when mixerOpen; the editorOpen guard is no longer needed because the button is hidden while the editor is open');
});

test('openMixer guards against libraryOpen and editorOpen unless forced', () => {
  const openMixer = app.slice(app.indexOf('const openMixer = (force) => {'), app.indexOf('const closeMixer = () => {'));
  assert.ok(openMixer.includes('if (!force && (libraryOpen || editorOpen)) return;'), 'openMixer must return when libraryOpen or editorOpen unless forced');
  assert.ok(!openMixer.includes('setLibraryOpen(false)'), 'openMixer must not silently close the library');
});
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel.jsx has no Close button and no onClose prop', () => {
  assert.ok(!panel.includes('onClose'), 'onClose must be gone');
  assert.ok(!panel.includes('close-editor-btn'), 'no Close button in MixerPanel');
});

test('MixerPanel.jsx has the timeline blocks and the mixer-panel class', () => {
  const tracks = panel.match(/className=\{?'mixer-track-row/g) || [];
  assert.ok(tracks.length >= 2, 'two track rows');
  assert.ok(panel.includes('className="mixer-panel"'), 'mixer-panel class');
});

test('App.css defines .mixer-panel and the timeline classes', () => {
  assert.ok(css.includes('.mixer-panel {'), '.mixer-panel rule');
  assert.ok(css.includes('.mixer-timeline-rows {'), '.mixer-timeline-rows rule');
});
