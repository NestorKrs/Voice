// retargeted 20261227-5: the lanes are a flex column; the 44px row floor is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const strip = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const mixVideo = readFileSync(new URL('../src/mixVideo.js', import.meta.url), 'utf8');

test('MixerPanel renders VideoStrip and the video dock exactly once', () => {
  assert.ok(panel.includes("import { VideoStrip } from './VideoRail.jsx'"), 'MixerPanel must import VideoStrip');
  assert.ok(panel.includes('<VideoStrip'), 'MixerPanel must render VideoStrip');
  assert.ok(panel.includes('<MixerVideo'), 'MixerPanel must render the picture in the dock');
  assert.ok(panel.includes('mixer-video-dock'), 'MixerPanel must render the video dock');
  assert.equal(panel.includes('mixer-video-row'), false, 'MixerPanel must not render the old full-width picture row');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
  assert.equal(strip.includes('<MixerVideo'), false, 'the strip must not render the picture');
  assert.equal(panel.includes('videoNode='), false, 'the panel must not pass the picture to the strip');
  assert.equal(strip.includes('videoNode'), false, 'VideoRail must not take a picture node');
  assert.equal(panel.includes('videoInputRef'), false, 'the head hidden video input must be gone');
  const stripAt = panel.indexOf('<VideoStrip');
  const lanesAt = panel.indexOf('className="mixer-lanes-wrap"');
  assert.ok(stripAt > lanesAt, 'the strip must come after the lanes wrap in the timeline');
});

test('the strip shell is the empty-video control, a button with the word VIDEO and the drag handlers', () => {
  for (const needle of [
    'video-strip',
    'aria-label="Load video"',
    'onClick={openPicker}',
    'onDragEnter',
    'onDragOver',
    'onDragLeave',
    'onDrop',
    'event.stopPropagation()',
    'accept={VIDEO_EXTENSIONS.join(\',\')}',
    'videoRejection(file.name, file.size)',
    'setTitle(reason)',
    'onReject(reason)',
    'fileList.length !== 1',
    'onLoad(file)',
    '>VIDEO<',
  ]) {
    assert.ok(strip.includes(needle), 'VideoRail (the strip) must contain ' + needle);
  }
  assert.equal((strip.match(/<svg/g) || []).length, 0, 'the strip must have no icon');
  assert.equal(strip.includes('Export SRT'), false, 'the strip must not take the SRT export');
  assert.equal(strip.includes('onExportSrt'), false, 'the strip must not take an export handler');
  assert.equal((strip.match(/stopPropagation\(\)/g) || []).length >= 4, true, 'all four drag events must stop propagation');
  assert.ok(strip.includes('type="file"'), 'the strip must own the hidden file input');
  assert.ok(strip.includes('style={{ display: \'none\' }}'), 'the strip input must stay hidden');
  assert.equal(panel.includes('>Load video</button>'), false, 'the mixer head must not hold a Load video button');
});

test('removing the video does not collapse a rail and the lane keeps its Remove video button', () => {
  assert.ok(panel.includes('const handleRemoveVideo = () => {'), 'the lane remove needs a wrapper');
  assert.ok(panel.includes('removeVideo()'), 'removing the video must call removeVideo');
  assert.equal(panel.includes('setRailExpanded(false)'), false, 'there is no rail to collapse');
  assert.equal(panel.includes('railMaxHeight'), false, 'there is no rail lane-height state');
  assert.ok(panel.includes('aria-label="Remove video"'), 'the lane must keep its Remove video button');
  assert.ok(panel.includes('onClick={handleRemoveVideo}'), 'the lane Remove video must use the wrapper');
});

test('mixVideo exports the rail width helper', () => {
  assert.ok(mixVideo.includes('export function videoRailWidth'), 'mixVideo.js must export videoRailWidth');
});

test('the app CSS has the strip rules, the 900/560 layout and the restyle gaps', () => {
  for (const needle of [
    '.video-strip {',
    '.video-strip-drop-active',
    '@media (max-width: 900px)',
    '@media (max-width: 560px)',
  ]) {
    assert.ok(css.includes(needle), 'App.css must contain ' + needle);
  }
  assert.equal(css.includes('.video-rail'), false, 'App.css must not define the old rail');
  assert.ok(css.includes('gap: 4px; flex: 1; min-height: 0; overflow-y: auto; padding: 16px 20px;'), 'the panel padding and gap must restyle');
  assert.ok(css.includes('--mixer-lane-h: calc((100% - (var(--mixer-lane-count) - 1) * var(--mixer-lane-gap)) / var(--mixer-lane-count))'), 'lanes share the equal lane-height variable');
  assert.ok(css.includes('.mixer-lanes {') && css.includes('display: flex'), 'the lanes are a flex column');
  assert.ok(css.includes('.mixer-track-box') && css.includes('border-bottom: 1px solid var(--line'), 'the six tracks are one box with thin dividers');
  assert.ok(css.includes('.mixer-track-row { display: grid; grid-template-columns: var(--lane-head-w) minmax(0, 1fr); gap: 0; align-items: stretch;'), 'the track rows are lane-head grids with no fixed floor');
  assert.ok(css.includes('.mixer-track-box > .mixer-track-row { flex: 1 1 0;'), 'inside the box each track takes an equal share');
  assert.ok(css.includes('.mixer-head-group { display: inline-flex; align-items: center; gap: 8px;'), 'the head group gap must be 8px');
});