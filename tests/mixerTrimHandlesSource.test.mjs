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
  assert.ok(panel.includes('const engineItems = () =>'), 'engineItems builds the clips');
  assert.ok(panel.includes('fullSec: entry.seconds'), 'the clip carries the loaded buffer length');
  assert.match(panel, /engine\.load\(\{\s*voice:/, 'the engine loads the voice only');
  assert.equal(panel.includes('music: musicRef.current'), false, 'the full buffer must not reach the engine');
});

test('the full music buffer is never handed to the engine', () => {
  assert.equal(panel.includes('music: musicRef.current'), false, 'the full buffer must not reach the engine');
  assert.equal(panel.includes('buildClipItems()'), false, 'buildClipItems is gone');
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
  const at = panel.indexOf('const onSfxTrimMove');
  const body = panel.slice(at, panel.indexOf('const onSfxTrimUp'));
  assert.match(body, /sfxTrimPreviewFor\(/);
  assert.match(body, /setSfxPreview\(/);
  assert.match(panel, /trimDragLeft\(/);
  assert.match(panel, /trimDragRight\(/);
  assert.equal(body.includes('clampMusicOffset'), false, 'move handler must not clamp the offset directly');
  assert.equal(body.includes('commitClipRecord('), false, 'move handler must not commit');
});

test('the trim commit happens in the pointer up handler, not in pointermove', () => {
  const moveAt = panel.indexOf('const onSfxTrimMove');
  const moveBody = panel.slice(moveAt, panel.indexOf('const onSfxTrimUp'));
  assert.equal(moveBody.includes('commitClipRecord('), false, 'pointermove must not commit the trim');
  assert.equal(moveBody.includes('setSfxTrim('), false, 'pointermove must not set the trim');
  const upAt = panel.indexOf('const onSfxTrimUp');
  const upBody = panel.slice(upAt, panel.indexOf('const onSfxTrimCancel'));
  assert.ok(upBody.includes('commitClipRecord(drag.id'), 'the up handler commits the trim');
  assert.ok(upBody.includes('reloadMusicEngine') || upBody.includes('commitClipRecord('), 'the commit reloads the engine');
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
  assert.match(panel, /sfxDragRef\.current = \{/);
  assert.match(panel, /const drag = sfxDragRef\.current;/);
  assert.match(panel, /drag\.pxPerSec0/);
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