import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

test('mixView rulerTicks and clipView are imported', () => {
  assert.match(draw, /import \{ rulerTicks \} from '\.\/mixView\.js'/);
  assert.ok(panel.includes('drawRuler') && panel.includes("from './mixerDraw.js'"));
  assert.match(panel, /from '\.\/clipView\.js'/);
  assert.ok(panel.includes('Math.round(mixSec * voiceInfo.rate)'));
  assert.equal(panel.includes('fullView(voiceInfo.total)'), false);
});

test('setMixView is the only writer of the view state and ref', () => {
  assert.equal((panel.match(/setMixViewState\(/g) || []).length, 1);
  assert.equal((panel.match(/mixViewRef\.current =/g) || []).length, 1);
  assert.ok(panel.includes('const setMixView = (next) => {'));
  assert.ok(panel.includes('mixViewRef.current = next;'));
  assert.ok(panel.includes('setMixViewState(next);'));
});

test('pxPerSec, secToX and xToSec are each defined once', () => {
  assert.equal((panel.match(/const pxPerSec =/g) || []).length, 1);
  assert.equal((panel.match(/const secToX =/g) || []).length, 1);
  assert.equal((panel.match(/const xToSec =/g) || []).length, 1);
  assert.equal((panel.match(/const viewSec =/g) || []).length, 1);
});

test('no getBoundingClientRect inside a pointermove handler body', () => {
  const moveStart = gestures.indexOf('const onMusicPointerMove');
  const moveEnd = gestures.indexOf('const onMusicPointerUp');
  assert.ok(moveStart > -1 && moveEnd > moveStart);
  assert.equal(gestures.slice(moveStart, moveEnd).includes('getBoundingClientRect'), false);
  const trimStart = gestures.indexOf('const onTrimHandleMove');
  const trimEnd = gestures.indexOf('const onTrimHandleUp');
  assert.equal(gestures.slice(trimStart, trimEnd).includes('getBoundingClientRect'), false);
});

test('draw effect deps include the view, declared above the effect', () => {
  // Retargeted 2026-12-09 (batch 20261209-2 task 5): browserOpen follows mixView in the deps.
  assert.ok(panel.includes('dragOffset, mixView, browserOpen]);'));
  assert.ok(panel.indexOf('const setMixView') < panel.indexOf('Draw both lanes'));
});

test('playhead is conditional on being inside the view', () => {
  assert.ok(panel.includes('position >= viewNow.startSec'));
  assert.ok(panel.includes('{playheadVisible ? <div className="mixer-playhead"'));
  assert.ok(panel.includes('secToX(position, 100)'));
});

test('view conversions replace the old duration based maths', () => {
  assert.equal(panel.includes('getMusicLanePxPerSec'), false);
  assert.equal(panel.includes('(dx / drag.width) * durationSec'), false);
  assert.ok(panel.includes('const at = timeFromX(event.clientX, rect.left, rect.width'), 'seek converts with the lane box and timeFromX');
  assert.ok(panel.includes('offsetSec: musicOffsetNow() - viewSec().startSec'));
  assert.ok(draw.includes('rulerTicks({ viewStartSec, viewSpanSec, widthPx: deviceWidth })'), 'rulerTicks called in mixerDraw with the view span');
  assert.ok(panel.includes('viewStartSec: viewSec().startSec'), 'the panel passes the view start to drawRuler');
});
