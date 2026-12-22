import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const clip = read('src/ClipEditor.jsx');
const mixer = read('src/MixerPanel.jsx');
const app = read('src/App.jsx');
const chunkStrip = read('src/ChunkStrip.jsx');

const srcFiles = readdirSync(new URL('../src/', import.meta.url)).filter((f) => /\.(js|jsx)$/.test(f));
const allSrc = srcFiles.map((f) => read('src/' + f)).join('\n');

test('the clip editor shows the part buttons at the bottom left and no scope dropdown', () => {
  assert.ok(clip.includes('scopeParts'), 'the clip editor takes the part list');
  assert.ok(app.includes('scopeParts={editorParts} partTotal={editorPartTotal}'), 'the Clip editor gets the full part total');
  assert.ok(clip.includes('<ChunkStrip options={scopeParts} value={scopeValue} onSelect={onScopeChange} label="Voice parts" />'), 'the clip editor uses the part buttons');
  assert.ok(clip.includes('clip-scope-row'), 'the part row is a bottom bar');
  assert.ok(!clip.includes('aria-label="Audio to edit"'), 'the old scope dropdown is gone');
  assert.ok(!clip.includes('clip-transport'), 'the empty transport row is gone');
});

test('the Mixer shows the part buttons at the bottom and has no dropdown', () => {
  assert.ok(mixer.includes('<div className="mixer-part-row">'), 'the part row is a bottom bar');
  assert.ok(mixer.includes('<ChunkStrip options={scopeOptions} value={scope} onSelect={handleScopeChange} label="Voice parts" />'), 'the Mixer uses the part buttons');
  assert.ok(!mixer.includes('editor-scope-select'), 'the Mixer dropdown is gone');
  assert.ok(!mixer.includes('onSelect={onScopeChange}'), 'the old scope handler is gone');
});

test('the Script panel renders the part row and all three places use the component', () => {
  assert.ok(app.includes('<ChunkStrip options={stripOptions}'), 'the Script panel renders the part row');
  assert.ok(chunkStrip.includes('options'), 'the component has the scope path');
});

test('no scope dropdown survives in the source', () => {
  assert.ok(!allSrc.includes('editor-scope-select'), 'no editor-scope-select left');
  assert.ok(!allSrc.includes('aria-label="Audio to edit"'), 'no Audio to edit dropdown left');
});