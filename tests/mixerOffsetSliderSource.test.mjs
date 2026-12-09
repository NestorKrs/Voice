import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the Offset slider markup is gone', () => {
  assert.equal(panel.includes('aria-label="Offset seconds"'), false, 'the offset slider must be gone');
  assert.equal(panel.includes('mixer-num-offset'), false, 'the typed offset input class must be gone');
  assert.equal(panel.includes('onOffsetTyped'), false, 'the typed offset handler must be gone');
});

test('the offset is driven by the music strip drag instead', () => {
  assert.ok(panel.includes('onPointerDown={(event) => { onMusicPointerDown(event); onBoxDown(event); }}'), 'the strip must take pointer events');
  assert.ok(panel.includes('setPointerCapture(event.pointerId)'), 'the drag must capture the pointer');
  assert.ok(panel.includes('onDoubleClick={onMusicDoubleClick}'), 'a double-click must reset the offset');
  assert.ok(panel.includes('applyOffset(0)'), 'the reset must apply offset 0');
});