import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports the trim helpers it uses and mixDrag', () => {
  assert.match(panel, /import \{ clampTrim, MIN_TRIM_SECONDS \} from '\.\/mixTrim\.js'/);
  assert.match(panel, /import \{ pxToSec, trimDragLeft, trimDragRight, fadeDrag \} from '\.\/mixDrag\.js'/);
  assert.equal(panel.includes('sliceTrim('), false, 'sliceTrim is not used by the panel');
  assert.equal(panel.includes('trimmedSeconds('), false, 'trimmedSeconds is not used by the panel');
});

test('getMixMusic is gone; the music is a track-1 clip built from the loaded buffer', () => {
  assert.equal((panel.match(/const getMixMusic = /g) || []).length, 0, 'getMixMusic must be gone');
  assert.ok(panel.includes('buildClipItems()'), 'buildClipItems builds the clips');
  assert.ok(panel.includes('fullSec: music.seconds'), 'the music clip carries the loaded buffer length');
  assert.ok(panel.includes('trimStartSec: trim.startSec'), 'the music clip carries the trim');
  assert.match(panel, /engine\.load\(\{\s*voice:/, 'the engine loads the voice only');
});

test('the full music buffer is never handed to the engine', () => {
  assert.equal(panel.includes('music: musicRef.current'), false, 'the full buffer must not reach the engine');
});

test('the engine reload effect does not depend on the redraw tick', () => {
  assert.match(panel, /\}, \[voiceInfo, musicInfo\]\);/);
  assert.equal((panel.match(/\[voiceInfo, musicInfo, redraw\]/g) || []).length, 0, 'redraw must not restart the engine');
});

test('the handles use pointer capture', () => {
  assert.ok((panel.match(/setPointerCapture/g) || []).length >= 2, 'the handles must capture the pointer');
  assert.ok((gestures.match(/setPointerCapture/g) || []).length >= 1, 'the trim drag must capture the pointer');
});

test('the left drag changes both the trim start and the offset via trimDragLeft', () => {
  const at = gestures.indexOf('const onTrimHandleMove');
  const body = gestures.slice(at, gestures.indexOf('const onTrimHandleUp'));
  assert.match(body, /snap\.side === 'left'/);
  assert.match(body, /trimDragLeft/);
  assert.match(body, /setTrimPreview/);
  // No direct clampMusicOffset call in move handler; trimDragLeft handles it
  assert.equal(body.includes('clampMusicOffset'), false, 'move handler must not call clampMusicOffset directly');
});

test('the trim commit happens in the pointer up handler, not in pointermove', () => {
  const moveAt = gestures.indexOf('const onTrimHandleMove');
  const moveBody = gestures.slice(moveAt, gestures.indexOf('const onTrimHandleUp'));
  assert.equal(moveBody.includes('setMusicTrim('), false, 'pointermove must not commit the trim');
  const upAt = gestures.indexOf('const onTrimHandleUp');
  const upBody = gestures.slice(upAt, gestures.indexOf('const onTrimHandleCancel'));
  // Commit uses preview.offsetSec from trimDragLeft/trimDragRight
  assert.match(upBody, /commitMusicClip\(\{ trimStartSec: next\.startSec, trimEndSec: next\.endSec, musicStartSec: preview\.offsetSec \}\)/);
  assert.match(upBody, /reloadMusicEngine\(\)/);
});

test('the handle title exists', () => {
  assert.ok(panel.includes('title="Crop"'));
});

test('the CSS has the col-resize cursor on the handles', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-trim-handle {'));
  assert.ok(rule, 'the handle rule must exist');
  assert.match(rule, /cursor: col-resize/);
});

test('the snapshot ref is written in pointerdown and read in pointermove', () => {
  assert.match(gestures, /trimDragSnapshotRef\.current = \{/);
  assert.match(gestures, /const snap = trimDragSnapshotRef\.current;/);
  assert.match(gestures, /snap\.pxPerSec0/);
});

test('pointermove handler bodies contain no getBoundingClientRect', () => {
  const moveAt = gestures.indexOf('const onTrimHandleMove');
  const moveBody = gestures.slice(moveAt, gestures.indexOf('const onTrimHandleUp'));
  assert.equal(moveBody.includes('getBoundingClientRect'), false, 'pointermove must not call getBoundingClientRect');
});

test('pxPerSec is defined once as the view-aware helper', () => {
  assert.match(panel, /const pxPerSec = \(widthPx\) => \{/);
  assert.equal((panel.match(/const pxPerSec =/g) || []).length, 1);
  assert.ok(panel.includes('pxPerSec(rect.width)'), 'down handlers read pxPerSec from the lane width');
});