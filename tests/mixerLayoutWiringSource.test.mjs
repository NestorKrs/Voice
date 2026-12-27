import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('mixLayout is imported with clipLayout', () => {
  assert.match(panel, /import \{ clipLayout \} from '\.\/mixLayout\.js'/);
  assert.equal(panel.includes('peakWindow'), false, 'peakWindow is not used by the panel');
  assert.ok(panel.includes('const getSfxBlock ='), 'the block geometry helper exists');
});

test('the block geometry uses clipLayout and no expression adds the trim start to its left edge', () => {
  const block = panel.slice(panel.indexOf('const getSfxBlock ='), panel.indexOf('const onPanDown'));
  assert.ok(block.includes('clipLayout({'), 'getSfxBlock calls clipLayout');
  assert.ok(block.includes('leftPct'), 'the block left comes from clipLayout');
  assert.equal(panel.includes('+ trim.startSec /'), false, 'no expression may add the trim start to the left edge');
  assert.equal(block.includes('trim.startSec /'), false, 'getSfxBlock must not divide the trim start into a position');
});

test('the clip drawing is the shared clip lane draw, not a music lane', () => {
  assert.equal(draw.includes('drawMusicLane'), false, 'drawMusicLane is gone');
  assert.equal(panel.includes('draw(musicCanvasRef.current'), false, 'there is no music canvas draw call');
  assert.ok(draw.includes('export function drawSfxLane'), 'the shared clip draw is exported');
  assert.ok(panel.includes('drawSfxLane('), 'the block canvas effect draws every clip with drawSfxLane');
});

test('the draw effect depends on the clip, redraw, mix seconds, samples and view', () => {
  assert.ok(panel.includes('[voiceInfo, musicClip, redraw, mixSec, mixSamples, mixView]'), 'the voice/ruler draw deps are current');
  assert.ok(panel.includes('[clips, voiceInfo, mixView, mixSamples, redraw]'), 'the block canvas draw deps are current');
});

test('the engine items use the loaded buffer and the clip trim, not the plan', () => {
  assert.equal(panel.includes('const getMixMusic ='), false, 'getMixMusic is gone');
  assert.equal(panel.includes('const buildClipItems ='), false, 'buildClipItems is gone');
  const build = panel.slice(panel.indexOf('const engineItems ='), panel.indexOf('const engineTracks ='));
  assert.ok(build.includes('entry.seconds'), 'the engine item carries the buffer length');
  assert.ok(build.includes('trimStartSec'), 'the engine item carries the trim start');
  assert.ok(build.includes('trimEndSec'), 'the engine item carries the trim end');
  assert.equal(build.includes('musicInfo.total'), false, 'the full music length is not used');
});

test('the trim/block drag uses trimDragLeft/Right, clampTrim and edgeCropMove inline', () => {
  // The old offsetBounds/edgeCropMove-in-mixerGestures test moved to UNCLEAR:
  // those helpers were never extracted (docs/mixer-repair.md). The current
  // bounds are inline in sfxTrimPreviewFor and the drag handlers are
  // onSfxBlock*/onSfxTrim* in MixerPanel.
  assert.equal((panel.match(/const offsetBounds = /g) || []).length, 0, 'offsetBounds was never a helper');
  assert.ok(panel.includes('const sfxTrimPreviewFor ='), 'the trim preview helper exists');
  assert.ok(panel.includes('clampTrim'), 'the clamp helper is wired');
  assert.ok(panel.includes('edgeCropMove('), 'the drag uses edgeCropMove');
  assert.ok(panel.includes('trimDragLeft(') && panel.includes('trimDragRight('), 'the trim drag uses the pure helpers');
});

test('the music lane already clips its children (task 5.5 stays skipped)', () => {
  const rule = css.split('\n').find((l) => l.startsWith('.mixer-lane {'));
  assert.ok(rule, 'the .mixer-lane rule must exist');
  assert.ok(rule.includes('overflow: hidden'), 'the lane must already clip its children');
});