import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the Mixer renders the clip editor timer class above the ruler', () => {
  const timer = panel.indexOf('className="clip-time"');
  const ruler = panel.indexOf('className="mixer-ruler"');
  assert.ok(timer > -1, 'expected the clip-time timer');
  assert.ok(ruler > -1, 'expected the mixer ruler');
  assert.ok(timer < ruler, 'the timer must sit above the ruler');
});

test('the Mixer timeline takes the remaining width beside the folder panel', () => {
  // Retargeted 2026-12-09 (batch 20261209-2 task 5): the timeline now sits in
  // the .mixer-body row and grows horizontally (flex 1 1 auto, min-width 0)
  // beside the 260px folder panel; it must not grow vertically.
  const rule = css.split('\n').find((l) => l.includes('.mixer-timeline {'));
  assert.ok(rule, 'expected the .mixer-timeline rule');
  assert.ok(rule.includes('flex: 1 1 auto'), 'timeline takes the remaining row width: ' + rule.trim());
  assert.ok(rule.includes('min-width: 0'), 'timeline can shrink beside the panel');
  assert.ok(!/flex-grow|min-height/.test(rule), 'the timeline must not grow vertically: ' + rule.trim());
  assert.ok(css.includes('.mixer-body {'), 'body row exists');
  assert.ok(css.includes('width: 260px'), 'folder column is 260px');
});

test('the Duck row sits 12px below the music controls', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-mix-row {'));
  assert.ok(rule.includes('margin-top: 12px;'), 'the mix row must carry the 12px spacing: ' + rule.trim());
});

test('the music name truncates under its lane and keeps the full name in the title', () => {
  const nameRule = css.split('\n').find((l) => l.includes('.mixer-track-name {') && l.includes('text-overflow'));
  assert.ok(nameRule.includes('text-overflow: ellipsis;'), 'the name must ellipsize');
  const line = panel.split('\n').find((l) => l.includes('mixer-music-name'));
  assert.ok(line, 'expected the under-lane music name line');
  assert.ok(line.includes('title={musicInfo.name}'), 'the full name must stay in the title attribute');
});

test('slider-bubble appears only where the Mixer defines the markup', () => {
  const uses = panel.match(/slider-bubble/g) || [];
  const defs = panel.match(/className="slider-bubble"/g) || [];
  assert.ok(uses.length > 0, 'expected the track sliders to use the bubble');
  assert.equal(uses.length, defs.length, 'every slider-bubble use must be a markup definition in this file');
});