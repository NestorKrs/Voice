import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('both fade handles exist with their titles', () => {
  assert.ok(panel.includes('title="Fade in"'));
  assert.ok(panel.includes('title="Fade out"'));
});

test('the fade commit writes the same two param keys', () => {
  const at = gestures.indexOf('const onSfxFadeUp');
  const body = gestures.slice(at, gestures.indexOf('const onSfxFadeCancel'));
  assert.match(body, /fadeInSec: value/);
  assert.match(body, /fadeOutSec: value/);
});

test('the typed fade inputs are gone', () => {
  assert.equal(panel.includes('aria-label="Fade in seconds"'), false);
  assert.equal(panel.includes('aria-label="Fade out seconds"'), false);
});

test('Duck and Loop still exist on the track header', () => {
  assert.ok(panel.includes('aria-label={"Duck track " + track.track}'));
  assert.ok(panel.includes('aria-label={"Loop track " + track.track}'));
  assert.ok(panel.includes("'Mute track '"), 'the track header has the mute control');
});

test('the fade handles use pointer capture', () => {
  const at = gestures.indexOf('const onSfxFadeDown');
  const body = gestures.slice(at, gestures.indexOf('const onSfxFadeMove'));
  assert.match(body, /setPointerCapture/);
});

test('the clamp uses clipSec and otherFadeSec from snapshot', () => {
  const at = gestures.indexOf('const onSfxFadeMove');
  const body = gestures.slice(at, gestures.indexOf('const onSfxFadeUp'));
  assert.match(body, /clipSec:/);
  assert.match(body, /otherFadeSec:/);
  assert.match(body, /fadeDrag\(/);
});

test('the ramps are drawn via SVG overlay', () => {
  assert.ok(panel.includes('mixer-fade-svg'));
  assert.ok(panel.includes('mixer-fade-fill'));
  assert.equal(panel.includes('mixer-fade-ramp'), false, 'old ramp class must be gone');
  assert.ok(css.includes('.mixer-fade-svg {'));
  assert.ok(css.includes('.mixer-fade-line {'));
  assert.equal(css.includes('.mixer-fade-ramp'), false, 'old ramp CSS must be gone');
  // Old CSS rotated ramp rules should be gone
  assert.equal(css.includes('transform: rotate(-8deg)'), false, 'old rotated ramp CSS must be removed');
  assert.equal(css.includes('transform-origin: left centre'), false, 'old rotated ramp CSS must be removed');
});

test('Mixer fade handles have their own classes (no clip-fade-handle)', () => {
  assert.equal(panel.includes('clip-fade-handle'), false, 'Mixer must not use clip-fade-handle class');
  assert.match(panel, /className="mixer-fade-handle mixer-fade-in mixer-sfx-fade-handle"/);
  assert.match(panel, /className="mixer-fade-handle mixer-fade-out mixer-sfx-fade-handle"/);
});

test('Mixer CSS has mixer-fade-handle rules with absolute positioning', () => {
  assert.match(css, /\.mixer-fade-handle \{[^}]*position: absolute/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*width: 12px/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*height: 12px/);
  assert.match(css, /\.mixer-fade-handle \{[^}]*background: var\(--accent\)/);
  assert.match(css, /\.mixer-fade-handle:hover[^{]*\{[^}]*z-index: 7/);
});

test('Mixer CSS has SVG ramp overlay rules', () => {
  assert.match(css, /\.mixer-fade-svg \{[^}]*position: absolute/);
  assert.match(css, /\.mixer-fade-svg \{[^}]*pointer-events: none/);
  assert.match(css, /\.mixer-fade-line \{[^}]*stroke: var\(--accent\)/);
  assert.match(css, /\.mixer-fade-line \{[^}]*stroke-width: 1;/);
});

test('Mixer markup contains SVG ramp overlay with pointer-events none', () => {
  assert.match(panel, /className="mixer-fade-svg"/);
  assert.match(css, /\.mixer-fade-svg \{[^}]*pointer-events: none/);
  assert.match(panel, /<polygon className="mixer-fade-fill"/);
  assert.match(panel, /x2=\{fadeInPct\}/);
  assert.match(panel, /x1=\{100 - fadeOutPct\}/);
});

test('Fade handle pointerdown stores snapshot with fadeDrag params', () => {
  assert.match(gestures, /sfxDragRef\.current = \{/);
  assert.match(gestures, /fadeSec0:/);
  assert.match(gestures, /otherFadeSec:/);
  assert.match(gestures, /clipSec:/);
  assert.match(gestures, /edge:/);
  assert.match(gestures, /pxPerSec0:/);
});

test('Fade handle pointermove uses fadeDrag and has no committed-state setter', () => {
  const moveAt = gestures.indexOf('const onSfxFadeMove');
  const moveBody = gestures.slice(moveAt, gestures.indexOf('const onSfxFadeUp'));
  assert.match(moveBody, /fadeDrag\(/);
  assert.equal(moveBody.includes('commitClipRecord'), false, 'pointermove must not commit');
  assert.equal(moveBody.includes('setParams'), false, 'pointermove must not set params');
  assert.equal(moveBody.includes('getBoundingClientRect'), false, 'pointermove must not call getBoundingClientRect');
});

test('Fade handle pointerup commits using preview offsetSec', () => {
  const upAt = gestures.indexOf('const onSfxFadeUp');
  const upBody = gestures.slice(upAt, gestures.indexOf('const onSfxFadeCancel'));
  assert.match(upBody, /commitClipRecord\(/);
  assert.match(upBody, /sfxDragRef\.current = null/);
});

test('Fade handle pointercancel exists and drops preview', () => {
  assert.match(gestures, /const onSfxFadeCancel = /);
  assert.match(gestures, /sfxDragRef\.current = null/);
  assert.match(gestures, /setSfxPreview\(null\)/);
});

test('Mixer fade handles have onPointerCancel handlers', () => {
  assert.match(panel, /onPointerCancel=\{onSfxFadeCancel\}/);
});

test('Mixer fade handle classes do not inherit clip editor fade lane rules', () => {
  const fadeHandleSection = panel.slice(
    panel.indexOf('mixer-fade-handle mixer-fade-in'),
    panel.indexOf('mixer-fade-handle mixer-fade-out') + 50
  );
  assert.equal(fadeHandleSection.includes('clip-fadelane'), false);
  assert.equal(fadeHandleSection.includes('clip-fade-label'), false);
});