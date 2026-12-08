import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the music strip drag readout uses two decimals and a sign', () => {
  const fn = panel.slice(panel.indexOf('const signedOffsetText ='), panel.indexOf('const signedOffsetText =') + 200);
  assert.ok(fn.includes('toFixed(2)'), 'expected toFixed(2) in signedOffsetText');
  assert.ok(fn.includes("seconds > 0 ? '+' : ''"), 'expected sign logic in signedOffsetText');
  assert.ok(fn.includes('Number.isFinite'), 'expected finite check in signedOffsetText');
});

test('the name element truncates with an ellipsis and carries a title', () => {
  const line = panel.split('\n').find((l) => l.includes('mixer-music-title'));
  assert.ok(line, 'expected the music name line');
  assert.match(line, /title=\{musicInfo\.name\}/);
  const rule = css.split('\n').find((l) => l.includes('.mixer-music-title {') && l.includes('text-overflow'));
  assert.ok(rule, 'expected the .mixer-music-title rule');
  assert.match(rule, /text-overflow:\s*ellipsis/);
  const headRule = css.split('\n').find((l) => l.includes('.mixer-head-name {'));
  assert.ok(headRule.includes('color: var(--accent)'), 'the head name must be teal: ' + headRule.trim());
  const baseRules = css.split('\n').filter((l) => l.trim().startsWith('.mixer-head-name {'));
  assert.equal(baseRules.length, 1, 'exactly one base head-name rule');
  const titleRules = css.split('\n').filter((l) => l.trim().startsWith('.mixer-head-name .mixer-music-title {'));
  assert.equal(titleRules.length, 1, 'exactly one head-name title rule');
});

test('the ruler tick labels use the dim variable', () => {
  assert.match(panel, /getPropertyValue\('--muted'\)/);
  const ruler = panel.slice(panel.indexOf('const ruler = rulerCanvasRef.current'), panel.indexOf('}, [voiceInfo, musicInfo, redraw, params.musicStartSec, durationSec, trimPreview, dragOffset])'));
  assert.match(ruler, /ctx\.fillStyle = muted/);
});

test('the 12px spacing rule exists between the tracks', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-lanes {') && l.includes('gap: 12px'));
  assert.ok(rule, 'expected the .mixer-lanes 12px gap');
});

test('the music strip carries the exact drag title text', () => {
  assert.ok(panel.includes('Drag to move the music: right starts it later, left starts it earlier. Double-click to reset.'), 'expected the drag title');
});