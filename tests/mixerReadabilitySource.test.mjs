import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the offset slider uses one decimal and a sign', () => {
  const open = panel.indexOf('<input', panel.indexOf('className="pill-slider mixer-volume"', panel.indexOf('aria-label="Music volume"')));
  const line = panel.slice(open, panel.indexOf('>', open) + 1);
  assert.ok(line, 'expected the offset slider');
  assert.match(line, /type="range"/);
  assert.match(line, /min="-60"/);
  assert.match(line, /max="60"/);
  assert.match(line, /step="0.1"/);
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
});

test('the ruler tick labels use the dim variable', () => {
  assert.match(panel, /getPropertyValue\('--muted'\)/);
  const ruler = panel.slice(panel.indexOf('const ruler = rulerCanvasRef.current'), panel.indexOf('}, [voiceInfo, musicInfo, redraw])'));
  assert.match(ruler, /ctx\.fillStyle = muted/);
});

test('the 12px spacing rule exists between the tracks', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-lanes {') && l.includes('gap: 12px'));
  assert.ok(rule, 'expected the .mixer-lanes 12px gap');
});

test('the offset slider carries the exact title text', () => {
  assert.ok(panel.includes('Positive: the music starts later. Negative: the music starts earlier and its first seconds are skipped.'), 'expected the offset title');
});