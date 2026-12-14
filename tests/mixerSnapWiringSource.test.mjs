import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const sliceBetween = (start, end) => {
  const a = panel.indexOf(start);
  const b = panel.indexOf(end, a + start.length);
  assert.ok(a !== -1, `missing ${start}`);
  assert.ok(b !== -1, `missing ${end}`);
  return panel.slice(a, b);
};

const sliceGestures = (start, end) => {
  const a = gestures.indexOf(start);
  const b = gestures.indexOf(end, a + start.length);
  assert.ok(a !== -1, `missing ${start}`);
  assert.ok(b !== -1, `missing ${end}`);
  return gestures.slice(a, b);
};

test('mixSnap is imported with SNAP_PX and snapSeconds', () => {
  assert.match(gestures, /import \{ SNAP_PX, snapSeconds \} from '\.\/mixSnap\.js'/);
  assert.equal(panel.includes("from './mixSnap.js'"), false, 'the panel no longer imports mixSnap (moved to mixerGestures.js)');
});

test('block move reads ctrlKey, calls snapSeconds via edgeCropMove and uses SNAP_PX over the lane width', () => {
  const move = sliceGestures('const onMusicPointerMove =', 'const onMusicPointerUp =');
  assert.ok(move.includes('event.ctrlKey'), 'block move must read ctrlKey');
  assert.ok(move.includes('snapSeconds('), 'block move must call snapSeconds for edge snapping');
  assert.ok(move.includes('SNAP_PX / drag.pxPerSec0'), 'block threshold must use SNAP_PX and the lane width');
  assert.ok(move.includes('edgeCropMove({'), 'block move must use edgeCropMove for drag-out crop');
  assert.ok(move.indexOf('edgeCropMove({') < move.indexOf('drag.pending = {'), 'the crop is computed before the preview is stored');
  const flushAt = gestures.indexOf('const flushMusicDrag');
  assert.ok(flushAt > -1, 'the animation-frame flush must exist in createBlockDrag');
  assert.ok(gestures.slice(flushAt, flushAt + 400).includes('setDragOffset(pending.dragOffset)'), 'the readout is applied from the cropped pending');
});

test('trim move reads ctrlKey, snaps left edge to 0 and right edge to durationSec', () => {
  const move = sliceGestures('const onTrimHandleMove =', 'const onTrimHandleUp =');
  assert.ok(move.includes('event.ctrlKey'), 'trim move must read ctrlKey');
  assert.match(move, /snapSeconds\(edgeSec, \[0\], thresholdSec\)/, 'left trim must snap its edge to 0');
  assert.match(move, /snapSeconds\(edgeSec, \[durationSec\], thresholdSec\)/, 'right trim must snap its edge to durationSec');
  assert.ok(move.includes('SNAP_PX / snap.pxPerSec0'), 'trim threshold must use SNAP_PX and the lane width');
});

test('trim down stores the lane width in the snapshot', () => {
  const down = sliceGestures('const onTrimHandleDown =', 'const onTrimHandleMove =');
  assert.ok(down.includes('lanePx: rect.width'), 'trim snapshot must carry the lane width');
});

test('no snap call appears in any pointerup handler', () => {
  const upBlock = sliceGestures('const onMusicPointerUp =', 'const onMusicPointerCancel =');
  assert.equal(upBlock.includes('snapSeconds('), false, 'block up must not call snapSeconds');
  assert.equal(upBlock.includes('snapClipOffset('), false, 'block up must not call snapClipOffset');
  const upTrim = sliceGestures('const onTrimHandleUp =', 'const onTrimHandleCancel =');
  assert.equal(upTrim.includes('snapSeconds('), false, 'trim up must not call snapSeconds');
  assert.equal(upTrim.includes('snapClipOffset('), false, 'trim up must not call snapClipOffset');
  const upFade = sliceGestures('const onFadeHandleUp =', 'const onFadeHandleCancel =');
  assert.equal(upFade.includes('snapSeconds('), false, 'fade up must not call snapSeconds');
  assert.equal(upFade.includes('snapClipOffset('), false, 'fade up must not call snapClipOffset');
});

test('the snapping class is removed on up and cancel paths', () => {
  const upBlock = sliceGestures('const onMusicPointerUp =', 'const onMusicPointerCancel =');
  assert.ok(upBlock.includes('setSnapping(false)'), 'block up must clear snapping');
  const cancelBlock = sliceGestures('const onMusicPointerCancel =', 'return { onMusicPointerDown');
  assert.ok(cancelBlock.includes('setSnapping(false)'), 'block cancel must clear snapping');
  const upTrim = sliceGestures('const onTrimHandleUp =', 'const onTrimHandleCancel =');
  assert.ok(upTrim.includes('setSnapping(false)'), 'trim up must clear snapping');
  assert.ok(panel.includes("' mixer-snapping'"), 'the lane class must include mixer-snapping while active');
});

test('the mixer-snapping CSS rule has an outline and no colour literal', () => {
  const match = css.match(/\.mixer-snapping \{([^}]*)\}/);
  assert.ok(match, 'a .mixer-snapping rule must exist');
  const rule = match[1];
  assert.ok(rule.includes('outline:'), 'snapping rule must set an outline');
  assert.ok(rule.includes('var(--accent)'), 'snapping outline must use the accent variable');
  assert.equal(rule.includes('#'), false, 'snapping rule must not contain a hex colour literal');
  assert.equal(rule.includes('rgb'), false, 'snapping rule must not contain an rgb colour literal');
});
