import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the undo, redo, zoom-out and zoom-in button titles are absent from the clip editor tool row', () => {
  assert.equal(clipEditor.includes('aria-label="Undo"'), false, 'undo button removed');
  assert.equal(clipEditor.includes('aria-label="Redo"'), false, 'redo button removed');
  assert.equal(clipEditor.includes('aria-label="Zoom out"'), false, 'zoom-out button removed');
  assert.equal(clipEditor.includes('aria-label="Zoom in"'), false, 'zoom-in button removed');
});

test('loop, table, align and trash buttons remain', () => {
  assert.ok(clipEditor.includes('aria-label="Loop clips"'), 'loop button stays');
  assert.ok(clipEditor.includes('aria-label="Cut at sentences"'), 'table (sentence cuts) button stays');
  assert.ok(clipEditor.includes('aria-label="Blade tool"'), 'align (blade) button stays');
  assert.ok(clipEditor.includes('aria-label="Delete cut"'), 'trash button stays');
});

test('the Tag library button render is conditional on editorOpen', () => {
  assert.ok(app.includes('{!editorOpen ? (<button className="icon-btn library-btn text-head-tags"'), 'Tag library button is conditionally rendered on editorOpen');
  assert.equal(app.includes('disabled={editorOpen || mixerOpen}'), false, 'the Tag button is no longer disabled for the clip editor');
  assert.ok(app.includes('aria-label="Tag library"'), 'the Tag library button still exists for the plain Script view');
});

test('the head square icon button is absent in both heads', () => {
  const clipHead = clipEditor.slice(clipEditor.indexOf('<div className="studio-head-group">'), clipEditor.indexOf('</div>', clipEditor.indexOf('<div className="studio-head-group">')) + 6);
  const mixerHead = mixerPanel.slice(mixerPanel.indexOf('<span className="studio-head-group mixer-head-group">'), mixerPanel.indexOf('</span>', mixerPanel.indexOf('<span className="studio-head-group mixer-head-group">')) + 7);
  assert.equal(clipHead.includes('icon-btn'), false, 'clip editor head has no square icon button');
  assert.equal(mixerHead.includes('icon-btn'), false, 'Mixer head has no square icon button');
});

test('the select rule uses the UI font, 13px, 32px height in both heads', () => {
  const rule = '.studio-head-group select { flex: 0 1 auto; min-width: 0; max-width: 280px; height: 32px; font-family: var(--font-ui); font-size: 13px;';
  assert.ok(css.includes(rule), 'head select: UI font, 13px, 32px');
});

test('the stats string uses parts', () => {
  assert.ok(app.includes('plural(stats.chunks, \'part\')'), 'Script stats say N parts / 1 part');
  assert.equal(app.includes('plural(stats.chunks, \'chunk\')'), false, 'no visible "chunks" stat');
});

test('no visible "Chunk " string remains in the two editors', () => {
  assert.equal(clipEditor.indexOf(' - chunk '), -1, 'clip editor footer says part');
  assert.equal(app.indexOf("editorChunkLabel = (i) => 'Chunk '"), -1, 'scope dropdown labels say Part');
});

test('keyboard undo and redo code still exists', () => {
  assert.ok(clipEditor.includes("event.code === 'KeyZ' && event.ctrlKey"), 'Ctrl+Z / Ctrl+Shift+Z undo/redo keyboard path remains');
  assert.ok(clipEditor.includes('undo(cutsRef.current)'), 'undo handler still used by the keyboard');
  assert.ok(clipEditor.includes('redo(cutsRef.current)'), 'redo handler still used by the keyboard');
});
