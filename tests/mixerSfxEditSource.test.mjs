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

test('sfx pxPerSec is read once from the lane at pointerdown, never in a move handler', () => {
  assert.ok(body('sfxLanePxPerSec').includes('sfxLaneRef.current'));
  assert.ok(body('sfxLanePxPerSec').includes('lane.getBoundingClientRect()'));
  assert.ok(body('sfxLanePxPerSec').includes('pxPerSec(rect.width)'));
  for (const name of ['onSfxBlockDown', 'onSfxTrimDown', 'onSfxFadeDown']) {
    assert.ok(body(name).includes('sfxLanePxPerSec('), name + ' measures from the lane');
    assert.ok(body(name).includes('setPointerCapture(event.pointerId)'), name + ' captures the pointer');
    assert.ok(body(name).includes('kind:'), name + ' stamps a drag kind');
  }
  for (const name of ['onSfxBlockMove', 'onSfxTrimMove', 'onSfxFadeMove']) {
    assert.equal(body(name).includes('getBoundingClientRect'), false, name + ' must not measure on move');
    assert.equal(body(name).includes('parentElement'), false, name + ' must not walk parents');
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

test('commits go through commitSfx with exactly one history push', () => {
  const commit = body('commitSfx');
  assert.equal((commit.match(/push\(/g) || []).length, 1, 'commitSfx pushes history exactly once');
  assert.ok(commit.includes('push(historyRef.current, mixerPresent(undefined, records))'));
  assert.ok(commit.includes('sfxToPresent(nextRecords)'));
  assert.ok(panel.includes('commitSfxRecord(drag.id'));
});

test('there is no per-clip volume slider; the lane master slider is the only SFX volume control', () => {
  assert.equal(panel.includes('aria-label="Effect volume"'), false, 'the per-clip Effect volume slider must be gone');
  assert.equal(panel.includes('title="Effect volume"'), false);
  assert.equal(panel.includes('max="2"'), false);
  assert.equal(panel.includes('commitSfxGain'), false, 'the per-clip gain commit must be gone');
  assert.equal(panel.includes('sfxGainNow'), false);
  assert.ok(panel.includes('aria-label="SFX volume"'));
  assert.ok(panel.includes('pill-slider mixer-volume'), 'the SFX master slider uses the shared wrapper');
});

test('there is no SFX loop control; neither a per-clip nor a lane Loop button exists', () => {
  assert.equal(panel.includes('title="Loop the effect"'), false, 'the duplicate per-clip Loop icon must be gone');
  assert.equal(panel.includes('sfxSelected.loop'), false);
  assert.equal(panel.includes('const sfxSelected ='), false, 'the now-unused selected record lookup must be gone');
  assert.equal(panel.includes('title="Loop the effects until the end of the voice"'), false, 'the lane Loop button must be gone');
  assert.equal(panel.includes('sfxLoopAll'), false, 'the lane loop state must be gone');
  assert.equal(panel.includes('aria-pressed={Boolean(sfxLoopAll)}'), false, 'the lane loop aria-pressed must be gone');
  assert.equal(panel.includes('loop: record.loop || sfxLoopAll'), false, 'the lane loop OR must be gone');
  assert.ok(panel.includes('loop: record.loop'), 'each SFX clip keeps only its own loop flag');
});

test('row-limit refusal uses the status bar only, not the SFX lane warning', () => {
  const message = 'Only 2 effect rows fit. Move it to a free place.';
  assert.equal(panel.includes("setSfxWarning('" + message + "')"), false, 'the lane warning must be gone');
  assert.ok(panel.includes("showStatus('" + message + "', true)"), 'the status bar gets the exact message');
});

test('the offset write is guarded against NaN', () => {
  assert.ok(body('onSfxBlockMove').includes('Number.isFinite(raw)'));
  assert.ok(body('onSfxBlockUp').includes('Number.isFinite(raw)'));
});

test('block geometry follows the preview record during a drag', () => {
  assert.ok(panel.includes('const eff = sfxRecordNow(record);'));
  assert.ok(panel.includes('getSfxBlock(eff)'));
  assert.ok(panel.includes('{ id: drag.id, offsetSec:'));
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
