import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appJsx = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const mixerJsx = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('mixer-head-wrap and mixer-head-left appear nowhere in App.jsx and MixerPanel.jsx', () => {
  assert.ok(!appJsx.includes('mixer-head-wrap'), 'App.jsx must not contain mixer-head-wrap');
  assert.ok(!appJsx.includes('mixer-head-left'), 'App.jsx must not contain mixer-head-left');
  assert.ok(!mixerJsx.includes('mixer-head-wrap'), 'MixerPanel.jsx must not contain mixer-head-wrap');
  assert.ok(!mixerJsx.includes('mixer-head-left'), 'MixerPanel.jsx must not contain mixer-head-left');
});

test('.mixer-head-group has the nowrap rule', () => {
  const rule = css.split('\n').find(l => l.includes('.mixer-head-group {'));
  assert.ok(rule, '.mixer-head-group rule must exist');
  assert.ok(rule.includes('white-space: nowrap'), '.mixer-head-group must have white-space: nowrap');
});

test('no mixer-head-name remains; the track titles live in the header column in teal', () => {
  assert.equal(css.includes('.mixer-head-name'), false, 'head-name rules must be gone');
  assert.equal(mixerJsx.includes('mixer-head-name'), false, 'no head name span may remain');
  assert.ok(mixerJsx.includes('mixer-track-head-name">VOICE</span>'), 'the voice title is in the header');
  assert.ok(mixerJsx.includes('mixer-track-head-name">SFX</span>'), 'the SFX title is in the header');
  assert.ok(mixerJsx.includes('mixer-track-head-name">MUSIC</span>'), 'the MUSIC title is in the header');
  const headNameRule = css.split('\n').find((l) => l.includes('.mixer-track-head-name {'));
  assert.ok(headNameRule && headNameRule.includes('color: var(--accent)'), 'header titles must be teal');
});

test("clip editor's .clip-head-actions rule still exists", () => {
  assert.ok(css.includes('.clip-head-actions {'), '.clip-head-actions rule must exist');
});

test('slot and Close are not wrapped in a Mixer-only span in App.jsx', () => {
  // In mixerOpen branch, reader-head-slot and close-editor-btn should be direct children of panel-head (inside a fragment)
  const mixerOpenStart = appJsx.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = appJsx.indexOf(') : (', mixerOpenStart);
  const mixerOpenBlock = appJsx.slice(mixerOpenStart, mixerOpenEnd);
  // Should not have mixer-head-wrap
  assert.ok(!mixerOpenBlock.includes('mixer-head-wrap'), 'mixerOpen block must not wrap slot and Close in mixer-head-wrap');
  // Should have reader-head-slot
  assert.ok(mixerOpenBlock.includes('reader-head-slot'), 'mixerOpen block must have reader-head-slot');
  // Should have close-editor-btn with Close mixer
  assert.ok(mixerOpenBlock.includes('aria-label="Close mixer"'), 'mixerOpen block must have Close mixer button');
});

test('reader-head-slot is not positioned in mixer mode, so the centred title resolves against the head row', () => {
  const slotRule = css.split('\n').find(l => l.includes('.app.mixer-mode .reader-head-slot'));
  assert.equal(slotRule, undefined, 'no positioned slot rule may exist in mixer mode');
  const headRule = css.split('\n').find(l => l.includes('.panel-head {'));
  assert.ok(headRule && headRule.includes('position: relative'), 'panel-head is the containing block');
});

test('mixer-head-group select has flex 0 1 auto, min-width 0, max-width 280px', () => {
  const selectRule = css.split('\n').find(l => l.includes('.mixer-head-group select'));
  assert.ok(selectRule, '.mixer-head-group select rule must exist');
  assert.ok(selectRule.includes('flex: 0 1 auto'), 'must have flex: 0 1 auto');
  assert.ok(selectRule.includes('min-width: 0'), 'must have min-width: 0');
  assert.ok(selectRule.includes('max-width: 280px'), 'must have max-width: 280px');
  assert.ok(selectRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
  assert.ok(selectRule.includes('text-overflow: ellipsis'), 'must have text-overflow: ellipsis');
});

test('mixer-head-group button has white-space: nowrap', () => {
  const btnRule = css.split('\n').find(l => l.includes('.mixer-head-group button'));
  assert.ok(btnRule, '.mixer-head-group button rule must exist');
  assert.ok(btnRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
});