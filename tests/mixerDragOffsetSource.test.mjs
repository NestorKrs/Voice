import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the drag uses pointer capture and a 4 pixel threshold', () => {
  assert.ok(panel.includes('setPointerCapture(event.pointerId)'), 'setPointerCapture must be used');
  assert.ok(/const DRAG_THRESHOLD_PX = 4;/.test(panel), 'a 4 pixel threshold constant must exist');
  assert.ok(panel.includes('Math.abs(dx) < DRAG_THRESHOLD_PX'), 'the threshold must gate the drag');
  assert.equal(gestures.includes('createTrimDrag'), false, 'the trim drag factory was never extracted');
});

test('the drag offset uses edgeCropMove for left-edge clamp and the up handler commits', () => {
  const move = panel.slice(panel.indexOf('const onSfxBlockMove'), panel.indexOf('const onSfxBlockUp'));
  assert.ok(move.includes('edgeCropMove({'), 'the block move uses edgeCropMove for drag-out crop');
  assert.equal(panel.includes('OFFSET_LIMIT_SEC'), false, 'the old fixed 60 second limit must be gone');
  const up = panel.slice(panel.indexOf('const onSfxBlockUp'), panel.indexOf('const onSfxBlockCancel'));
  assert.ok(up.includes('commitClipRecord('), 'the block up commits the newest crop');
  assert.ok(up.includes('edgeCropMove('), 'the block up uses edgeCropMove');
  assert.ok(up.includes('trimStartSec') && up.includes('offsetSec'), 'the commit carries trim and offset');
});

test('double-click resets the trim and the clip carries the name title', () => {
  assert.ok(panel.includes('const onSfxTrimDoubleClick ='), 'the trim double-click handler must exist');
  const dbl = panel.slice(panel.indexOf('const onSfxTrimDoubleClick'), panel.indexOf('const onSfxFadeDown'));
  assert.ok(dbl.includes('commitClipRecord('), 'the double-click commits the reset trim');
  assert.ok(panel.includes('title={record.name}'), 'the clip carries the record name title');
  assert.equal(panel.includes('Move music'), false, 'the old music drag title is gone');
});

test('no Offset slider markup remains', () => {
  assert.equal(panel.includes('aria-label="Offset seconds"'), false, 'the slider must be gone');
  assert.equal(panel.includes('mixer-num-offset'), false, 'the typed offset input class must be gone');
});

test('the CSS has the grab and grabbing cursors', () => {
  const dragging = css.split('\n').find((l) => l.includes('.mixer-lane-dragging {'));
  assert.ok(dragging && dragging.includes('cursor: grabbing'), 'the drag cursor must be grabbing');
  assert.ok(css.includes('.mixer-sfx-block {') && css.includes('cursor: pointer'), 'the clip hover cursor must be pointer');
  assert.ok(css.includes('.grip:active {') && css.includes('cursor: grabbing'), 'the grip uses grabbing while active');
});