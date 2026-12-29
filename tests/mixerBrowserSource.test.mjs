import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock is audio-only and read-only, so a write, a fetch or
// a speech request in it fails the first two assertions. The drop handlers must
// still reach the same add functions as the OS path, and the dock must use its
// own scan/view helpers instead of the removed popup tree.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('library never writes and never fetches', () => {
  for (const src of [lib, panel]) {
    assert.ok(!src.includes('createWritable'), 'no createWritable');
    assert.ok(!src.includes("'readwrite'"), 'no readwrite permission');
    assert.ok(!src.includes('fetch('), 'no fetch');
  }
});

test('the SFX and Music add paths still reuse the existing add functions', () => {
  const musicDrop = panel.slice(panel.indexOf('const onDrop'), panel.indexOf('const applyEffectFiles'));
  assert.ok(musicDrop.includes('applyMusicFile(files[0])'), 'music drop reuses applyMusicFile');
  assert.ok(musicDrop.indexOf('event.dataTransfer.files') < musicDrop.indexOf('applyMusicFile'), 'the drop reads files before adding');
  const sfxInput = panel.slice(panel.indexOf('ref={sfxFileRef}'), panel.indexOf('/>', panel.indexOf('ref={sfxFileRef}')));
  assert.ok(sfxInput.includes('applyEffectFiles(e.target.files)'), 'the SFX file input reuses applyEffectFiles');
  assert.equal(panel.includes('const onSfxDrop'), false, 'the unwired SFX drop handler is gone');
  assert.ok(panel.includes('const onAddEffect') === false, 'the popup-only add wrapper is gone');
});

test('row buttons have exact titles and the dock uses its own helpers', () => {
  assert.ok(lib.includes('title="Add to mix"'), 'effect button title');
  assert.ok(lib.includes('aria-label="Add to mix"'), 'music button title');
  assert.ok(lib.includes('buildLibraryView('), 'buildLibraryView used');
  assert.ok(lib.includes('scanDirectory('), 'scanDirectory used');
  assert.ok(!lib.includes("from './mixBrowseTree.js'"), 'the popup tree is gone');
  assert.ok(!panel.includes('mixBrowseTree'), 'the popup tree is not in the panel');
});

test('library adds no speech request or request counter', () => {
  for (const src of [lib, panel]) {
    assert.ok(!src.includes('requestSpeech'), 'no requestSpeech');
    assert.ok(!src.includes('speak('), 'no speak(');
    assert.ok(!src.includes('requestCounter'), 'no requestCounter');
  }
});