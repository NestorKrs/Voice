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

test('hint text appears once, unconditional, inside the static sfx content box', () => {
  const text = 'CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS';
  assert.equal(count(panel, text), 1, 'exact hint text must appear once');
  const at = panel.indexOf('<div className="mixer-sfx-hint"');
  assert.ok(at > -1, 'hint element exists');
  const line = panel.slice(panel.lastIndexOf('\n', at), panel.indexOf('\n', at));
  assert.ok(line.includes('aria-hidden="true"'), 'hint is aria-hidden');
  assert.ok(!line.includes('sfxClips'), 'hint is not conditioned on clips');
  assert.ok(!line.includes('mixView'), 'hint is not conditioned on the view');
  const contentAt = panel.indexOf('className="mixer-sfx-content"');
  assert.ok(contentAt > -1 && contentAt < at, 'hint sits inside mixer-sfx-content');
  const between = panel.slice(contentAt, at);
  assert.ok(between.includes('mixer-sfx-block'), 'blocks are siblings inside the same content box');
});

test('hint CSS rule exists once with accent, click-through and no colour literal', () => {
  assert.equal(count(css, '.mixer-sfx-hint {'), 1, 'hint rule exists once');
  const at = css.indexOf('.mixer-sfx-hint {');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('var(--accent)'), 'teal via var(--accent)');
  assert.ok(rule.includes('pointer-events: none'), 'click-through');
  assert.ok(rule.includes('user-select: none'), 'unselectable');
  assert.ok(rule.includes('opacity: 0.6'), 'opacity 0.6');
  assert.ok(rule.includes('letter-spacing: 0.12em'), 'letter spacing');
  assert.ok(rule.includes('font-size: 11px'), 'font size');
  assert.ok(rule.includes('font-weight: 600'), 'font weight');
  assert.ok(rule.includes('position: absolute'), 'absolute in the lane box');
  assert.ok(rule.includes('top: 70px') && rule.includes('bottom: 0'), 'pins the hint to the bottom SFX row');
  assert.ok(rule.includes('left: 0') && rule.includes('right: 0'), 'spans the lane width so it can center');
  assert.ok(!rule.includes('#'), 'no colour literal in the hint rule');
  const zAt = rule.indexOf('z-index:');
  assert.ok(zAt > -1, 'z-index present');
  const z = Number(rule.slice(zAt + 'z-index:'.length).trim().split(';')[0].split('}')[0]);
  assert.ok(z > 0 && z < 6, 'hint z-index is below fade handles (6), got ' + z);
});

test('hint is pinned to the bottom lane and centered both ways', () => {
  const at = css.indexOf('.mixer-sfx-hint {');
  assert.ok(at > -1, 'hint rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('top: 70px'), 'hint starts at the second SFX row');
  assert.ok(rule.includes('bottom: 0'), 'hint ends at the lane bottom');
  assert.ok(rule.includes('left: 0') && rule.includes('right: 0'), 'hint spans the lane width');
  assert.ok(rule.includes('align-items: center'), 'hint is vertically centered');
  assert.ok(rule.includes('justify-content: center'), 'hint is horizontally centered');
  assert.ok(rule.includes('text-align: center'), 'hint text is centered');
  assert.ok(!rule.includes('padding-bottom'), 'hint does not use padding to sit low');
  const emptyAt = css.indexOf('.mixer-lane-empty {');
  assert.ok(emptyAt > -1, 'empty state rule exists');
  const emptyRule = css.slice(emptyAt, css.indexOf('}', emptyAt));
  assert.ok(emptyRule.includes('align-items: center'), 'empty message stays centered');
});

test('hint work adds no speech request', () => {
  assert.ok(!panel.includes('requestSpeech'));
  assert.ok(!panel.includes('counter.'));
});
