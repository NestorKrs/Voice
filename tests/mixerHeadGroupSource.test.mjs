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

test('the source select, Choose File and Close form one wrapper', () => {
  const groupAt = app.indexOf('className="mixer-head-wrap"');
  const slotAt = app.indexOf('className="reader-head-slot"', groupAt);
  const closeAt = app.indexOf('aria-label="Close mixer"', groupAt);
  assert.ok(groupAt > -1, 'the mixer head wrapper must exist');
  assert.ok(slotAt > groupAt, 'the portal slot must be inside the wrapper');
  assert.ok(closeAt > slotAt, 'Close must follow the slot inside the wrapper');
  const selectAt = mixer.indexOf('className="editor-scope-select"');
  const chooseAt = mixer.indexOf('>Choose File<', selectAt);
  const groupOpen = mixer.indexOf('className="mixer-head-group"', selectAt - 200);
  assert.ok(groupOpen > -1 && groupOpen < selectAt, 'the select must sit in the head group');
  assert.ok(chooseAt > selectAt, 'Choose File must follow the select in the same group');
  const groupClose = mixer.indexOf('</span>', chooseAt);
  assert.ok(groupClose > chooseAt, 'the group must close after Choose File');
});

test('the head group CSS has no space-between or margin auto between the controls', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-head-group {'));
  assert.ok(rule, 'the .mixer-head-group rule must exist');
  assert.ok(!rule.includes('space-between'), 'the group must not use space-between');
  assert.ok(!rule.includes('margin-left: auto'), 'the group must not push a control with margin auto');
  const wrap = css.split('\n').find((l) => l.includes('.mixer-head-wrap {'));
  assert.ok(wrap && !wrap.includes('space-between'), 'the wrapper must not use space-between');
});