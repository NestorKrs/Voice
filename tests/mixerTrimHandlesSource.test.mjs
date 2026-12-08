import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports the trim helpers and mixDrag', () => {
  assert.match(panel, /import \{ clampTrim, sliceTrim, trimmedSeconds, MIN_TRIM_SECONDS \} from '\.\/mixTrim\.js'/);
  assert.match(panel, /import \{ pxToSec, trimDragLeft, trimDragRight, fadeDrag \} from '\.\/mixDrag\.js'/);
});

test('getMixMusic is defined once and feeds the engine load', () => {
  assert.equal((panel.match(/const getMixMusic = /g) || []).length, 1, 'getMixMusic must be defined once');
  assert.match(panel, /music: getMixMusic\(\)/);
});

test('the full music buffer is never handed to the engine', () => {
  assert.equal(panel.includes('music: musicRef.current'), false, 'the full buffer must not reach the engine');
});

test('the engine reload effect depends on the redraw tick', () => {
  assert.match(panel, /\}, \[voiceInfo, musicInfo, redraw\]\);/);
});

test('the handles use pointer capture', () => {
  assert.ok((panel.match(/setPointerCapture/g) || []).length >= 2, 'the handles must capture the pointer');
});

test('the left drag changes both the trim start and the offset via trimDragLeft', () => {
  const at = panel.indexOf('const onTrimHandleMove');
  const body = panel.slice(at, panel.indexOf('const onTrimHandleUp'));
  assert.match(body, /snap\.side === 'left'/);
  assert.match(body, /trimDragLeft/);
  assert.match(body, /setTrimPreview/);
  // No direct clampMusicOffset call in move handler; trimDragLeft handles it
  assert.equal(body.includes('clampMusicOffset'), false, 'move handler must not call clampMusicOffset directly');
});

test('the trim commit happens in the pointer up handler, not in pointermove', () => {
  const moveAt = panel.indexOf('const onTrimHandleMove');
  const moveBody = panel.slice(moveAt, panel.indexOf('const onTrimHandleUp'));
  assert.equal(moveBody.includes('setMusicTrim('), false, 'pointermove must not commit the trim');
  const upAt = panel.indexOf('const onTrimHandleUp');
  const upBody = panel.slice(upAt, panel.indexOf('const onTrimHandleDoubleClick'));
  // Commit uses preview.offsetSec from trimDragLeft/trimDragRight
  assert.match(upBody, /commitMusicClip\(\{ trimStartSec: next\.startSec, trimEndSec: next\.endSec, musicStartSec: preview\.offsetSec \}\)/);
  assert.match(upBody, /reloadMusicEngine\(\)/);
});

test('the handle title exists', () => {
  assert.ok(panel.includes('title="Drag to crop the music"'));
});

test('the CSS has the col-resize cursor on the handles', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-trim-handle {'));
  assert.ok(rule, 'the handle rule must exist');
  assert.match(rule, /cursor: col-resize/);
});

test('the snapshot ref is written in pointerdown and read in pointermove', () => {
  assert.match(panel, /trimDragSnapshotRef\.current = \{/);
  assert.match(panel, /const snap = trimDragSnapshotRef\.current;/);
  assert.match(panel, /snap\.pxPerSec0/);
});

test('pointermove handler bodies contain no getBoundingClientRect', () => {
  const moveAt = panel.indexOf('const onTrimHandleMove');
  const moveBody = panel.slice(moveAt, panel.indexOf('const onTrimHandleUp'));
  assert.equal(moveBody.includes('getBoundingClientRect'), false, 'pointermove must not call getBoundingClientRect');
});

test('pxPerSec is defined once as the view-aware helper', () => {
  assert.match(panel, /const pxPerSec = \(widthPx\) => \{/);
  assert.equal((panel.match(/const pxPerSec =/g) || []).length, 1);
  assert.ok(panel.includes('pxPerSec(rect.width)'), 'down handlers read pxPerSec from the lane width');
});