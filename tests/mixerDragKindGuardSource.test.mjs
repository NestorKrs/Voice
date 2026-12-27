import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = panel;
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const sliceGestures = (start, end) => {
  const a = gestures.indexOf(start);
  const b = gestures.indexOf(end, a + start.length);
  assert.ok(a !== -1, `missing ${start}`);
  assert.ok(b !== -1, `missing ${end}`);
  return gestures.slice(a, b);
};

test('lane move returns unless drag kind is block, before any offset maths', () => {
  const move = sliceGestures('const onSfxBlockMove =', 'const onSfxBlockUp =');
  const guard = move.indexOf("drag.kind !== 'block'");
  assert.ok(guard !== -1, 'onSfxBlockMove must check kind block');
  assert.ok(guard < move.indexOf('edgeCropMove('), 'kind check must come before edgeCropMove');
});

test('lane up returns unless drag kind is block, before any offset write', () => {
  const up = sliceGestures('const onSfxBlockUp =', 'const onSfxBlockCancel =');
  const guard = up.indexOf("drag.kind !== 'block'");
  assert.ok(guard !== -1, 'onSfxBlockUp must check kind block');
  assert.ok(guard < up.indexOf('commitClipRecord('), 'kind check must come before commitClipRecord');
});

test('every drag object in fade, trim and block down handlers has a kind', () => {
  const fadeDown = sliceGestures('const onSfxFadeDown =', 'const onSfxFadeMove =');
  assert.ok(fadeDown.includes("kind: side === 'in' ? 'fade-in' : 'fade-out'"), 'fade drag must carry a fade kind');
  const trimDown = sliceGestures('const onSfxTrimDown =', 'const onSfxTrimMove =');
  assert.ok(trimDown.includes("kind: side === 'left' ? 'trim-start' : 'trim-end'"), 'trim drag must carry a trim kind');
  const blockDown = sliceGestures('const onSfxBlockDown =', 'const onSfxBlockMove =');
  assert.ok(blockDown.includes("kind: 'block'"), 'block drag must carry kind block');
});

test('fade up resets the drag state', () => {
  const up = sliceGestures('const onSfxFadeUp =', 'const onSfxFadeCancel =');
  assert.ok(up.includes('sfxDragRef.current = null'), 'onSfxFadeUp must reset the drag ref');
  assert.ok(up.includes('setSfxPreview(null)'), 'onSfxFadeUp must clear the preview');
});

test('fade cancel path exists, resets the drag state and never commits', () => {
  const cancel = sliceGestures('const onSfxFadeCancel =', 'const onSfxFadeDoubleClick =');
  assert.ok(cancel.includes('sfxDragRef.current = null'), 'fade cancel must reset the drag ref');
  assert.ok(cancel.includes('setSfxPreview(null)'), 'fade cancel must clear the preview');
  assert.equal(cancel.includes('commitClipRecord'), false, 'fade cancel must not commit');
  assert.ok(panel.includes('onPointerCancel={onSfxFadeCancel}'), 'fade handles must wire pointercancel');
  assert.ok(panel.includes('onLostPointerCapture={onSfxFadeCancel}'), 'fade handles must wire lostpointercapture');
});

test('trim cancel path resets and never commits', () => {
  const cancel = sliceGestures('const onSfxTrimCancel =', 'const onSfxTrimDoubleClick =');
  assert.ok(cancel.includes('sfxDragRef.current = null'), 'trim cancel must reset the drag ref');
  assert.equal(cancel.includes('commitClipRecord'), false, 'trim cancel must not commit');
});

test('fade and trim down handlers no longer measure from box.parentElement', () => {
  const fadeDown = sliceGestures('const onSfxFadeDown =', 'const onSfxFadeMove =');
  assert.equal(fadeDown.includes('box.parentElement'), false, 'fade down must not use box.parentElement');
  const trimDown = sliceGestures('const onSfxTrimDown =', 'const onSfxTrimMove =');
  assert.equal(trimDown.includes('box.parentElement'), false, 'trim down must not use box.parentElement');
  assert.equal(panel.includes('box.parentElement'), false, 'no box.parentElement may remain in MixerPanel');
});

test('fade and trim down handlers use the lane width at pointerdown', () => {
  const fadeDown = sliceGestures('const onSfxFadeDown =', 'const onSfxFadeMove =');
  assert.ok(fadeDown.includes('lanePxPerSec(lane)'), 'fade down must read the lane width');
  assert.ok(fadeDown.includes('pxPerSec0'), 'fade down must store the px per second');
  const trimDown = sliceGestures('const onSfxTrimDown =', 'const onSfxTrimMove =');
  assert.ok(trimDown.includes('lanePxPerSec(lane)'), 'trim down must read the lane width');
  assert.ok(trimDown.includes('pxPerSec0'), 'trim down must store the px per second');
  assert.ok(panel.includes('trackLaneRefs.current.set(track.track, el)'), 'the lane element must be in the lane map');
});

test('touch-action none is on the sfx block, trim handles and fade handles', () => {
  const block = css.split('\n').find((l) => l.includes('.mixer-sfx-block {'));
  assert.ok(block && block.includes('touch-action: none'), 'sfx block must have touch-action none');
  const trim = css.split('\n').find((l) => l.includes('.mixer-trim-handle {'));
  assert.ok(trim && trim.includes('touch-action: none'), 'trim handles must have touch-action none');
  const fade = css.split('\n').find((l) => l.includes('.mixer-fade-handle {'));
  assert.ok(fade && fade.includes('touch-action: none'), 'fade handles must have touch-action none');
});