import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const laneHeader = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('signedOffsetText guards against non-finite values', () => {
  assert.match(panel, /signedOffsetText = \(seconds\) => \{/);
  assert.match(panel, /if \(!Number\.isFinite\(seconds\)\) return ''/);
});

test('mixer-head-wrap and mixer-head-left rules are removed', () => {
  assert.ok(!css.includes('.mixer-head-wrap {'), '.mixer-head-wrap rule must be removed');
  assert.ok(!css.includes('.mixer-head-left {'), '.mixer-head-left rule must be removed');
});

test('no mixer-head-name remains; each track header shows its number faint', () => {
  assert.equal(css.includes('.mixer-head-name'), false, 'head-name rules must be removed');
  assert.equal(css.includes('.mixer-music-title'), false, 'head music-title rule must be removed');
  assert.equal(panel.includes('mixer-head-name'), false, 'no head name span may remain');
  assert.equal(panel.includes('mixer-music-title'), false, 'no head music title may remain');
  assert.ok(laneHeader.includes('mixer-track-head-name'), 'LaneHeader owns the voice title class');
  assert.ok(panel.includes('label="VOICE"'), 'the Mixer passes VOICE to the lane header');
  assert.equal((panel.match(/mixer-track-head-name">VOICE<\/span>/g) || []).length, 0, 'the voice title is not duplicated inline');
  assert.ok(panel.includes('label={null}'), 'track numbers are hidden from the visible header');
  assert.ok(panel.includes("title={'Duck track ' + track.track}"), 'track titles retain their number');
  assert.ok(panel.includes("title={'Loop track ' + track.track}"), 'Loop titles retain their number');
  assert.ok(panel.includes('mixer-track-head-name'), 'the header renders the shared title class');
  const accentRule = css.split('\n').find((l) => l.startsWith('.mixer-track-head-name {'));
  assert.ok(accentRule && accentRule.includes('color: var(--text-faint, #6a7078)'), 'the header title is faint');
});

test('mixer-head-group is inline-flex with nowrap', () => {
  const groupRule = css.split('\n').find(l => l.includes('.mixer-head-group {'));
  assert.ok(groupRule, '.mixer-head-group rule must exist');
  assert.ok(groupRule.includes('display: inline-flex'), 'must have display: inline-flex');
  assert.ok(groupRule.includes('align-items: center'), 'must have align-items: center');
  assert.ok(groupRule.includes('gap: 8px'), 'must have gap: 8px');
  assert.ok(groupRule.includes('flex: none'), 'must have flex: none');
  assert.ok(groupRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
});

test('mixer-head-group button has white-space: nowrap', () => {
  const btnRule = css.split('\n').find(l => l.includes('.mixer-head-group button'));
  assert.ok(btnRule, '.mixer-head-group button rule must exist');
  assert.ok(btnRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
});

test('mixer-head-group select has flex, min-width, max-width, ellipsis', () => {
  const selectRule = css.split('\n').find(l => l.includes('.mixer-head-group select'));
  assert.ok(selectRule, '.mixer-head-group select rule must exist');
  assert.ok(selectRule.includes('flex: 0 1 auto'), 'must have flex: 0 1 auto');
  assert.ok(selectRule.includes('min-width: 0'), 'must have min-width: 0');
  assert.ok(selectRule.includes('max-width: 280px'), 'must have max-width: 280px');
  assert.ok(selectRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
  assert.ok(selectRule.includes('text-overflow: ellipsis'), 'must have text-overflow: ellipsis');
  assert.ok(selectRule.includes('color: var(--muted)'), 'must have muted color');
});

test('reader-head-slot is not positioned in mixer mode, so the centred title resolves against the head row', () => {
  const slotRule = css.split('\n').find(l => l.includes('.app.mixer-mode .reader-head-slot'));
  assert.equal(slotRule, undefined, 'no positioned slot rule may exist in mixer mode');
  const headRule = css.split('\n').find(l => l.includes('.panel-head {'));
  assert.ok(headRule && headRule.includes('position: relative'), 'panel-head is the containing block');
});

test('clip editor head rules unchanged', () => {
  assert.match(css, /\.reader-head-titles \{/);
  assert.match(css, /\.reader-head-slot \{/);
  assert.match(css, /\.clip-head-actions \{/);
  const readerHeadTitles = css.slice(css.indexOf('.reader-head-titles'), css.indexOf('.reader-head-titles') + 200);
  assert.equal(readerHeadTitles.includes('grid-template-columns'), false, 'clip editor head must not have grid layout');
  const clipHeadActions = css.slice(css.indexOf('.clip-head-actions'), css.indexOf('.clip-head-actions') + 200);
  assert.equal(clipHeadActions.includes('grid-template-columns'), false, 'clip editor head must not have grid layout');
});

test('the MUSIC header keeps its label and icons; the file name and length sit inside the clip', () => {
  assert.equal(panel.includes('mixer-head-name'), false, 'no head name may remain');
  assert.equal(panel.includes('mixer-music-title'), false, 'no head music title may remain');
  assert.ok(panel.includes('label={null}'), 'track numbers are hidden from the visible header');
  assert.ok(panel.includes("title={'Duck track ' + track.track}"), 'track titles retain their number');
  assert.ok(panel.includes("title={'Loop track ' + track.track}"), 'Loop titles retain their number');
  assert.equal(panel.includes('mixer-music-name" title={musicInfo.name}'), false, 'the header file name is gone; the clip carries it');
  assert.equal(panel.includes('mixer-music-length" title="Music length"'), false, 'the header length is gone; the clip carries it');
  assert.ok(panel.includes('title={record.name}'), 'the clip carries the name as its title');
  assert.ok(panel.includes('className="mixer-sfx-name"'), 'the clip name span is inside the clip');
  assert.equal(panel.includes('mixer-music-block'), false, 'there is no separate music block');
  assert.equal(panel.includes('mixer-music-duration'), false, 'no duration span may remain in the top row');
  assert.equal(css.includes('.mixer-music-duration'), false, 'the old duration rule must be gone');
});