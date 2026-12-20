import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the head no longer offers Send to Mixer and the per-row push is the only way', () => {
  assert.equal(clipEditor.includes('Send to Mixer'), false, 'the clip editor has no Send to Mixer text');
  assert.equal(app.includes('Send to Mixer'), false, 'App has no Send to Mixer text');
  assert.equal(panel.includes('Send to Mixer'), false, 'the Mixer has no Send to Mixer text');
  assert.ok(clipEditor.includes('aria-label="Push voice to Mixer lane"'), 'the per-row push keeps its accessible name');
  assert.ok(clipEditor.includes('const pushClip = (segment) =>'), 'the per-row push handler still exists');
  assert.ok(clipEditor.includes('pushClip(segment)'), 'the per-row button still calls the push handler');
  assert.equal(clipEditor.includes('sendToMixer'), false, 'the removed head handler has zero uses in ClipEditor.jsx');
  assert.equal(app.includes('sendToMixer'), false, 'the removed head handler has zero uses in App.jsx');
  assert.equal(clipEditor.includes('onSendToMixer'), false, 'the removed head prop is gone from ClipEditor.jsx');
  assert.equal(app.includes('onSendToMixer'), false, 'the removed head prop is gone from App.jsx');
});