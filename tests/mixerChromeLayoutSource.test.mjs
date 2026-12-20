import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

test('the timer chip is inside mixer-timeline-rows, above the lanes, and the ruler sits above the lanes', () => {
  const timelineRows = panel.indexOf('className="mixer-timeline-rows"');
  const lanesWrap = panel.indexOf('className="mixer-lanes-wrap"');
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const lanes = panel.indexOf('className="mixer-lanes"');

  assert.ok(timelineRows > -1, 'mixer-timeline-rows must exist');
  assert.ok(lanesWrap > -1, 'mixer-lanes-wrap must exist');
  assert.ok(ruler > -1, 'mixer-ruler must exist');
  assert.ok(clipTimeRow > -1, 'clip-time-row must exist');
  assert.ok(lanes > -1, 'mixer-lanes must exist');

  assert.ok(clipTimeRow > timelineRows, 'the timer chip is inside mixer-timeline-rows');
  assert.ok(clipTimeRow < lanesWrap, 'the timer chip is above the lanes wrap');
  assert.ok(lanesWrap > timelineRows, 'the lanes wrap is inside mixer-timeline-rows');
  assert.ok(ruler > lanesWrap && lanes > ruler, 'ruler is above lanes inside the lanes wrap');
});

test('mixer-mix-row is inside mixer-timeline-rows, after mixer-lanes', () => {
  const timelineRows = panel.indexOf('className="mixer-timeline-rows"');
  const lanes = panel.indexOf('className="mixer-lanes"');
  const mixRow = panel.indexOf('className="mixer-mix-row"');

  assert.ok(timelineRows > -1, 'mixer-timeline-rows must exist');
  assert.ok(mixRow > -1, 'mixer-mix-row must exist');
  assert.ok(mixRow > lanes, 'mixer-mix-row must come after mixer-lanes');
  assert.ok(mixRow > timelineRows, 'mixer-mix-row is inside mixer-timeline-rows');
});

test('mixer-range-times sits in the ruler row spacer on the ruler line, before the ruler, not absolutely positioned', () => {
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  const rangeTimesInRuler = panel.slice(ruler, panel.indexOf('</div>', ruler) + 6).includes('mixer-range-times');
  assert.equal(rangeTimesInRuler, false, 'mixer-range-times must not be inside mixer-ruler');

  const chipRowStart = panel.indexOf('className="mixer-chip-row"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const rulerSpacer = panel.indexOf('className="mixer-ruler-spacer"');
  const rangeTimes = panel.indexOf('className="mixer-range-times"');

  assert.ok(rangeTimes > -1, 'mixer-range-times must exist');
  assert.ok(rulerSpacer > -1, 'the ruler spacer must exist');
  assert.ok(rangeTimes > rulerSpacer, 'mixer-range-times must be inside the ruler spacer');
  assert.ok(rangeTimes < ruler, 'mixer-range-times must come before the ruler');
  assert.ok(rangeTimes > clipTimeRow, 'mixer-range-times must be below the timer chip row');
  assert.equal(rangeTimes > chipRowStart && rangeTimes < panel.indexOf('className="mixer-lanes-wrap"'), false, 'mixer-range-times must not be in the chip row');

  assert.match(css, /\.mixer-ruler-spacer\s*\{[^}]*align-items:\s*flex-end/);
  assert.match(css, /\.mixer-ruler-spacer\s*\{[^}]*height:\s*var\(--mixer-ruler-height\)/);
  assert.equal(/\.mixer-range-times\s*\{[^}]*position:\s*absolute/.test(css), false, 'range-times must not be absolutely positioned');
  assert.match(css, /\.mixer-range-times\s*\{[^}]*line-height:\s*10px/);
  assert.match(css, /\.mixer-range-times\s*\{[^}]*font-size:\s*10px/);
});

test('mixer-lanes-wrap gap is 6', () => {
  assert.match(css, /\.mixer-lanes-wrap\s*\{[^}]*gap:\s*6px\b/);
});

test('the VOICE head stretches and the chip row keeps the readout height', () => {
  assert.match(css, /\.mixer-track-head \{[^}]*align-self: stretch/);
  assert.match(css, /\.mixer-track-head\.is-short \{[^}]*height: auto/);
  assert.match(css, /\.mixer-chip-row \.clip-time-row \{[^}]*height: var\(--mixer-readout-height\)/);
  assert.match(css, /\.edit-ruler \{[^}]*height: 20px/);
  assert.match(css, /\.mixer-ruler \{[^}]*flex: none/);
});
