import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const mixVideo = readFileSync(new URL('../src/mixVideo.js', import.meta.url), 'utf8');

test('MixerPanel renders VideoRail and the video dock exactly once', () => {
  assert.ok(panel.includes("import { VideoRail } from './VideoRail.jsx'"), 'MixerPanel must import VideoRail');
  assert.ok(panel.includes('<VideoRail'), 'MixerPanel must render VideoRail');
  assert.ok(panel.includes('<MixerVideo'), 'MixerPanel must render the picture in the dock');
  assert.ok(panel.includes('mixer-video-dock'), 'MixerPanel must render the video dock');
  assert.equal(panel.includes('mixer-video-row'), false, 'MixerPanel must not render the old full-width picture row');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
  assert.equal(rail.includes('<MixerVideo'), false, 'the rail must not render the picture');
  assert.equal(panel.includes('videoNode='), false, 'the panel must not pass the picture to the rail');
  assert.equal(rail.includes('videoNode'), false, 'VideoRail must not take a picture node');
  assert.equal(panel.includes('videoInputRef'), false, 'the head hidden video input must be gone');
  const railAt = panel.indexOf('<VideoRail');
  const lanesAt = panel.indexOf('className="mixer-lanes-wrap"');
  assert.ok(railAt > lanesAt, 'the rail must come after the lanes wrap in the timeline');
});

test('the rail shell has the collapsed tab, drop zone, offer and one-file rule', () => {
  for (const needle of [
    'video-rail-collapsed',
    'video-rail-drop',
    'video-rail-offer',
    'video-rail-head',
    'Drop video here',
    'Load video',
    'This is audio — load as music?',
    'Load as music',
    'Cancel',
    'Replace video',
    'Drop one video file at a time.',
    'event.stopPropagation()',
  ]) {
    assert.ok(rail.includes(needle), 'VideoRail must contain ' + needle);
  }
  assert.equal(rail.includes('Export SRT'), false, 'the rail must not take the SRT export');
  assert.equal(rail.includes('onExportSrt'), false, 'the rail must not take an export handler');
  assert.ok((rail.match(/stopPropagation\(\)/g) || []).length >= 4, 'all four drag events must stop propagation');
  assert.ok(rail.includes('type="file"'), 'the rail must own the hidden file input');
  assert.ok(rail.includes('accept={accept}'), 'the rail input must set its accept list');
  assert.ok(rail.includes('maxHeight'), 'the rail must accept the lane-height cap');
  assert.ok(panel.includes('maxHeight={railMaxHeight}'), 'MixerPanel must pass the lane-height cap');
  assert.equal(rail.includes('video-rail-drop-replace'), false, 'the old floating replace box must be gone');
  assert.ok(panel.includes('{!videoUrl ? ('), 'the rail must render only when no video is loaded');
  assert.ok(rail.includes('setDropActive(true)') && rail.includes('video-rail-drop-active'), 'the side rail must highlight while a file is dragged over it');
  assert.ok(css.includes('.video-rail.is-loaded { align-self: stretch; }'), 'loaded drop rail must stretch to the lane height');
  assert.ok(css.includes('.video-rail.is-loaded .video-rail-panel { height: 100%; max-height: 100%; }'), 'loaded drop panel must fill the rail height');
  assert.ok(panel.includes('dragRef={browserDragRef}'), 'the side rail must accept browser-library drops');
});

test('MixerVideo keeps its playback logic and the panel owns the object URL', () => {
  assert.equal(video.includes('useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, []);'), false, 'MixerVideo must not revoke on unmount: the panel owns the URL and the rail remounts the element');
  assert.ok(panel.includes('panelMountedRef') && panel.includes('URL.revokeObjectURL(videoUrlRef.current)'), 'MixerPanel must revoke the current URL on a real unmount');
  assert.ok(video.includes('onMetadata(event.currentTarget.duration, event.currentTarget.videoWidth, event.currentTarget.videoHeight)'), 'MixerVideo must report the intrinsic aspect');
  assert.ok(video.includes('needsResync') && video.includes('videoTargetSec'), 'the sync logic must stay');
  assert.ok(video.includes('controls={false}'), 'the video must keep no native controls');
});

test('lane Remove collapses the rail and MixerPanel measures the lane height', () => {
  assert.ok(panel.includes('const handleRemoveVideo = () => {'), 'the lane remove needs a collapse wrapper');
  assert.ok(panel.includes('setRailExpanded(false)'), 'removing the video must collapse the rail');
  assert.ok(panel.includes('aria-label="Remove video"'), 'the lane must keep its Remove video button');
  assert.ok(panel.includes('onClick={handleRemoveVideo}'), 'the lane Remove video must use the wrapper');
  assert.ok(panel.includes('aspect={videoAspect}'), 'the rail must receive the aspect');
  assert.ok(panel.includes('maxHeight={railMaxHeight}'), 'the rail must receive the lane-height cap');
});

test('mixVideo exports the rail width helper', () => {
  assert.ok(mixVideo.includes('export function videoRailWidth'), 'mixVideo.js must export videoRailWidth');
});

test('the app CSS has the rail rules, the 900/560 layout and the restyle gaps', () => {
  for (const needle of [
    '.video-rail {',
    '.video-rail-collapsed {',
    '.video-rail-panel {',
    '.video-rail-drop {',
    '.video-rail-offer {',
    '@media (max-width: 900px)',
    '@media (max-width: 560px)',
  ]) {
    assert.ok(css.includes(needle), 'App.css must contain ' + needle);
  }
  assert.ok(css.includes('gap: 16px; flex: 1; min-height: 0; overflow-y: auto; padding: 16px 20px;'), 'the panel padding and gap must restyle');
  assert.ok(css.includes('.mixer-lanes { position: relative; flex: none; display: flex; flex-direction: column; gap: 16px; }'), 'the lanes gap must be 16px');
  assert.ok(css.includes('.mixer-track-row { display: grid; grid-template-columns: 208px minmax(0, 1fr); gap: 0; align-items: stretch; }'), 'the track rows are 208px grids');
  assert.ok(css.includes('.mixer-head-group { display: inline-flex; align-items: center; gap: 16px;'), 'the head group gap must be 16px');
});