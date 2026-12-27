import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

test('mixLayout is imported with clipLayout and peakWindow', () => {
  assert.match(panel, /import \{ clipLayout \} from '\.\/mixLayout\.js'/);
  assert.match(draw, /import \{ peakWindow \} from '\.\/mixLayout\.js'/);
});

test('musicBlock uses clipLayout and no expression adds the trim start to its left edge', () => {
  const block = panel.slice(panel.indexOf('const musicBlock ='), panel.indexOf('const { onFadeHandleDown'));
  assert.ok(block.includes('clipLayout({'), 'musicBlock must call clipLayout');
  assert.ok(block.includes('left: layout.leftPct'), 'the block left must come from clipLayout');
  assert.equal(panel.includes('+ trim.startSec /'), false, 'no expression may add the trim start to the left edge');
  assert.equal(block.includes('trim.startSec /'), false, 'musicBlock must not divide the trim start into a position');
});

test('the music draw uses peakWindow and no longer passes the full music length as its span', () => {
  assert.ok(draw.includes('peakWindow({'), 'the music draw must call peakWindow');
  assert.equal(panel.includes('draw(musicCanvasRef.current, musicInfo, 0,'), false, 'the full-buffer music draw must be gone');
  const drawMusic = draw.slice(draw.indexOf('export function drawMusicLane'), draw.indexOf('export function drawRuler'));
  assert.ok(drawMusic.includes('win.sampleStart'), 'peaks must come from the peakWindow sample range');
  assert.ok(drawMusic.includes('win.x + x'), 'peaks must be drawn at the window x');
  assert.equal(drawMusic.includes('musicInfo.total'), false, 'the music draw must not span the full music length');
});

test('the draw effect depends on the trim preview and the drag offset', () => {
  assert.ok(panel.includes('}, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView]);'), 'the draw deps must include trimPreview and dragOffset');
});

test('the music clip length and trim come from the loaded buffer and trim, not the plan', () => {
  assert.equal(panel.includes('const getMixMusic ='), false, 'getMixMusic is gone');
  const build = panel.slice(panel.indexOf('const buildClipItems ='), panel.indexOf('const buildClipTracks ='));
  assert.ok(build.includes('fullSec: music.seconds'), 'the music clip carries the buffer length');
  assert.ok(build.includes('trimStartSec: trim.startSec'), 'the music clip carries the trim start');
  assert.ok(build.includes('trimEndSec: trim.endSec'), 'the music clip carries the trim end');
  assert.equal(build.includes('musicInfo.total'), false, 'the full music length is not used');
});

test('offsetBounds is defined once and used for the commit clamp and trimDragLeft; edgeCropMove handles left-edge clamp', () => {
  assert.equal((panel.match(/const offsetBounds = /g) || []).length, 1, 'offsetBounds must be defined once');
  assert.ok(panel.includes('const offsetBounds = () => ({ min: -fullMusicSeconds(), max: durationSec });'), 'offsetBounds must carry the clampStartSec numbers');
  const clamp = panel.slice(panel.indexOf('const clampMusicOffset ='), panel.indexOf('const trimStartOf ='));
  assert.ok(clamp.includes('offsetBounds()'), 'the commit clamp must use offsetBounds');
  // edgeCropMove now handles the left-edge clamp (offset never below 0) internally
  const move = gestures.slice(gestures.indexOf('const onMusicPointerMove ='), gestures.indexOf('const onMusicPointerUp ='));
  assert.ok(move.includes('edgeCropMove({'), 'the drag uses edgeCropMove for drag-out crop');
  const trimMove = gestures.slice(gestures.indexOf('const onTrimHandleMove ='), gestures.indexOf('const onTrimHandleUp ='));
  // trimDragLeft now uses offsetMin: 0 (not bounds.min) for left trim handle
  assert.equal((trimMove.match(/offsetMin: 0,/g) || []).length, 2, 'trimDragLeft in move must use offsetMin 0 for left handle (initial and snapped recompute)');
  assert.equal((trimMove.match(/offsetMax: bounds\.max,/g) || []).length, 2, 'trimDragLeft in move must get offsetMax from offsetBounds via bounds (initial and snapped recompute)');
  assert.equal((gestures.match(/offsetMin: offsetBounds\(\)\.min,/g) || []).length, 1, 'trimDragLeft in up must get offsetMin from offsetBounds');
  assert.equal((gestures.match(/offsetMax: offsetBounds\(\)\.max,/g) || []).length, 1, 'trimDragLeft in up must get offsetMax from offsetBounds');
});

test('the music lane already clips its children (task 5.5 stays skipped)', () => {
  const rule = css.split('\n').find((l) => l.startsWith('.mixer-lane {'));
  assert.ok(rule, 'the .mixer-lane rule must exist');
  assert.ok(rule.includes('overflow: hidden'), 'the lane must already clip its children');
});