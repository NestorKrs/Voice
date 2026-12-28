import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appJsx = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const mixerJsx = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const laneHeader = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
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

test('no mixer-head-name remains; track numbers are hidden accessibly', () => {
  assert.equal(css.includes('.mixer-head-name'), false, 'head-name rules must be gone');
  assert.equal(mixerJsx.includes('mixer-head-name'), false, 'no head name span may remain');
  assert.ok(mixerJsx.includes('label={null}'), 'track numbers are hidden from the visible header');
  assert.ok(mixerJsx.includes('aria-label={"Duck track " + track.track}'), 'track Duck retains its numbered accessible label');
  assert.ok(mixerJsx.includes('mixer-track-head-name'), 'the header renders the shared title class');
  assert.ok(laneHeader.includes('mixer-track-head-name'), 'LaneHeader owns the voice title class');
  assert.ok(mixerJsx.includes('label="VOICE"'), 'the Mixer passes VOICE to the lane header');
  assert.equal((mixerJsx.match(/mixer-track-head-name">VOICE<\/span>/g) || []).length, 0, 'the voice title is not duplicated inline');
  const headNameRule = css.split('\n').find((l) => l.startsWith('.mixer-track-head-name {'));
  assert.ok(headNameRule && headNameRule.includes('color: var(--text-faint, #6a7078)'), 'header titles are faint');
});

test("clip editor's .clip-head-actions rule still exists", () => {
  assert.ok(css.includes('.clip-head-actions {'), '.clip-head-actions rule must exist');
});

test('slot and Close are not wrapped in a Mixer-only span in App.jsx', () => {
  // The fixed studio actions block holds the slot and Close directly (no wrapper span)
  const fixedStart = appJsx.indexOf('{mixerOpen || editorOpen ? (');
  const fixedEnd = appJsx.indexOf(') : (libraryOpen || modelsOpen) && !editorOpen ? (', fixedStart);
  assert.ok(fixedStart > 0 && fixedEnd > fixedStart, 'the fixed studio head actions zone exists');
  const fixedBlock = appJsx.slice(fixedStart, fixedEnd);
  assert.ok(!fixedBlock.includes('mixer-head-wrap'), 'the fixed block must not wrap slot and Close in mixer-head-wrap');
  assert.ok(fixedBlock.includes('reader-head-slot'), 'the fixed block must have reader-head-slot');
  assert.ok(fixedBlock.includes('close-editor-btn'), 'the fixed block must carry the Tag library Close');
  assert.ok(fixedBlock.includes('Close tag library'), 'the fixed block must carry the Tag library Close label');
  assert.ok(!fixedBlock.includes('Close mixer'), 'the fixed block must not carry a Mixer Close label');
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