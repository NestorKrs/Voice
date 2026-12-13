import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('clicking the only selected SFX block deselects it, clicking another selects it', () => {
  const at = panel.indexOf('setSfxSelectedIds((current) => current.length === 1 && current[0] === record.id ? [] : [record.id])');
  assert.ok(at > -1, 'the block click toggles a single selection');
  assert.ok(panel.slice(at, at + 220).includes('setMusicSelected(false)'), 'clears the music selection too');
});

test('shift-scrub does not start on an SFX or music block', () => {
  const at = panel.indexOf('const isScrubTarget = (target) => {');
  assert.ok(at > -1, 'isScrubTarget exists');
  const body = panel.slice(at, panel.indexOf('const hasActiveMixerDrag', at));
  assert.ok(body.includes('.mixer-sfx-block, .mixer-music-block'), 'blocks are not scrub targets');
});

test('starting a scrub cancels the document box gesture', () => {
  const at = panel.indexOf('const onLanesPointerDownCapture = (event) => {');
  assert.ok(at > -1, 'scrub capture exists');
  const body = panel.slice(at, panel.indexOf('const onLanesPointerMove', at));
  assert.ok(body.includes('boxCancelRef.current?.()'), 'the box gesture is cancelled before the scrub');
  assert.ok(panel.includes('const cancelBox = () => {'), 'cancelBox exists');
  assert.ok(panel.includes('boxCancelRef.current = cancelBox;'), 'cancelBox is exposed');
});

test('cancelBox clears the marquee before its no-gesture early return', () => {
  const at = panel.indexOf('const cancelBox = () => {');
  assert.ok(at > -1, 'cancelBox exists');
  const end = panel.indexOf('boxCancelRef.current = cancelBox;', at);
  assert.ok(end > at, 'the cancelBox body is bounded before it is exposed');
  const body = panel.slice(at, end);
  const clearAt = body.indexOf('setBoxRect(null)');
  const returnAt = body.indexOf('if (!boxGestureRef.current) return;');
  assert.ok(clearAt > -1, 'cancelBox clears the marquee with setBoxRect(null)');
  assert.ok(returnAt > -1, 'cancelBox keeps its no-gesture early return');
  assert.ok(clearAt < returnAt, 'the marquee clear runs before the early return, so it also runs when there is no gesture');
});