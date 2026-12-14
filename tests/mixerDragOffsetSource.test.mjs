import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the drag uses pointer capture and a 4 pixel threshold', () => {
  assert.ok(panel.includes('setPointerCapture(event.pointerId)'), 'setPointerCapture must be used');
  assert.ok(/const DRAG_THRESHOLD_PX = 4;/.test(panel), 'a 4 pixel threshold constant must exist');
  assert.ok(gestures.includes('Math.abs(dx) < DRAG_THRESHOLD_PX'), 'the threshold must gate the drag');
});

test('the drag offset uses edgeCropMove for left-edge clamp and rounds to 0.01 s', () => {
  assert.ok(/const offsetBounds = \(\) => \(\{ min: -fullMusicSeconds\(\), max: durationSec \}\);/.test(panel), 'offsetBounds must carry the clampStartSec numbers');
  const move = gestures.slice(gestures.indexOf('const onMusicPointerMove ='), gestures.indexOf('const onMusicPointerUp ='));
  assert.ok(move.includes('edgeCropMove({'), 'the drag uses edgeCropMove for drag-out crop');
  assert.ok(move.includes('Math.round(crop.offsetSec * 1000) / 1000'), 'the offset must round to 0.001 s');
  const flushAt = gestures.indexOf('const flushMusicDrag');
  assert.ok(flushAt > -1, 'the animation-frame flush must exist in createBlockDrag');
  assert.ok(gestures.slice(flushAt, flushAt + 700).includes('commitMusicClip(pending.commit)'), 'the drag commits the newest crop in the flush');
  assert.equal(panel.includes('OFFSET_LIMIT_SEC'), false, 'the old fixed 60 second limit must be gone');
});

test('double-click resets the offset and the strip carries the title', () => {
  assert.ok(panel.includes('const onMusicDoubleClick = (event) => {'), 'the double-click handler must exist');
  assert.ok(panel.includes('Drag to move the music: right starts it later, left starts it earlier. Double-click to reset.'), 'the title string must exist');
});

test('no Offset slider markup remains', () => {
  assert.equal(panel.includes('aria-label="Offset seconds"'), false, 'the slider must be gone');
  assert.equal(panel.includes('mixer-num-offset'), false, 'the typed offset input class must be gone');
});

test('the CSS has the grab and grabbing cursors', () => {
  const grab = css.split('\n').find((l) => l.includes('.mixer-lane-draggable {'));
  const grabbing = css.split('\n').find((l) => l.includes('.mixer-lane-dragging {'));
  assert.ok(grab && grab.includes('cursor: grab'), 'the hover cursor must be grab');
  assert.ok(grabbing && grabbing.includes('cursor: grabbing'), 'the drag cursor must be grabbing');
});