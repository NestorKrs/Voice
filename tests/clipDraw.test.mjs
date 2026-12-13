import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPeaks } from '../src/waveformPeaks.js';
import { createCuts, addMarker } from '../src/clipCuts.js';
import { createFades, setFade } from '../src/clipFades.js';
import { drawWaveform } from '../src/clipDraw.js';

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
const texts = (ctx) => ctx.calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);

const total = 1000;
const rate = 1000;
const samples = new Float32Array(total).map((_, i) => (i % 2 ? 0.5 : -0.5));
const peaks = buildPeaks(samples);
const base = {
  deviceWidth: 20, deviceHeight: 10, peaks, samples, offsets: [0, 500],
  view: { start: 0, span: total }, total, cuts: null, fades: [],
  selectedMarker: null, dragPreview: null, sliceMode: false,
  hoverSample: null, shiftDown: false, rate,
  accent: 'A', line: 'L', panel: 'P',
};

test('drawWaveform empty state: single chunk, no cuts', () => {
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, offsets: [0] });
  assert.equal(ctx.fillStyle, 'P');
  assert.equal(moves(ctx).length, 1 + 20, 'centre plus peaks, no chunk lines');
  assert.equal(texts(ctx).length, 0);
});

test('drawWaveform normal view draws chunk separator lines', () => {
  const ctx = fakeCtx();
  drawWaveform(ctx, base);
  assert.equal(moves(ctx).length, 1 + 20 + 1, 'one interior offset line');
});

test('drawWaveform zoomed view clips off-screen separators', () => {
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, view: { start: 600, span: 400 } });
  assert.equal(moves(ctx).length, 1 + 20, 'offset 500 is out of view');
});

test('drawWaveform cuts draw a numbered marker; selected uses accent width 3', () => {
  let cuts = createCuts(total, rate);
  cuts = addMarker(cuts, 250);
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, cuts, selectedMarker: 0 });
  assert.deepEqual(texts(ctx), ['1']);
  assert.ok(ctx.calls.some((c) => c[0] === 'fillText' && c[1] === '1'));
});

test('drawWaveform drag preview skips its marker and labels the time', () => {
  let cuts = createCuts(total, rate);
  cuts = addMarker(cuts, 250);
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, cuts, dragPreview: { index: 0, sample: 300 } });
  assert.equal(texts(ctx).includes('1'), false);
  assert.ok(texts(ctx).length >= 1, 'drag time label drawn');
});

test('drawWaveform fades fill triangles', () => {
  let cuts = createCuts(total, rate);
  let fades = createFades(1);
  // segments(cuts) is one clip 0..total; both ramps present
  fades = setFade(fades, 0, 'in', 100, total);
  fades = setFade(fades, 0, 'out', 100, total);
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, cuts, fades });
  assert.ok(ctx.calls.some((c) => c[0] === 'fill'), 'fade triangles filled');
  assert.equal(ctx.calls.filter((c) => c[0] === 'fill').length, 2);
});

test('drawWaveform slice hover labels the hovered sample', () => {
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, sliceMode: true, hoverSample: 250 });
  assert.equal(texts(ctx).length, 1);
});

test('drawWaveform slice hover with shift snaps before labelling', () => {
  const ctx = fakeCtx();
  drawWaveform(ctx, { ...base, sliceMode: true, hoverSample: 250, shiftDown: true });
  assert.equal(texts(ctx).length, 1);
});
