import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

test('clip-time-row is inside mixer-lanes-wrap, before mixer-ruler, before mixer-lanes', () => {
  const lanesWrapStart = panel.indexOf('className="mixer-lanes-wrap"');
  const ruler = panel.indexOf('className="mixer-ruler"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const lanes = panel.indexOf('className="mixer-lanes"');
  const lanesWrapEnd = panel.indexOf('</div>', lanes) + 6; // rough end of lanes-wrap

  assert.ok(lanesWrapStart > -1, 'mixer-lanes-wrap must exist');
  assert.ok(ruler > -1, 'mixer-ruler must exist');
  assert.ok(clipTimeRow > -1, 'clip-time-row must exist');
  assert.ok(lanes > -1, 'mixer-lanes must exist');

  assert.ok(ruler > lanesWrapStart && clipTimeRow > lanesWrapStart, 'ruler and clip-time-row must be inside mixer-lanes-wrap');
  assert.ok(lanes > lanesWrapStart && lanes < lanesWrapEnd, 'mixer-lanes must be inside mixer-lanes-wrap');

  assert.ok(clipTimeRow < ruler && ruler < lanes, 'order must be clip-time-row < ruler < lanes');
});

test('mixer-mix-row is inside mixer-lanes-wrap, after mixer-lanes', () => {
  const lanesWrapStart = panel.indexOf('className="mixer-lanes-wrap"');
  const lanes = panel.indexOf('className="mixer-lanes"');
  const mixRow = panel.indexOf('className="mixer-mix-row"');
  const lanesWrapEnd = panel.indexOf('</div>', lanes) + 6; // rough end of lanes-wrap

  assert.ok(mixRow > -1, 'mixer-mix-row must exist');
  assert.ok(mixRow > lanesWrapStart, 'mixer-mix-row must be inside mixer-lanes-wrap');
  assert.ok(lanes < mixRow, 'mixer-mix-row must come after mixer-lanes');
});

test('mixer-range-times sits in the readout row, not absolutely positioned', () => {
  const ruler = panel.indexOf('className="mixer-ruler"');
  const rulerEnd = panel.indexOf('</div>', ruler) + 6;
  const rangeTimesInRuler = panel.slice(ruler, rulerEnd).includes('mixer-range-times');
  assert.equal(rangeTimesInRuler, false, 'mixer-range-times must not be inside mixer-ruler');

  const lanesWrapStart = panel.indexOf('className="mixer-lanes-wrap"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const rangeTimes = panel.indexOf('className="mixer-range-times"');

  assert.ok(rangeTimes > -1, 'mixer-range-times must exist');
  assert.ok(rangeTimes > lanesWrapStart, 'mixer-range-times must be inside mixer-lanes-wrap');
  assert.ok(rangeTimes > clipTimeRow, 'mixer-range-times must be inside clip-time-row (above the ruler)');
  assert.ok(rangeTimes < ruler, 'mixer-range-times must come before the ruler');

  assert.match(css, /\.mixer-range-times\s*\{[^}]*justify-self:\s*start/);
  assert.equal(/\.mixer-range-times\s*\{[^}]*position:\s*absolute/.test(css), false, 'range-times must not be absolutely positioned');
  assert.match(css, /\.mixer-range-times\s*\{[^}]*line-height:\s*10px/);
  assert.match(css, /\.mixer-range-times\s*\{[^}]*font-size:\s*10px/);
});

test('mixer-lanes-wrap gap is 0', () => {
  assert.match(css, /\.mixer-lanes-wrap\s*\{[^}]*gap:\s*0\b/);
});

test('mixer-head-spacer height accounts for readout (VOICE head aligns with voice lane)', () => {
  assert.match(css, /\.mixer-head-spacer\s*\{[^}]*height:\s*calc\(var\(--mixer-readout-height\) \+ var\(--mixer-ruler-height\)\)/);
  assert.match(css, /\.mixer-head-spacer\s*\{[^}]*margin-bottom:\s*0\b/);
  assert.match(css, /\.mixer-lanes-wrap \.clip-time-row\s*\{[^}]*height:\s*var\(--mixer-readout-height\)/);
  assert.match(css, /\.mixer-ruler\s*\{[^}]*height:\s*var\(--mixer-ruler-height\)/);
});
