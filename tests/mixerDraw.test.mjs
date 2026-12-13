import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPeaks } from '../src/waveformPeaks.js';
import { drawVoiceLane, drawMusicLane, drawRuler, drawSfxLane } from '../src/mixerDraw.js';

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

test('drawMusicLane empty info only clears', () => {
  const ctx = fakeCtx();
  drawMusicLane(ctx, { deviceWidth: 20, deviceHeight: 10, info: null, trim: { startSec: 0, endSec: 10 }, offsetSec: 0, viewStartSec: 0, viewSpanSec: 10, ...colours });
  assert.deepEqual(ctx.calls, [['clearRect', 0, 0, 20, 10]]);
});

test('drawMusicLane normal view draws the cropped peaks', () => {
  const ctx = fakeCtx();
  drawMusicLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, trim: { startSec: 0, endSec: 10 }, offsetSec: 0, viewStartSec: 0, viewSpanSec: 10, ...colours });
  assert.ok(moves(ctx).length > 2);
});

test('drawMusicLane offset view shifts the window right', () => {
  const ctx = fakeCtx();
  drawMusicLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, trim: { startSec: 0, endSec: 10 }, offsetSec: 5, viewStartSec: 0, viewSpanSec: 10, ...colours });
  const peakMoves = moves(ctx).slice(2);
  assert.ok(peakMoves.length > 0 && peakMoves[0][1] >= 10, 'first peak column at the offset x');
});

test('drawMusicLane window off-screen draws background only', () => {
  const ctx = fakeCtx();
  drawMusicLane(ctx, { deviceWidth: 20, deviceHeight: 10, info, trim: { startSec: 0, endSec: 10 }, offsetSec: 100, viewStartSec: 0, viewSpanSec: 10, ...colours });
  assert.equal(moves(ctx).length, 1, 'centre line only, peakWindow null');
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
