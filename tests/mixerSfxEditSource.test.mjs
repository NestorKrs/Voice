import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes (old fade-drag bug patterns): measuring handle pxPerSec
// from the block fails the lane-rect / no-getBoundingClientRect-in-move
// tests; a missing drag-kind guard fails the kind tests; not resetting the
// preview on pointerup fails the reset tests below.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const body = (name) => {
  const at = panel.indexOf('const ' + name + ' =');
  assert.ok(at > -1, 'missing handler ' + name);
  const end = panel.indexOf('\n  const ', at + 1);
  return panel.slice(at, end > at ? end : undefined);
};

const MOVES_UPS_CANCELS = [
  'onSfxBlockMove', 'onSfxBlockUp', 'onSfxBlockCancel',
  'onSfxTrimMove', 'onSfxTrimUp', 'onSfxTrimCancel',
  'onSfxFadeMove', 'onSfxFadeUp', 'onSfxFadeCancel',
];

test('sfx drag state is separate from the music drag state', () => {
  assert.ok(panel.includes('const sfxDragRef = useRef(null)'));
  assert.ok(panel.includes('const [sfxPreview, setSfxPreview] = useState(null)'));
  assert.ok(panel.includes('const dragRef = useRef(null)'));
});

test('every sfx move, up and cancel handler compares the drag kind', () => {
  for (const name of MOVES_UPS_CANCELS) {
    assert.ok(body(name).includes('drag.kind !=='), name + ' must guard on drag kind');
    assert.ok(body(name).includes('drag.pointerId !== event.pointerId'), name + ' must guard on pointerId');
  }
});

test('pointerup and pointercancel both reset the sfx preview and drag ref', () => {
  for (const name of ['onSfxBlockUp', 'onSfxBlockCancel', 'onSfxTrimUp', 'onSfxTrimCancel', 'onSfxFadeUp', 'onSfxFadeCancel']) {
    const slice = body(name);
    assert.ok(slice.includes('sfxDragRef.current = null'), name + ' clears the drag ref');
    assert.ok(slice.includes('setSfxPreview(null)'), name + ' clears the preview');
  }
});

test('trim and fade maths call the shared drag helpers', () => {
  const helper = body('sfxTrimPreviewFor');
  assert.ok(helper.includes('trimDragLeft({'));
  assert.ok(helper.includes('trimDragRight({'));
  assert.ok(body('onSfxTrimMove').includes('sfxTrimPreviewFor(drag, dSec)'));
  assert.ok(body('onSfxFadeMove').includes('fadeDrag({'));
});

test('the offset write is guarded against NaN', () => {
  assert.ok(body('onSfxBlockMove').includes('Number.isFinite(raw)'));
  assert.ok(body('onSfxBlockUp').includes('Number.isFinite(raw)'));
});

test('CSS gives the sfx block and handles touch-action none', () => {
  const block = css.split('\n').find((l) => l.includes('.mixer-sfx-block {'));
  assert.ok(block && block.includes('touch-action: none'));
  const trim = css.split('\n').find((l) => l.includes('.mixer-sfx-trim-handle {'));
  assert.ok(trim && trim.includes('touch-action: none'));
  const fade = css.split('\n').find((l) => l.includes('.mixer-sfx-fade-handle {'));
  assert.ok(fade && fade.includes('touch-action: none'));
  assert.ok(fade.includes('width: 10px'));
});