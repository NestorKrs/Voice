import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('signedOffsetText guards against non-finite values', () => {
  assert.match(panel, /signedOffsetText = \(seconds\) => \{/);
  assert.match(panel, /if \(!Number\.isFinite\(seconds\)\) return ''/);
});

test('mixer-head-wrap and mixer-head-left rules are removed', () => {
  assert.ok(!css.includes('.mixer-head-wrap {'), '.mixer-head-wrap rule must be removed');
  assert.ok(!css.includes('.mixer-head-left {'), '.mixer-head-left rule must be removed');
});

test('no mixer-head-name remains; lane titles live under their lanes in teal', () => {
  assert.equal(css.includes('.mixer-head-name'), false, 'head-name rules must be removed');
  assert.equal(css.includes('.mixer-music-title'), false, 'head music-title rule must be removed');
  assert.equal(panel.includes('mixer-head-name'), false, 'no head name span may remain');
  assert.equal(panel.includes('mixer-music-title'), false, 'no head music title may remain');
  const accentRule = css.split('\n').find(l => l.includes('.mixer-track-name-accent {'));
  assert.ok(accentRule && accentRule.includes('color: var(--accent)'), 'SFX and MUSIC lane titles must be teal');
  assert.ok(panel.includes('mixer-track-name mixer-track-name-accent'), 'SFX and MUSIC titles use the accent class');
});

test('mixer-head-group is inline-flex with nowrap', () => {
  const groupRule = css.split('\n').find(l => l.includes('.mixer-head-group {'));
  assert.ok(groupRule, '.mixer-head-group rule must exist');
  assert.ok(groupRule.includes('display: inline-flex'), 'must have display: inline-flex');
  assert.ok(groupRule.includes('align-items: center'), 'must have align-items: center');
  assert.ok(groupRule.includes('gap: 12px'), 'must have gap: 12px');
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

test('the music file name sits teal under the music lane; the length sits under the music', () => {
  assert.equal(panel.includes('mixer-head-name'), false, 'no head name may remain');
  assert.equal(panel.includes('mixer-music-title'), false, 'no head music title may remain');
  assert.match(panel, /mixer-track-name mixer-track-name-accent">MUSIC<\/span>/);
  assert.match(panel, /className="mixer-music-name" title=\{musicInfo\.name\}/);
  const nameAt = panel.indexOf('mixer-music-name');
  const loopAt = panel.indexOf('aria-label="Loop the music');
  assert.ok(nameAt > loopAt && loopAt > -1, 'the file name sits after the music icons, not at the row start');
  assert.equal(panel.includes('mixer-music-duration'), false, 'no duration span may remain in the top row');
  assert.equal(css.includes('.mixer-music-duration'), false, 'the old duration rule must be gone');
  assert.match(panel, /className="mixer-music-length" title="Music length"/);
  assert.match(panel, /formatTime\(musicInfo\.total, musicInfo\.rate\)/);
  const lenAt = panel.indexOf('mixer-music-length');
  const controlsAt = panel.lastIndexOf('mixer-track-controls', panel.indexOf('aria-label="Loop the music'));
  assert.ok(lenAt > controlsAt && controlsAt > -1, 'the length sits in/under the music track controls');
  const lenRule = css.split('\n').find((l) => l.includes('.mixer-music-length {'));
  assert.ok(lenRule && lenRule.includes('margin-left: auto'), 'length is pushed to the right bottom side');
});