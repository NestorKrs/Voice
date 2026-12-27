// retargeted 20261227-5: the lanes are one flex column and the six tracks share one box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the lanes are one flex column and the six tracks share one box', () => {
  const lanes = css.split('\n').find((line) => line.includes('.mixer-lanes {'));
  assert.ok(lanes, '.mixer-lanes rule exists');
  assert.ok(lanes.includes('--mixer-lane-h'), 'the lane height is one variable');
  assert.ok(lanes.includes('display: flex'), 'the lanes are a flex column, not an equal-height grid');
  assert.ok(lanes.includes('flex-direction: column'), 'the lanes stack vertically');
  assert.ok(lanes.includes('--mixer-lane-gap: 16px'), 'the gap is one variable');
  assert.ok(lanes.includes('overflow: hidden'), 'no lane scrolling');
  assert.equal((css.match(/minmax\(123\.2px, 1fr\)/g) || []).length, 0, 'the old per-lane minmax is gone');
  assert.ok(css.includes('.mixer-track-box'), 'the six tracks are one box');
  assert.ok(css.includes('border-bottom: 1px solid var(--line'), 'the box splits into tracks with thin divider lines');
});

test('the SFX block height comes from the block geometry, not a fixed 66px', () => {
  assert.equal(panel.includes('SFX_ROW_HEIGHT'), false, 'the old fixed row constant is gone');
  assert.equal(panel.includes('getSfxRowTop'), false, 'the old row helper is gone');
  assert.ok(panel.includes('const getSfxBlock ='), 'the block geometry helper exists');
  assert.ok(panel.includes("height: '100%'"), 'the block fills its lane');
});

test('the music clip fills the lane and the name sits inside it', () => {
  assert.equal(panel.includes('className="mixer-fade-strip"'), false, 'no fade strip');
  assert.equal(panel.includes('className="mixer-wave-box"'), false, 'no wave box');
  assert.ok(panel.includes('className="mixer-sfx-name"'), 'the name is inside the clip');
  assert.ok(panel.includes('title={record.name}'), 'the clip carries its name as a title');
  assert.equal(panel.includes('mixer-music-block'), false, 'there is no separate music block');
  assert.equal(panel.includes('mixer-music-name"'), false, 'no music name element');
  assert.equal(panel.includes('mixer-music-length"'), false, 'no music length element');
  assert.ok(panel.includes('mixer-sfx-block'), 'every clip is the shared block');
  assert.ok(panel.includes('height: \'100%\''), 'the clip fills its lane');
});