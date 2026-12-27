import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the Offset slider markup is gone', () => {
  assert.equal(panel.includes('aria-label="Offset seconds"'), false, 'the offset slider must be gone');
  assert.equal(panel.includes('mixer-num-offset'), false, 'the typed offset input class must be gone');
  assert.equal(panel.includes('onOffsetTyped'), false, 'the typed offset handler must be gone');
});

test('the offset is driven by the block drag instead', () => {
  assert.ok(panel.includes('const onSfxBlockDown ='), 'the block drag owns the offset');
  assert.ok(panel.includes('const onSfxBlockUp ='), 'the block up commits the offset');
  assert.ok(panel.includes('const onSfxTrimDoubleClick ='), 'the trim double-click resets the trim');
  assert.equal(panel.includes('applyOffset('), false, 'the old offset setter is gone');
  assert.equal(panel.includes('onMusicPointerDown'), false, 'the old strip drag is gone');
  assert.equal(panel.includes('onMusicDoubleClick'), false, 'the old strip double-click is gone');
  assert.equal(panel.includes('onPointerDown={(event) => { onMusicPointerDown(event); onBoxDown(event); }}'), false, 'the strip must not start a box');
});