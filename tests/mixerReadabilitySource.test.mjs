import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('the music strip drag readout uses two decimals and a sign', () => {
  const fn = panel.slice(panel.indexOf('const signedOffsetText ='), panel.indexOf('const signedOffsetText =') + 200);
  assert.ok(fn.includes('toFixed(2)'), 'expected toFixed(2) in signedOffsetText');
  assert.ok(fn.includes("seconds > 0 ? '+' : ''"), 'expected sign logic in signedOffsetText');
  assert.ok(fn.includes('Number.isFinite'), 'expected finite check in signedOffsetText');
});

test('the music name truncates inside the clip and carries a title', () => {
  const line = panel.split('\n').find((l) => l.includes('mixer-music-name'));
  assert.ok(line, 'expected the music name line inside the clip');
  assert.match(line, /title=\{musicInfo \? musicInfo\.name : ''\}/);
  const rule = css.split('\n').find((l) => l.includes('.mixer-music-name') && l.includes('text-overflow'));
  assert.ok(rule, 'expected the in-clip music name rule');
  assert.match(rule, /text-overflow:\s*ellipsis/);
  assert.equal(css.includes('.mixer-track-head .mixer-music-name'), false, 'the removed track-head music name rule is gone');
  assert.equal(css.includes('.mixer-track-name'), false, 'the old lane name rule is gone');
  assert.equal(css.includes('.mixer-track-name-accent'), false, 'the old accent rule is gone');
  assert.equal(css.includes('.mixer-head-name'), false, 'no head name rule may remain');
});

test('the ruler tick labels use the dim variable', () => {
  assert.match(panel, /getPropertyValue\('--muted'\)/);
  const ruler = draw.slice(draw.indexOf('export function drawRuler'), draw.indexOf('export function drawSfxLane'));
  assert.match(ruler, /ctx\.fillStyle = muted/);
});

test('the 16px spacing rule exists between the tracks', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-lanes {') && l.includes('--mixer-lane-gap: 16px'));
  assert.ok(rule, 'expected the .mixer-lanes 16px gap variable');
});

test('the music strip carries the exact drag title text', () => {
  assert.ok(panel.includes('Move music'), 'expected the drag title');
});