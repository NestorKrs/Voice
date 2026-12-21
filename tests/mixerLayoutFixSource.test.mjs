import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel does not render the music lane warning inline', () => {
  const warningRenders = [...mixerPanel.matchAll(/musicWarning\s*\?/g)];
  assert.equal(warningRenders.length, 0, 'musicWarning must not be rendered in the lane');
  assert.equal(mixerPanel.includes('className="mixer-warning"'), false, 'mixer-warning markup must be gone');
});

test('App.css .mixer-lanes has no margin:auto and gap is 16px', () => {
  const lanesRule = appCss.match(/\.mixer-lanes\s*\{[^}]*\}/);
  assert.ok(lanesRule, '.mixer-lanes rule must exist');
  const rule = lanesRule[0];
  assert.ok(!rule.includes('margin: auto'), 'must not have margin: auto');
  assert.ok(rule.includes('gap: 16px'), 'must have gap: 16px');
});

test('App.css .mixer-lanes-wrap has gap: 6px', () => {
  const wrapRule = appCss.match(/\.mixer-lanes-wrap\s*\{[^}]*\}/);
  assert.ok(wrapRule, '.mixer-lanes-wrap rule must exist');
  const rule = wrapRule[0];
  assert.ok(rule.includes('gap: 6px'), 'must have gap: 6px');
});

test('App.css .mixer-lanes has gap: 16px', () => {
  const lanesRule = appCss.match(/\.mixer-lanes\s*\{[^}]*\}/);
  assert.ok(lanesRule, '.mixer-lanes rule must exist');
  const rule = lanesRule[0];
  assert.ok(rule.includes('gap: 16px'), 'must have gap: 16px');
});

test('no inline lane warning markup remains', () => {
  assert.equal(mixerPanel.includes('className="mixer-warning"'), false, 'the mixer-warning class must not be rendered');
  assert.equal(appCss.includes('.mixer-warning {'), false, 'the .mixer-warning rule must be gone from App.css');
});

test('lane canvases are out of flow so they cannot stretch the lane', () => {
  const at = appCss.indexOf('.mixer-lane:not(.mixer-lane-video) .mixer-lane-canvas {');
  assert.ok(at > -1, 'the lane canvas rule must exist');
  const rule = appCss.slice(at, appCss.indexOf('}', at));
  assert.match(rule, /position: absolute/, 'the canvas must leave the lane flow');
  assert.match(rule, /inset: 0/, 'the canvas must fill the lane');
  assert.ok(mixerPanel.includes('<canvas className="mixer-lane-canvas" ref={voiceCanvasRef} />'), 'the voice lane canvas is a direct child');
  assert.ok(mixerPanel.includes('<canvas className="mixer-lane-canvas" ref={musicCanvasRef} />'), 'the music lane canvas is nested and covered by the same rule');
});