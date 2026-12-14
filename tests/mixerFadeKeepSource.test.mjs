import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

const sliceBetween = (start, end) => {
  const a = panel.indexOf(start);
  const b = panel.indexOf(end, a + start.length);
  assert.ok(a !== -1, `missing ${start}`);
  assert.ok(b !== -1, `missing ${end}`);
  return panel.slice(a, b);
};

test('the offset commit writes no fade value', () => {
  const apply = sliceBetween('const applyOffset =', '// The drawn music block');
  assert.ok(apply.includes('commitMusicClip({ musicStartSec:'), 'applyOffset must commit only the offset');
  assert.equal(apply.includes('fadeInSec'), false, 'applyOffset must not write fadeInSec');
  assert.equal(apply.includes('fadeOutSec'), false, 'applyOffset must not write fadeOutSec');
});

test('block drag handlers write no fade value', () => {
  const move = gestures.slice(gestures.indexOf('const onMusicPointerMove ='), gestures.indexOf('const onMusicPointerUp ='));
  assert.equal(move.includes('fadeInSec'), false, 'block move must not write fadeInSec');
  assert.equal(move.includes('fadeOutSec'), false, 'block move must not write fadeOutSec');
  // block move previews through flushMusicDrag, which commits the newest crop
  const flushAt = gestures.indexOf('const flushMusicDrag');
  assert.ok(flushAt > -1, 'the animation-frame flush must exist in createBlockDrag');
  assert.ok(gestures.slice(flushAt, flushAt + 700).includes('commitMusicClip(pending.commit)'), 'block move commits the newest crop in the flush');
  assert.ok(move.includes('edgeCropMove({'), 'block move must use edgeCropMove');
  assert.ok(move.includes('musicStartSec'), 'commitMusicClip call must include musicStartSec');
  assert.ok(move.includes('trimStartSec'), 'commitMusicClip call must include trimStartSec');
  const up = gestures.slice(gestures.indexOf('const onMusicPointerUp ='), gestures.indexOf('const onMusicPointerCancel ='));
  assert.equal(up.includes('fadeInSec'), false, 'block up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'block up must not write fadeOutSec');
  // block up commits via commitMusicClip with edgeCropMove
  assert.ok(up.includes('commitMusicClip({'), 'block up must commit via commitMusicClip');
  assert.ok(up.includes('edgeCropMove({'), 'block up must use edgeCropMove');
  assert.ok(up.includes('musicStartSec'), 'commitMusicClip call must include musicStartSec');
  assert.ok(up.includes('trimStartSec'), 'commitMusicClip call must include trimStartSec');
});

test('trim commit writes no fade value', () => {
  const up = gestures.slice(gestures.indexOf('const onTrimHandleUp ='), gestures.indexOf('const onTrimHandleCancel ='));
  assert.equal(up.includes('fadeInSec'), false, 'trim up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'trim up must not write fadeOutSec');
  assert.ok(up.includes('commitMusicClip({ trimStartSec: next.startSec, trimEndSec: next.endSec, musicStartSec: preview.offsetSec })'), 'trim up must commit only trim and offset');
});

test('the ramp reads the block edges, not the lane', () => {
  const block = sliceBetween('const musicBlock =', 'const { onFadeHandleDown');
  assert.ok(block.includes('offsetSec: musicOffsetNow() - viewSec().startSec'), 'the block left edge must come from the clip offset relative to the view');
  assert.ok(block.includes('fadeIn: layout.lengthSec > 0 ? Math.min(fadeIn / layout.lengthSec, 1) * 100 : 0'), 'the fade-in ramp must be a share of the block length');
  assert.ok(panel.includes('x2={fadeInHandlePct}'), 'the fade-in ramp must end at its handle');
  assert.ok(panel.includes('x1={fadeOutHandlePct}'), 'the fade-out ramp must start at its handle');
});
