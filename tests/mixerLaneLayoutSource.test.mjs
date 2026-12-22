import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the three lanes share one CSS height variable and one gap', () => {
  const lanes = css.split('\n').find((line) => line.includes('.mixer-lanes {'));
  assert.ok(lanes, '.mixer-lanes rule exists');
  assert.ok(lanes.includes('--mixer-lane-h'), 'the lane height is one variable');
  assert.ok(lanes.includes('grid-template-rows: repeat(var(--mixer-lane-count), var(--mixer-lane-h))'), 'the grid uses that variable');
  assert.ok(lanes.includes('--mixer-lane-gap: 16px'), 'the gap is one variable');
  assert.equal((css.match(/minmax\(123\.2px, 1fr\)/g) || []).length, 0, 'the old per-lane minmax is gone');
});

test('the SFX block height comes from the measured two-row split, not a fixed 66px', () => {
  const block = css.split('\n').find((line) => line.includes('.mixer-sfx-block {'));
  assert.ok(block, '.mixer-sfx-block rule exists');
  assert.equal(block.includes('height:'), false, 'no fixed block height in CSS');
  assert.ok(panel.includes('sfxRow.blockHeight'), 'the JSX uses the measured block height');
  assert.ok(panel.includes('sfxRow.tops['), 'the JSX uses the measured row tops');
  assert.equal(panel.includes('SFX_ROW_HEIGHT'), false, 'the old fixed row constant is gone');
  assert.equal(panel.includes('getSfxRowTop'), false, 'the old row helper is gone');
});

test('the music clip fills the lane and the name and length sit inside it', () => {
  assert.equal(panel.includes('className="mixer-fade-strip"'), false, 'no fade strip');
  assert.equal(panel.includes('className="mixer-wave-box"'), false, 'no wave box');
  assert.ok(panel.includes('className="mixer-music-name"'), 'the name is inside the clip');
  assert.ok(panel.includes('className="mixer-music-length"'), 'the length is inside the clip');
  assert.ok(panel.includes('mixer-music-block'), 'the music clip exists');
  assert.equal(panel.includes('mixer-lane-caption-name" title={musicInfo'), false, 'music no longer uses the lane caption');
  assert.ok(css.includes('.mixer-music-name {'), 'the name rule exists');
  assert.ok(css.includes('.mixer-music-length {'), 'the length rule exists');
});