import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

// Lane selectors found in Part A (a) of the diagnosis: every rule that can
// size a lane. After the fix none of them sets a fixed height, max-height,
// flex-basis or aspect-ratio; min-height: 0 and height: auto are the only
// sizing declarations, both natural / non-definite.
const laneSelectors = [
  '.mixer-lane {',
  '.mixer-lane-music {',
  '.mixer-sfx-lane {',
  '.mixer-lane-collapsed {',
  '.mixer-lane-empty {',
  '.mixer-track-row.mixer-track-muted .mixer-lane {',
  '.mixer-lane-video.mixer-lane-dragging {',
  '.mixer-lane-video.mixer-lane-muted {',
];

const ruleFor = (sel) => css.split('\n').find((l) => l.startsWith(sel)) || '';

test('the lanes wrapper is an equal-height grid', () => {
  const wrapper = ruleFor('.mixer-lanes {');
  assert.ok(wrapper, 'the .mixer-lanes wrapper rule must exist');
  assert.ok(wrapper.includes('display: grid'), 'the wrapper must be display: grid');
  assert.ok(
    wrapper.includes('grid-template-rows: repeat(var(--mixer-lane-count), var(--mixer-lane-h))'),
    'the wrapper must share the one lane-height variable');
  assert.ok(wrapper.includes('height: 100%'), 'the wrapper must fill its parent');
  assert.ok(wrapper.includes('min-height: 0'), 'the wrapper must have min-height: 0');
  assert.ok(wrapper.includes('overflow: hidden'), 'the wrapper must not scroll');
});

test('--mixer-lane-count is set inline from the rendered lane count', () => {
  assert.ok(
    panel.includes("style={{'--mixer-lane-count': 3 + (videoUrl ? 1 : 0)}}"),
    '--mixer-lane-count must be inline on the lanes wrapper, 3 without a video and 4 with one');
  assert.ok(css.includes('var(--mixer-lane-count)'), 'the grid template must use --mixer-lane-count');
});

test('no lane rule or inline style sets a fixed height, max-height, flex-basis or aspect-ratio', () => {
  for (const sel of laneSelectors) {
    const rule = ruleFor(sel);
    assert.ok(rule, 'lane rule must exist: ' + sel);
    assert.ok(!/max-height:/.test(rule), sel + ' must not set max-height');
    assert.ok(!/flex-basis/.test(rule), sel + ' must not set flex-basis');
    assert.ok(!/aspect-ratio/.test(rule), sel + ' must not set aspect-ratio');
    const fixedHeight = rule.split(';').some((decl) => /^height:/.test(decl.trim()) && !/^height:\s*auto\b/.test(decl.trim()));
    assert.ok(!fixedHeight, sel + ' must not set a fixed height');
  }
  // No lane inline style sets a lane-sizing property; the SFX clip height is
  // the measured two-row split, not a lane height.
  const inlineStyles = panel.match(/style=\{\{[^}]*\}\}/g) || [];
  assert.ok(!inlineStyles.some((s) => /(?:height|max-height|flex-basis|aspect-ratio)\s*:/.test(s) && !s.includes('sfxRow.blockHeight')), 'no lane inline style sets height/max-height/flex-basis/aspect-ratio');
});

test('lane canvases are absolutely positioned and fill the lane', () => {
  const laneCanvas = ruleFor('.mixer-lane:not(.mixer-lane-video) .mixer-lane-canvas {');
  assert.ok(laneCanvas.includes('position: absolute'), 'the lane canvas must leave the lane flow');
  assert.ok(laneCanvas.includes('inset: 0'), 'the lane canvas must fill the lane');
  assert.ok(panel.includes('ref={musicCanvasRef}'), 'the nested music lane canvas must be covered by the descendant rule');
  const videoCanvas = ruleFor('.mixer-video-canvas {');
  assert.ok(videoCanvas.includes('position: absolute'), 'the video lane canvas must leave the lane flow');
  assert.ok(videoCanvas.includes('inset: 0'), 'the video lane canvas must fill the lane');
});

test('the wrapper and its height-chain ancestors have min-height: 0', () => {
  for (const sel of ['.mixer-lanes {', '.mixer-lanes-wrap {', '.mixer-lanes-block {', '.mixer-stage-row {', '.mixer-body {']) {
    const rule = ruleFor(sel);
    assert.ok(rule, 'ancestor rule must exist: ' + sel);
    assert.ok(rule.includes('min-height: 0'), sel + ' must have min-height: 0');
  }
});

// Pure arithmetic restating the minmax(123.2px, 1fr) equal-share rule:
// each lane is max(123.2px, available / laneCount), no imported helper.
test('equal lane share arithmetic restates the grid rule', () => {
  const laneHeight = (total, count) => Math.max(123.2, total / count);
  assert.equal(Math.round(laneHeight(740, 3) * 100) / 100, 246.67, '740 px over 3 lanes is 246.67 px each');
  assert.equal(laneHeight(740, 4), 185, '740 px over 4 lanes is 185 px each');
  assert.equal(laneHeight(300, 4), 123.2, '300 px over 4 lanes clamps to the 123.2 px minimum');
});
