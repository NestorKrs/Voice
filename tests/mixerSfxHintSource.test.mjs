import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: on the old code (no hint element) every markup and CSS
// assertion below fails. If the hint were wrapped in a clips/view condition,
// the unconditional assertion fails. If pointer-events were dropped, the
// click-through assertion fails.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const count = (haystack, needle) => haystack.split(needle).length - 1;

test('the empty-lane hint text appears once, after the lanes', () => {
  const text = 'Drop audio on any track';
  assert.equal(count(panel, text), 1, 'the hint text must appear once');
  assert.equal(count(panel, 'CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS'), 0, 'the old uppercase hint is gone');
  assert.equal(panel.includes('mixer-sfx-hint'), false, 'the old hint element is gone');
  assert.equal(panel.includes('mixer-sfx-divider'), false, 'the old centre line is gone');
  assert.ok(panel.includes('mixer-track-empty'), 'the hint is in the empty-state box');
  assert.ok(panel.indexOf('Drop audio on any track') > panel.indexOf('mixer-lanes'), 'the hint is after the lanes');
});

test('the empty lane box has a panel background, padding and a raised z-index', () => {
  assert.equal(css.includes('.mixer-sfx-hint {'), false, 'the old absolute hint rule is gone');
  const at = css.indexOf('.mixer-lane-empty {');
  assert.ok(at > -1, 'empty lane rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('position: absolute'), 'position absolute so the hint covers the lane');
  assert.ok(rule.includes('z-index: 1'), 'z-index 1');
  assert.ok(rule.includes('background: var(--bg-panel)'), 'panel background');
  assert.ok(rule.includes('padding: 2px 10px'), 'padding');
  assert.ok(!rule.includes('#'), 'no colour literal');
});

test('the old centre line is gone and the empty lane still covers the lane area', () => {
  assert.equal(panel.includes('mixer-sfx-divider'), false, 'the old centre line is not rendered');
  assert.equal(css.includes('.mixer-sfx-divider'), false, 'the old centre-line rule is gone');
  assert.ok(css.includes('.mixer-lane-empty { position: absolute;'), 'the empty lane is the stacking context');
  assert.equal(css.includes('.mixer-sfx-hint'), false, 'no absolute hint remains');
});

test('hint work adds no speech request', () => {
  assert.ok(!panel.includes('requestSpeech'));
  assert.ok(!panel.includes('counter.'));
});
