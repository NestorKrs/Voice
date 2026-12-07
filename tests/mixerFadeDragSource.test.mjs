import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports fadeDrag from mixDrag', () => {
  assert.match(panel, /import \{ pxToSec, trimDragLeft, trimDragRight, fadeDrag \} from '\.\/mixDrag\.js'/);
});

test('Mixer fade handles have their own classes (no clip-fade-handle)', () => {
  // Old clip-editor class names should not appear in Mixer fade handle markup
  assert.equal(panel.includes('clip-fade-handle'), false, 'Mixer must not use clip-fade-handle class');
  assert.equal(panel.includes('mixer-fade-in-handle'), false, 'Mixer must not use mixer-fade-in-handle class');
  assert.equal(panel.includes('mixer-fade-out-handle'), false, 'Mixer must not use mixer-fade-out-handle class');
  // New classes must exist
  assert.match(panel, /className="mixer-fade-handle mixer-fade-in"/);
  assert.match(panel, /className="mixer-fade-handle mixer-fade-out"/);
});

test('Mixer CSS has mixer-fade-handle rules with absolute positioning', () => {
  assert.match(css, /\.mixer-fade-handle \{[^}]*position: absolute/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*width: 10px/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*height: 10px/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*background: var\(--accent\)/);
  assert.match(css, /\.mixer-fade-handle:hover \{[^}]*z-index: 5/);
});

test('Mixer CSS has SVG ramp overlay rules', () => {
  assert.match(css, /\.mixer-fade-ramp-svg \{[^}]*position: absolute/);
  assert.match(css, /\.mixer-fade-ramp-svg \{[^}]*pointer-events: none/);
  assert.match(css, /\.mixer-fade-ramp \{[^}]*stroke: var\(--accent\)/);
  assert.match(css, /\.mixer-fade-ramp \{[^}]*stroke-width: 1\.5/);
});

test('Mixer markup contains SVG ramp overlay with pointer-events none', () => {
  assert.match(panel, /className="mixer-fade-ramp-svg"/);
  assert.match(panel, /pointerEvents: 'none'/);
  // Ramp lines use x1,y1,x2,y2 anchored at corners
  assert.match(panel, /x1="0" y1="100"/); // fade in from bottom-left
  assert.match(panel, /y2="0"/); // fade in to top
  assert.match(panel, /x2="100" y2="100"/); // fade out to bottom-right
});

test('Fade handle pointerdown stores snapshot with fadeDrag params', () => {
  assert.match(panel, /fadeDragSnapshotRef\.current = \{/);
  assert.match(panel, /fadeSec0:/);
  assert.match(panel, /otherFadeSec:/);
  assert.match(panel, /clipSec:/);
  assert.match(panel, /edge:/);
  assert.match(panel, /pxPerSec0:/);
});

test('Fade handle pointermove uses fadeDrag and has no committed-state setter', () => {
  const moveAt = panel.indexOf('const onFadeHandleMove');
  const moveBody = panel.slice(moveAt, panel.indexOf('const onFadeHandleUp'));
  assert.match(moveBody, /fadeDrag\(/);
  assert.equal(moveBody.includes('commitMusicClip'), false, 'pointermove must not commit');
  assert.equal(moveBody.includes('setParams'), false, 'pointermove must not set params');
  assert.equal(moveBody.includes('getBoundingClientRect'), false, 'pointermove must not call getBoundingClientRect');
});

test('Fade handle pointerup commits using preview offsetSec', () => {
  const upAt = panel.indexOf('const onFadeHandleUp');
  const upBody = panel.slice(upAt, panel.indexOf('const onFadeHandleCancel'));
  assert.match(upBody, /commitMusicClip\(/);
  assert.match(upBody, /fadeDragSnapshotRef\.current = null/);
});

test('Fade handle pointercancel exists and drops preview', () => {
  assert.match(panel, /const onFadeHandleCancel = /);
  assert.match(panel, /fadeDragSnapshotRef\.current = null/);
  assert.match(panel, /setFadePreview\(null\)/);
});

test('Mixer fade handles have onPointerCancel handlers', () => {
  assert.match(panel, /onPointerCancel=\{onFadeHandleCancel\}/);
});

test('Mixer fade handle classes do not inherit clip editor fade lane rules', () => {
  // The clip editor uses .clip-fadelane-in, .clip-fadelane-out, .clip-fade-handle with lane-relative positioning
  // Mixer should not have these class names in its fade handle markup
  const fadeHandleSection = panel.slice(
    panel.indexOf('mixer-fade-handle mixer-fade-in'),
    panel.indexOf('mixer-fade-handle mixer-fade-out') + 50
  );
  assert.equal(fadeHandleSection.includes('clip-fadelane'), false);
  assert.equal(fadeHandleSection.includes('clip-fade-label'), false);
});