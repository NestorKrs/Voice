import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('capture handler checks button === 1 and calls preventDefault and stopPropagation', () => {
  assert.ok(panel.includes('if (event.button !== 1) return;'), 'must check button === 1');
  assert.ok(panel.includes('event.preventDefault();'), 'must call preventDefault');
  assert.ok(panel.includes('event.stopPropagation();'), 'must call stopPropagation');
});

test('midPanRef is separate from dragRef and sfxDragRef', () => {
  assert.ok(panel.includes('const midPanRef = useRef(null);'), 'midPanRef must be declared');
  assert.ok(panel.includes('const dragRef = useRef(null);'), 'dragRef must exist');
  assert.ok(panel.includes('const sfxDragRef = useRef(null);'), 'sfxDragRef must exist');
  // They are separate refs
  assert.notEqual(panel.indexOf('midPanRef'), panel.indexOf('dragRef'));
  assert.notEqual(panel.indexOf('midPanRef'), panel.indexOf('sfxDragRef'));
});

test('up and cancel both clear midPanRef', () => {
  const up = panel.slice(panel.indexOf('const onMidPanUp ='), panel.indexOf('const onMidPanCancel ='));
  assert.ok(up.includes('midPanRef.current = null;'), 'up must clear midPanRef');
  const cancel = panel.slice(panel.indexOf('const onMidPanCancel ='), panel.indexOf('const onMidMouseDown ='));
  assert.ok(cancel.includes('midPanRef.current = null;'), 'cancel must clear midPanRef');
});

test('pan uses setMixView with a snapshot', () => {
  const move = panel.slice(panel.indexOf('const onMidPanMove ='), panel.indexOf('const onMidPanUp ='));
  assert.ok(move.includes('panByPixels(pan.view, mixSamples, -dx, pan.width)'), 'must use panByPixels with snapshot view');
  assert.ok(move.includes('setMixView('), 'must call setMixView');
});

test('onMouseDown and onAuxClick prevent default for button 1', () => {
  assert.ok(panel.includes('if (event.button === 1) event.preventDefault();'), 'must prevent default for button 1');
  // Check both handlers exist
  assert.ok(panel.includes('const onMidMouseDown ='), 'onMidMouseDown must exist');
  assert.ok(panel.includes('const onMidAuxClick ='), 'onMidAuxClick must exist');
});

test('CSS has the grabbing cursor rule once', () => {
  const matches = css.match(/\.mixer-panning \{ cursor: grabbing; \}/g);
  assert.ok(matches && matches.length === 1, 'mixer-panning cursor: grabbing rule must exist exactly once');
});

test('capture handler on lanes wrap with onPointerDownCapture', () => {
  assert.ok(panel.includes('onPointerDownCapture={onMidPanDown}'), 'lanes wrap must have onPointerDownCapture');
  assert.ok(panel.includes('onPointerMove={onMidPanMove}'), 'lanes wrap must have onPointerMove');
  assert.ok(panel.includes('onPointerUp={onMidPanUp}'), 'lanes wrap must have onPointerUp');
  assert.ok(panel.includes('onPointerCancel={onMidPanCancel}'), 'lanes wrap must have onPointerCancel');
  assert.ok(panel.includes('onMouseDown={onMidMouseDown}'), 'lanes wrap must have onMouseDown');
  assert.ok(panel.includes('onAuxClick={onMidAuxClick}'), 'lanes wrap must have onAuxClick');
});

test('midPanRef is separate ref, not shared with dragRef or sfxDragRef', () => {
  // Check that midPanRef is used in midPan handlers, not dragRef
  const midDown = panel.slice(panel.indexOf('const onMidPanDown ='), panel.indexOf('const onMidPanMove ='));
  assert.ok(midDown.includes('midPanRef.current'), 'midPanDown must use midPanRef');
  assert.equal(midDown.includes('dragRef.current'), false, 'midPanDown must not use dragRef');
  assert.equal(midDown.includes('sfxDragRef.current'), false, 'midPanDown must not use sfxDragRef');

  const midMove = panel.slice(panel.indexOf('const onMidPanMove ='), panel.indexOf('const onMidPanUp ='));
  assert.ok(midMove.includes('midPanRef.current'), 'midPanMove must use midPanRef');

  const midUp = panel.slice(panel.indexOf('const onMidPanUp ='), panel.indexOf('const onMidPanCancel ='));
  assert.ok(midUp.includes('midPanRef.current = null;'), 'midPanUp must clear midPanRef');
});