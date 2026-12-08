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

test('the Mixer timeline no longer spreads to fill the panel', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-timeline {'));
  assert.ok(rule, 'expected the .mixer-timeline rule');
  assert.equal(/flex:\s*1|flex-grow|min-height/.test(rule), false, 'the timeline must not grow: ' + rule.trim());
});

test('the Duck row sits 12px below the music controls', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-mix-row {'));
  assert.ok(rule.includes('margin-top: 12px;'), 'the mix row must carry the 12px spacing: ' + rule.trim());
});

test('the music name truncates under its lane and keeps the full name in the title', () => {
  const nameRule = css.split('\n').find((l) => l.includes('.mixer-track-name {') && l.includes('text-overflow'));
  assert.ok(nameRule.includes('text-overflow: ellipsis;'), 'the name must ellipsize');
  const line = panel.split('\n').find((l) => l.includes('mixer-track-name-accent') && l.includes('musicInfo.name'));
  assert.ok(line, 'expected the under-lane music name line');
  assert.ok(line.includes('title={musicInfo ? musicInfo.name : undefined}'), 'the full name must stay in the title attribute');
});

test('slider-bubble appears only where the Mixer defines the markup', () => {
  const uses = panel.match(/slider-bubble/g) || [];
  const defs = panel.match(/className="slider-bubble"/g) || [];
  assert.ok(uses.length > 0, 'expected the track sliders to use the bubble');
  assert.equal(uses.length, defs.length, 'every slider-bubble use must be a markup definition in this file');
});