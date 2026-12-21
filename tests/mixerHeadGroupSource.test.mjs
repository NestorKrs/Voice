import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixer = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the "Voice:" label is gone from the Mixer', () => {
  assert.ok(!mixer.includes('Voice:'), 'MixerPanel must not render a "Voice:" label');
});

test('the voice length is a bare time span titled "Voice length" inside the voice controls row', () => {
  const at = mixer.indexOf('title="Voice length"');
  assert.ok(at > -1, 'the voice length span must exist');
  const rowStart = mixer.lastIndexOf('mixer-track-controls', at);
  const sliderAt = mixer.lastIndexOf('aria-label="Voice volume"', at);
  assert.ok(rowStart > -1 && sliderAt > rowStart, 'the span must sit in the voice controls row');
  assert.ok(at > sliderAt, 'the span must come after the volume slider');
  const before = mixer.slice(Math.max(0, at - 80), at);
  assert.ok(!before.includes('Voice:'), 'no "Voice:" text may precede the span');
});

test('the source select and Download are in mixer-head-group in portal, with no Choose File button', () => {
  const portalStart = mixer.indexOf('{headSlot ? createPortal(');
  const portalEnd = mixer.indexOf(', headSlot) : null}', portalStart);
  const portal = mixer.slice(portalStart, portalEnd);
  // Portal should have only mixer-head-group (the music title lives under the music lane)
  assert.equal(portal.includes('mixer-head-name'), false, 'portal must have no head name');
  assert.ok(portal.includes('mixer-head-group'), 'portal must have mixer-head-group');
  // In mixer-head-group: select and Download button
  const groupStart = portal.indexOf('mixer-head-group');
  const groupEnd = portal.indexOf('</span>', groupStart);
  const group = portal.slice(groupStart, groupEnd);
  assert.ok(group.includes('<ChunkStrip options={scopeOptions}'), 'group must have the part buttons');
  assert.ok(group.includes('>Download</button>'), 'group must have the Download button');
  assert.equal(group.includes('Choose File'), false, 'group must have no Choose File button');
});

test('Close button is in App.jsx fixed studio head actions, not in portal', () => {
  const fixedStart = app.indexOf('{mixerOpen || editorOpen ? (');
  const fixedEnd = app.indexOf(') : libraryOpen && !editorOpen ? (', fixedStart);
  assert.ok(fixedStart > 0 && fixedEnd > fixedStart, 'the fixed studio head actions zone exists');
  const fixedBlock = app.slice(fixedStart, fixedEnd);
  assert.ok(fixedBlock.includes('reader-head-slot'), 'fixed block must have reader-head-slot');
  assert.ok(fixedBlock.includes('Close tag library'), 'fixed block must have the Tag library Close label');
  assert.ok(!fixedBlock.includes('Close mixer'), 'fixed block has no Mixer Close label');
  assert.ok(!fixedBlock.includes('mixerOpen ? closeMixer'), 'fixed block has no mode Close binding');
  // Portal in MixerPanel.jsx should NOT have Close button
  const portalStart = mixer.indexOf('{headSlot ? createPortal(');
  const portalEnd = mixer.indexOf(', headSlot) : null}', portalStart);
  const portal = mixer.slice(portalStart, portalEnd);
  assert.ok(!portal.includes('Close mixer'), 'portal must not have Close button');
  assert.ok(!portal.includes('close-editor-btn'), 'portal must not have close-editor-btn');
});

test('the head group CSS has no space-between or margin auto between the controls', () => {
  const groupRule = css.split('\n').find(l => l.includes('.mixer-head-group {'));
  assert.ok(groupRule, 'the .mixer-head-group rule must exist');
  assert.ok(!groupRule.includes('space-between'), 'the group must not use space-between');
  assert.ok(!groupRule.includes('margin-left: auto'), 'the group must not push a control with margin auto');
  // No .mixer-head-wrap rule should exist
  const wrapRule = css.split('\n').find(l => l.includes('.mixer-head-wrap {'));
  assert.ok(!wrapRule, 'the .mixer-head-wrap rule must not exist');
});