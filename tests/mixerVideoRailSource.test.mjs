import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const mixVideo = readFileSync(new URL('../src/mixVideo.js', import.meta.url), 'utf8');

test('the mixer head keeps the source select and Download, and no Load video', () => {
  const headStart = panel.indexOf('studio-head-group mixer-head-group');
  assert.ok(headStart > 0, 'the mixer head group must exist');
  const headEnd = panel.indexOf('</span>', headStart);
  assert.ok(headEnd > headStart, 'the head group must close');
  const head = panel.slice(headStart, headEnd + 7);
  assert.ok(head.includes('Download'), 'the head must keep Download');
  assert.equal(head.includes('Load video'), false, 'the head must not contain Load video');
});

test('MixerPanel renders VideoRail beside the lanes and no top-level MixerVideo', () => {
  assert.ok(panel.includes("import { VideoRail } from './VideoRail.jsx';"), 'MixerPanel must import VideoRail');
  assert.ok(panel.includes('<VideoRail'), 'MixerPanel must render VideoRail');
  assert.equal(panel.includes('<MixerVideo'), false, 'MixerPanel must not render MixerVideo directly');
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
    'video-rail-scroll',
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
  assert.ok((rail.match(/stopPropagation\(\)/g) || []).length >= 4, 'all four drag events must stop propagation');
  assert.ok(rail.includes('type="file"'), 'the rail must own the hidden file input');
  assert.ok(rail.includes('accept={accept}'), 'the rail input must set its accept list');
  assert.ok(rail.includes('maxHeight'), 'the rail must accept the lane-height cap');
  assert.ok(panel.includes('maxHeight={railMaxHeight}'), 'MixerPanel must pass the lane-height cap');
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
  assert.ok(css.includes('.mixer-track { display: flex; flex-direction: column; gap: 16px; flex: none; }'), 'the track gap must be 16px');
  assert.ok(css.includes('.mixer-head-group { display: inline-flex; align-items: center; gap: 16px;'), 'the head group gap must be 16px');
});