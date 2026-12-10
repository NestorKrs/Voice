import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: if a drop read dataTransfer.files only, in-app drags would
// load nothing and the before-files index assertions fail. If the picker
// were called outside the click handler, the handler-body assertion fails.
// If the panel wrote files or fetched, the no-write assertions fail.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const body = (src, from, to) => {
  const at = src.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return src.slice(at, src.indexOf(to, at));
};

test('picker is called in the click handler; disabled title exact; AbortError silent', () => {
  const open = body(browser, 'const openFolder', 'const readSubfolder');
  assert.ok(open.includes("window.showDirectoryPicker({ mode: 'read' })"), 'read-only picker in handler');
  assert.ok(open.includes("e.name === 'AbortError'"), 'AbortError branch');
  const abortAt = open.indexOf("e.name === 'AbortError'");
  const abortSeg = open.slice(abortAt, abortAt + 80);
  assert.ok(abortSeg.includes('return'), 'cancelled picker returns');
  assert.ok(!abortSeg.includes('fail(') && !abortSeg.includes('logEvent') && !abortSeg.includes('setError'), 'cancelled picker shows no message');
  assert.ok(browser.includes('This browser cannot open folders. Use Brave or Chrome.'), 'exact disabled title');
  assert.ok(browser.includes('disabled={!canOpenFolders}'), 'button disabled without the API');
});

test('browser never writes and never fetches', () => {
  assert.ok(!browser.includes('createWritable'), 'no createWritable');
  assert.ok(!browser.includes("'readwrite'"), 'no readwrite permission');
  assert.ok(!browser.includes('fetch('), 'no fetch');
  assert.ok(!browser.includes('requestSpeech'), 'no speech request');
  assert.ok(!browser.includes('speak('), 'no speak');
});

test('dragstart stores handles and sets the custom type', () => {
  const drag = body(browser, 'const onFileDragStart', 'const useAsMusic');
  assert.ok(drag.includes('setDragImage'), 'drag ghost image set');
  assert.ok(drag.includes('dragRef.current = null'), 'dragend clears dragRef');
  assert.ok(drag.includes("setData('application/x-voice-browser'"), 'custom drag type');
  assert.ok(drag.includes('dragRef.current = { handles'), 'handles stored in dragRef');
  assert.ok(drag.includes("effectAllowed = 'copy'"), 'copy effect');
});

test('both drop paths check the custom type before dataTransfer.files', () => {
  const musicDrop = body(panel, 'const onDrop', 'const applyEffectFiles');
  assert.ok(musicDrop.indexOf('isBrowserDrag(event)') < musicDrop.indexOf('event.dataTransfer.files'), 'music drop checks browser type first');
  assert.ok(musicDrop.includes('browserDragRef.current'), 'music drop reads browser handles');
  assert.ok(musicDrop.includes('applyMusicFile(file)'), 'music drop reuses applyMusicFile');
  const sfxDrop = body(panel, 'const onSfxDrop', 'Remove the selected effect');
  assert.ok(sfxDrop.indexOf('isBrowserDrag(event)') < sfxDrop.indexOf('event.dataTransfer.files'), 'sfx drop checks browser type first');
  assert.ok(sfxDrop.includes('browserFiles(handles)'), 'sfx drop reads handles to files');
  assert.ok(sfxDrop.includes('applyEffectFiles(files)'), 'sfx drop reuses applyEffectFiles');
  assert.ok(panel.includes('const onUseAsMusic = (file) => { applyMusicFile(file); };'), 'Use as music wiring');
  assert.ok(panel.includes('const onAddEffect = (files) => { applyEffectFiles(files); };'), 'Add as effect wiring');
});

test('row buttons have exact titles; browse helpers are used', () => {
  assert.ok(browser.includes("title={isVideoName(row.name) ? 'Use as video' : 'Use as music'}"), 'music button title (video rows use Use as video)');
  assert.ok(browser.includes('title="Add as sound effect"'), 'effect button title');
  assert.ok(browser.includes('toggleSelection('), 'toggleSelection used');
  assert.ok(browser.includes('flattenRows('), 'flattenRows used');
  assert.ok(browser.includes('aria-label="Filter files"'), 'filter input label');
  const tree = readFileSync(new URL('../src/mixBrowseTree.js', import.meta.url), 'utf8');
  assert.ok(tree.includes("more not shown. Use the filter."), 'hidden line text lives in the tree model');
  assert.ok(browser.includes('aria-expanded={row.expanded}'), 'folder aria-expanded');
});

test('panel toggle titles exist and toggle state is in the draw deps', () => {
  assert.ok(panel.includes("'Show the folder panel'"), 'show title');
  assert.ok(panel.includes("'Hide the folder panel'"), 'hide title');
  assert.ok(panel.includes('aria-pressed={browserOpen}'), 'toggle aria-pressed');
  assert.ok(panel.includes('dragOffset, mixView, browserOpen]'), 'draw effect deps include browserOpen');
  assert.ok(panel.includes('<MixerBrowser'), 'browser element rendered');
  assert.ok(panel.includes('dragRef={browserDragRef}'), 'dragRef passed');
});

test('browser CSS selectors exist with no colour literal in the browser block', () => {
  for (const sel of ['.mixer-browser {', '.mixer-browser-row-selected', '.mixer-browser-more', '.mixer-browser-actions']) {
    assert.ok(css.includes(sel), sel + ' exists');
  }
  const at = css.indexOf('.mixer-browser {');
  const block = css.slice(at, css.indexOf('.mixer-lanes-wrap', at));
  assert.ok(!block.includes('#'), 'no colour literal in browser CSS');
  assert.ok(block.includes('width: 300px'), '300px column');
});

test('panel and browser add no speech request or request counter', () => {
  for (const src of [panel, browser]) {
    assert.ok(!src.includes('requestSpeech'), 'no requestSpeech');
    assert.ok(!src.includes('speak('), 'no speak(');
    assert.ok(!src.includes('requestCounter'), 'no requestCounter');
  }
});
