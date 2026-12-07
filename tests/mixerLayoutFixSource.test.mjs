import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel renders musicWarning in exactly one JSX place', () => {
  const warningRenders = [...mixerPanel.matchAll(/musicWarning\s*\?/g)];
  assert.equal(warningRenders.length, 1, 'musicWarning must be rendered in exactly one place');
  // Verify it's under the music track controls (after mixer-track-controls for music)
  const musicControlsIdx = mixerPanel.indexOf('<div className="mixer-track-controls">', mixerPanel.indexOf('MUSIC'));
  const warningIdx = mixerPanel.indexOf('musicWarning ?');
  assert.ok(warningIdx > musicControlsIdx, 'warning must be after music track controls');
});

test('App.css .mixer-track has no margin:auto and gap is 12px', () => {
  const trackRule = appCss.match(/\.mixer-track\s*\{[^}]*\}/);
  assert.ok(trackRule, '.mixer-track rule must exist');
  const rule = trackRule[0];
  assert.ok(!rule.includes('margin: auto'), 'must not have margin: auto');
  assert.ok(rule.includes('gap: 12px'), 'must have gap: 12px');
});

test('App.css .mixer-lanes-wrap has gap: 12px', () => {
  const wrapRule = appCss.match(/\.mixer-lanes-wrap\s*\{[^}]*\}/);
  assert.ok(wrapRule, '.mixer-lanes-wrap rule must exist');
  const rule = wrapRule[0];
  assert.ok(rule.includes('gap: 12px'), 'must have gap: 12px');
});

test('App.css .mixer-lanes has gap: 12px', () => {
  const lanesRule = appCss.match(/\.mixer-lanes\s*\{[^}]*\}/);
  assert.ok(lanesRule, '.mixer-lanes rule must exist');
  const rule = lanesRule[0];
  assert.ok(rule.includes('gap: 12px'), 'must have gap: 12px');
});

test('Warning element has correct class and role', () => {
  assert.ok(mixerPanel.includes('className="mixer-warning"'), 'warning must have mixer-warning class');
  assert.ok(mixerPanel.includes('role="alert"'), 'warning must have role alert');
});