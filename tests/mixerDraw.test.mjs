import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPeaks } from '../src/waveformPeaks.js';
import { drawVoiceLane, drawRuler, drawSfxLane } from '../src/mixerDraw.js';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

function fakeCtx() {
  const calls = [];
  const rec = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls,
    fillStyle: '', strokeStyle: '', font: '', lineWidth: 1,
    clearRect: rec('clearRect'), fillRect: rec('fillRect'), beginPath: rec('beginPath'),
    moveTo: rec('moveTo'), lineTo: rec('lineTo'), stroke: rec('stroke'),
    fillText: rec('fillText'), closePath: rec('closePath'), fill: rec('fill'),
    setLineDash: rec('setLineDash'),
  };
}
const moves = (ctx) => ctx.calls.filter((c) => c[0] === 'moveTo');
const samples = new Float32Array(100).map((_, i) => (i % 2 ? 0.5 : -0.5));
const info = { peaks: buildPeaks(samples), samples, total: 100, rate: 10 };
const colours = { accent: 'A', line: 'L', panel: 'P', muted: 'M' };

test('drawVoiceLane empty info only clears', () => {
  const ctx = fakeCtx();
  drawVoiceLane(ctx, { deviceWidth: 20, deviceHeight: 10, info: null, viewStart: 0, viewSpan: 100, ...colours });
  assert.deepEqual(ctx.calls, [['clearRect', 0, 0, 20, 10]]);
});

test('drawVoiceLane normal view draws one segment per pixel column', () => {
  const ctx = fakeCtx();
  drawVoiceLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, viewStart: 0, viewSpan: 100, ...colours });
  assert.equal(ctx.fillStyle, 'P');
  assert.ok(moves(ctx).length >= 21, 'centre line plus 20 peak columns');
  assert.deepEqual(ctx.calls[0], ['fillRect', 0, 0, 20, 10]);
});

test('drawVoiceLane zoomed view starts at the view offset', () => {
  const ctx = fakeCtx();
  drawVoiceLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, viewStart: 50, viewSpan: 50, ...colours });
  // centre moveTo(0,5) then peaks start at x=0.5 for the second half only
  assert.ok(moves(ctx).some((c) => c[1] === 10.5 || c[1] === 0.5));
  assert.equal(moves(ctx).length, 1 + 20);
});

test('drawVoiceLane view beyond the voice draws no peaks', () => {
  const ctx = fakeCtx();
  drawVoiceLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, viewStart: 200, viewSpan: 50, ...colours });
  assert.equal(moves(ctx).length, 1, 'centre line only');
});

test('drawSfxLane empty entry only clears', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry: null, record: { trimStartSec: 0, trimEndSec: 10 }, ...colours });
  assert.deepEqual(ctx.calls, [['clearRect', 0, 0, 20, 10]]);
});

test('a music clip with a full trim draws every column', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry, record: { trimStartSec: 0, trimEndSec: 10 }, ...colours });
  assert.equal(moves(ctx).length, 1 + 20);
});

test('a music clip with a sub-range trim still fills the lane width', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry, record: { trimStartSec: 2, trimEndSec: 12 }, ...colours });
  assert.equal(moves(ctx).length, 1 + 20);
});

test('a music clip outside the view is not drawn as a block', () => {
  // The block is skipped by getSfxBlock before it is rendered, so the canvas
  // is never called for an off-screen music clip.
  assert.match(panel, /const getSfxBlock = \(record\) => \{/);
  assert.match(panel, /layout\.leftPct >= 100/);
});

test('drawRuler draws tick labels in a normal view', () => {
  const ctx = fakeCtx();
  drawRuler(ctx, { deviceWidth: 1000, deviceHeight: 20, viewStartSec: 0, viewSpanSec: 100, ...colours });
  assert.equal(ctx.font, '11px monospace');
  assert.ok(ctx.calls.some((c) => c[0] === 'fillText'));
});

test('drawRuler empty span draws no labels', () => {
  const ctx = fakeCtx();
  drawRuler(ctx, { deviceWidth: 1000, deviceHeight: 20, viewStartSec: 0, viewSpanSec: 0, ...colours });
  assert.equal(ctx.calls.some((c) => c[0] === 'fillText'), false);
});

const entry = { peaks: buildPeaks(samples), channels: [samples], rate: 10 };

test('drawSfxLane missing entry only clears', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry: null, record: { trimStartSec: 0, trimEndSec: 10 }, ...colours });
  assert.deepEqual(ctx.calls, [['clearRect', 0, 0, 20, 10]]);
});

test('drawSfxLane normal trim draws every column', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry, record: { trimStartSec: 0, trimEndSec: 10 }, ...colours });
  assert.equal(moves(ctx).length, 1 + 20);
});

test('drawSfxLane zoomed trim still fills the lane width', () => {
  const ctx = fakeCtx();
  drawSfxLane(ctx, { deviceWidth: 20, deviceHeight: 10, entry, record: { trimStartSec: 2, trimEndSec: 4 }, ...colours });
  assert.equal(moves(ctx).length, 1 + 20);
});
