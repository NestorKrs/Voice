import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('mixSamples is the mix length in samples at the voice rate', () => {
  assert.ok(panel.includes('Math.round(mixSec * voiceInfo.rate)'), 'mix length converted to samples');
  assert.ok(panel.indexOf('const mixSamples =') > panel.indexOf('const mixSec ='), 'mixSamples declared after mixSec');
  assert.equal(panel.includes('fullView(mixSec)'), false, 'seconds are never passed as a sample span');
  assert.equal(panel.includes('fullView(voiceInfo.total)'), false, 'voice length alone is no longer the fallback view');
});

test('initial, fallback and reset views use fullView of the mix length in samples', () => {
  assert.ok(panel.includes('const view = mixView || fullView(mixSamples);'), 'draw fallback view');
  assert.ok(panel.includes('const view = mixViewRef.current || fullView(mixSamples);'), 'viewSec fallback view');
  assert.ok(panel.includes('const currentMixView = mixView || fullView(mixSamples);'), 'zoom button base view');
  assert.ok(panel.includes('setMixView(fullView(mixSamples))'), 'show-everything reset view');
});

test('every clipView total is mixSamples, never mixSec seconds', () => {
  assert.ok(panel.includes('zoomAt(base, mixSamples,'), 'wheel zoom total');
  assert.ok(panel.includes('ensureVisible(base, mixSamples,'), 'playhead follow total');
  assert.ok(panel.includes('panByPixels(pan.view, mixSamples,'), 'pan total');
  assert.ok(panel.includes('isFullView(pan.view, mixSamples)'), 'pan full check');
  assert.ok(panel.includes('zoomAt(currentMixView, mixSamples,'), 'zoom button total');
  assert.ok(panel.includes('zoomAt(currentMixView, mixSamples,'), 'zoom-in total');
  assert.equal(panel.includes('aria-label="Zoom out"'), false, 'the zoom-out button is gone; the handler is on controlRef');
  assert.equal(panel.includes('isFullView(currentMixView, mixSamples)'), false, 'the old disabled expression rode with the button');
  assert.equal(panel.includes('zoomAt(base, mixSec,'), false);
  assert.equal(panel.includes('panByPixels(pan.view, mixSec,'), false);
  assert.equal(panel.includes('isFullView(currentMixView, mixSec)'), false);
});

test('a mixSec change keeps a full view full and clamps a zoomed view', () => {
  assert.ok(panel.includes('prev.span >= lastMixSamplesRef.current'), 'was-full check against the previous mix length');
  assert.ok(panel.includes('setMixView(clampView(prev, mixSamples))'), 'zoomed view kept and clamped');
  assert.ok(panel.includes('lastMixSamplesRef.current = mixSamples;'), 'previous mix length remembered');
});

test('voice peaks draw only inside the voice fraction of the view', () => {
  assert.ok(draw.includes('Math.min(viewStart + viewSpan, info.total)'), 'voice end clamped to the voice length');
  assert.ok(draw.includes('const voiceWidth = Math.max(1, Math.round(((voiceEnd - voiceStart) / viewSpan) * deviceWidth));'), 'voice pixel width from the view fraction');
  assert.ok(draw.includes('peaksForRange(info.peaks, info.samples, voiceStart, voiceEnd, voiceWidth)'), 'peaks over the voice range only');
  assert.ok(draw.includes('ctx.moveTo(x0 + x + 0.5,'), 'peaks offset by the view start');
  assert.equal(draw.includes('peaksForRange(info.peaks, info.samples, viewStart, viewStart + viewSpan, deviceWidth)'), false, 'voice peaks are not stretched over the whole lane');
});

test('draw effect deps include mixSamples and are declared after it', () => {
  // Retargeted 2026-12-09 (batch 20261209-2 task 5): browserOpen joins both deps so the lanes repaint when the folder panel toggles.
  assert.ok(panel.includes('}, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView, browserOpen]);'), 'lane draw deps');
  assert.ok(panel.includes('}, [sfxClips, voiceInfo, mixView, mixSamples, redraw, browserOpen]);'), 'effect draw deps');
  assert.ok(panel.indexOf('const mixSamples =') < panel.indexOf('Draw both lanes'), 'mixSamples is declared above the draw effects');
});

test('effect fade ramps use block-local coordinates', () => {
  assert.ok(panel.includes("points={'0,0 ' + fadeInPct + ',0 0,100'}"), 'fade-in triangle starts at the block left edge');
  assert.ok(panel.includes("points={(100 - fadeOutPct) + ',0 100,0 100,100'}"), 'fade-out triangle ends at the block right edge');
  assert.equal(panel.includes('block.width * eff.fadeInSec / block.clipSec'), false, 'lane coordinates are not used inside the block svg');
  assert.equal(panel.includes('block.width * (1 - eff.fadeOutSec / block.clipSec)'), false, 'lane coordinates are not used inside the block svg');
});

test('the mixer makes no speech requests', () => {
  assert.equal(panel.includes('requestSpeech'), false);
  assert.equal(panel.includes('speak('), false);
  assert.equal(panel.includes('counter'), false);
});
