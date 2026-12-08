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

test('mixer-head-name centered with absolute positioning and media fallback', () => {
  // Base rule (for non-mixer mode, e.g. clip editor)
  const baseRule = css.split('\n').find(l => l.trim().startsWith('.mixer-head-name {'));
  assert.ok(baseRule, '.mixer-head-name base rule must exist');
  assert.ok(baseRule.includes('display: inline-flex'), 'base must have display: inline-flex');
  assert.ok(baseRule.includes('flex: 1 1 0'), 'base must have flex: 1 1 0');
  assert.ok(baseRule.includes('min-width: 0'), 'base must have min-width: 0');
  assert.ok(baseRule.includes('color: var(--accent)'), 'base must have accent color');
  assert.ok(baseRule.includes('font-size: 12px'), 'base must have font-size 12px');
  const baseRules = css.split('\n').filter(l => l.trim().startsWith('.mixer-head-name {'));
  assert.equal(baseRules.length, 1, 'exactly one base head-name rule');
  const titleRules = css.split('\n').filter(l => l.trim().startsWith('.mixer-head-name .mixer-music-title {'));
  assert.equal(titleRules.length, 1, 'exactly one head-name title rule');

  // Mixer mode rule: absolute positioning
  const mixerRule = css.split('\n').find(l => l.includes('.app.mixer-mode .mixer-head-name {'));
  assert.ok(mixerRule, '.app.mixer-mode .mixer-head-name rule must exist');
  assert.ok(mixerRule.includes('position: absolute'), 'must have position: absolute');
  assert.ok(mixerRule.includes('left: 50%'), 'must have left: 50%');
  assert.ok(mixerRule.includes('top: 50%'), 'must have top: 50%');
  assert.ok(mixerRule.includes('transform: translate(-50%, -50%)'), 'must have translate transform');
  assert.ok(mixerRule.includes('max-width: calc(100% - 1100px)'), 'must have max-width calc');
  assert.ok(mixerRule.includes('white-space: nowrap'), 'must have white-space: nowrap');
  assert.ok(mixerRule.includes('overflow: hidden'), 'must have overflow: hidden');
  assert.ok(mixerRule.includes('text-overflow: ellipsis'), 'must have text-overflow: ellipsis');
  assert.ok(mixerRule.includes('pointer-events: none'), 'must have pointer-events: none');

  // Media query fallback
  const mediaIdx = css.indexOf('@media (max-width: 1500px)');
  assert.ok(mediaIdx >= 0, 'media query must exist');
  const mediaBlock = css.slice(mediaIdx, mediaIdx + 500);
  assert.ok(mediaBlock.includes('.app.mixer-mode .mixer-head-name'), 'media block must target .app.mixer-mode .mixer-head-name');
  assert.ok(mediaBlock.includes('position: static'), 'media fallback must have position: static');
  assert.ok(mediaBlock.includes('transform: none'), 'media fallback must have transform: none');
  assert.ok(mediaBlock.includes('max-width: 100%'), 'media fallback must have max-width: 100%');
  assert.ok(mediaBlock.includes('margin-right: 12px'), 'media fallback must have margin-right: 12px');
  assert.ok(mediaBlock.includes('pointer-events: auto'), 'media fallback must have pointer-events: auto');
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

test('music info JSX uses mixer-head-name with title only; the length sits under the music', () => {
  assert.match(panel, /className="mixer-head-name"/);
  assert.match(panel, /className="mixer-music-title"/);
  assert.equal(panel.includes('mixer-music-duration'), false, 'no duration span may remain in the top row');
  assert.equal(css.includes('.mixer-music-duration'), false, 'the old duration rule must be gone');
  assert.match(panel, /className="mixer-music-length" title="Music length"/);
  assert.match(panel, /formatTime\(musicInfo\.total, musicInfo\.rate\)/);
  const lenAt = panel.indexOf('mixer-music-length');
  const controlsAt = panel.lastIndexOf('mixer-track-controls', panel.indexOf('aria-label="Redo"'));
  assert.ok(lenAt > controlsAt && controlsAt > -1, 'the length sits in/under the music track controls');
  const lenRule = css.split('\n').find((l) => l.includes('.mixer-music-length {'));
  assert.ok(lenRule && lenRule.includes('margin-left: auto'), 'length is pushed to the right bottom side');
});