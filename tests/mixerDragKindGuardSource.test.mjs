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

test('lane move returns unless drag kind is block, before any offset maths', () => {
  const move = sliceBetween('const onMusicPointerMove =', 'const onMusicPointerUp =');
  const guard = move.indexOf("drag.kind !== 'block'");
  assert.ok(guard !== -1, 'onMusicPointerMove must check kind block');
  assert.ok(guard < move.indexOf('edgeCropMove('), 'kind check must come before edgeCropMove');
});

test('lane up returns unless drag kind is block, before any offset write', () => {
  const up = sliceBetween('const onMusicPointerUp =', 'const onMusicDoubleClick =');
  const guard = up.indexOf("drag.kind !== 'block'");
  assert.ok(guard !== -1, 'onMusicPointerUp must check kind block');
  assert.ok(guard < up.indexOf('commitMusicClip('), 'kind check must come before commitMusicClip');
});

test('every drag object in fade, trim and block down handlers has a kind', () => {
  const fadeDown = sliceBetween('const onFadeHandleDown =', 'const onFadeHandleMove =');
  assert.ok(fadeDown.includes("kind: 'fade'"), 'fade drag must carry kind fade');
  const trimDown = sliceGestures('const onTrimHandleDown =', 'const onTrimHandleMove =');
  assert.ok(trimDown.includes("kind: 'trim'"), 'trim drag must carry kind trim');
  const blockDown = sliceBetween('const onMusicPointerDown =', 'const onMusicPointerMove =');
  assert.ok(blockDown.includes("kind: 'block'"), 'block drag must carry kind block');
});

test('fade up resets dragOffset', () => {
  const up = sliceBetween('const onFadeHandleUp =', 'const onFadeHandleCancel =');
  assert.ok(up.includes('setDragOffset(null)'), 'onFadeHandleUp must reset dragOffset');
});

test('fade cancel path exists, resets dragOffset and never commits', () => {
  const cancel = sliceBetween('const onFadeHandleCancel =', 'const onFadeHandleDoubleClick =');
  assert.ok(cancel.includes('setDragOffset(null)'), 'fade cancel must reset dragOffset');
  assert.ok(cancel.includes('setFadePreview(null)'), 'fade cancel must clear the preview');
  assert.equal(cancel.includes('commitMusicClip'), false, 'fade cancel must not commit');
  assert.ok(panel.includes('onPointerCancel={onFadeHandleCancel}'), 'fade handles must wire pointercancel');
  assert.ok(panel.includes('onLostPointerCapture={onFadeHandleCancel}'), 'fade handles must wire lostpointercapture');
});

test('trim cancel path resets and never commits', () => {
  const cancel = sliceGestures('const onTrimHandleCancel =', 'return { onTrimHandleDown');
  assert.ok(cancel.includes('setDragOffset(null)'), 'trim cancel must reset dragOffset');
  assert.equal(cancel.includes('commitMusicClip'), false, 'trim cancel must not commit');
});

test('fade and trim down handlers no longer measure from box.parentElement', () => {
  const fadeDown = sliceBetween('const onFadeHandleDown =', 'const onFadeHandleMove =');
  assert.equal(fadeDown.includes('box.parentElement'), false, 'fade down must not use box.parentElement');
  const trimDown = sliceGestures('const onTrimHandleDown =', 'const onTrimHandleMove =');
  assert.equal(trimDown.includes('box.parentElement'), false, 'trim down must not use box.parentElement');
  assert.equal(panel.includes('box.parentElement'), false, 'no box.parentElement may remain in MixerPanel');
});

test('fade and trim down handlers use the lane width ref', () => {
  const fadeDown = sliceBetween('const onFadeHandleDown =', 'const onFadeHandleMove =');
  assert.ok(fadeDown.includes('musicLaneRef.current'), 'fade down must read musicLaneRef');
  assert.ok(fadeDown.includes('pxPerSec(rect.width)'), 'fade down must compute pxPerSec from the lane');
  const trimDown = sliceGestures('const onTrimHandleDown =', 'const onTrimHandleMove =');
  assert.ok(trimDown.includes('musicLaneRef.current'), 'trim down must read musicLaneRef');
  assert.ok(trimDown.includes('pxPerSec(rect.width)'), 'trim down must compute pxPerSec from the lane');
  assert.ok(panel.includes('ref={musicLaneRef}'), 'the music lane element must carry musicLaneRef');
});

test('touch-action none is on the music block, trim handles and fade handles', () => {
  const block = css.split('\n').find((l) => l.includes('.mixer-music-block {'));
  assert.ok(block && block.includes('touch-action: none'), 'music block must have touch-action none');
  const trim = css.split('\n').find((l) => l.includes('.mixer-trim-handle {'));
  assert.ok(trim && trim.includes('touch-action: none'), 'trim handles must have touch-action none');
  const fade = css.split('\n').find((l) => l.includes('.mixer-fade-handle {'));
  assert.ok(fade && fade.includes('touch-action: none'), 'fade handles must have touch-action none');
});
