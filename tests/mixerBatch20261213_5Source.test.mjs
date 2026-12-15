import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');
const panel = read('MixerPanel.jsx');
const video = read('MixerVideo.jsx');
const css = read('App.css');

test('portrait video reads its own size, uses the pure fill helper and starts at the filled maximum', () => {
  assert.ok(panel.includes("import { isPortraitVideo, portraitFillWidthPx, VIDEO_PANEL_MIN_WIDTH_PX } from './videoSizing.js'"));
  assert.ok(panel.includes('const [videoWidthPx, setVideoWidthPx] = useState(0)'));
  assert.ok(panel.includes('const [videoHeightPx, setVideoHeightPx] = useState(0)'));
  assert.ok(panel.includes('onMetadata={(duration, width, height) => {'));
  assert.ok(panel.includes('setVideoWidthPx(Number(width) || 0);'));
  assert.ok(panel.includes('portraitFillWidthPx({ videoWidth: videoWidthPx, videoHeight: videoHeightPx, availableHeightPx:'));
  assert.ok(panel.includes('(lastRect.bottom - voiceRect.top)'), 'available height is voice-lane-top to last-lane-bottom minus measured chrome');
  assert.ok(panel.includes('portraitAppliedRef'), 'the filled width is applied once on load');
  assert.ok(panel.includes('setVideoDockWidth(panelWidth);'), 'a loaded portrait video starts at its filled maximum');
  assert.ok(panel.includes('const dockSizeMax = portraitVideo ? Math.max(dockSizeMin, portraitPanelWidth || dockSizeMin) : 560;'), 'the slider maximum is the filled size for portrait and 560 otherwise');
  assert.ok(panel.includes('const dockSizeMin = portraitVideo ? VIDEO_PANEL_MIN_WIDTH_PX : 320;'));
  assert.ok(panel.includes('aspectRatio={videoFrameAspect}'), 'the frame takes the real aspect for portrait');
  assert.ok(video.includes("aspectRatio ? ' mixer-video-frame-portrait' : ''"));
  assert.match(css, /\.mixer-video-dock\s*\{[^}]*min-width:\s*280px/, 'the panel is at least 280px wide');
});

test('landscape and square keep the 320 to 560 slider and the stage-filling frame', () => {
  assert.ok(panel.includes('const videoFrameAspect = portraitVideo ? videoWidthPx + \' / \' + videoHeightPx : null;'));
  assert.ok(panel.includes(': 560;'), 'non-portrait maximum stays 560');
  assert.ok(panel.includes(': 320;'), 'non-portrait minimum stays 320');
  assert.match(css, /\.mixer-video-frame\s*\{[^}]*aspect-ratio:\s*auto/, 'the default frame fills the stage');
  assert.match(css, /\.mixer-video\s*\{[^}]*object-fit:\s*contain/, 'the video keeps contain');
});

test('the subtitle box has one fixed height per video size and the text scales to fit two lines', () => {
  const at = css.indexOf('.mixer-video-caption');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.match(rule, /height:\s*calc\(clamp\(9px,\s*3\.4cqw,\s*22px\) \* 2 \* 1\.3 \+ 8px\)/);
  assert.match(rule, /font-size:\s*clamp\(9px,\s*3\.4cqw,\s*22px\)/);
  assert.match(rule, /-webkit-line-clamp:\s*2/);
});

test('the full screen icon sits over the picture inside the frame, above the subtitle box, and is the only full screen control', () => {
  const frameAt = video.indexOf('mixer-video-frame');
  const childrenAt = video.indexOf('{children}', frameAt);
  const frameEnd = video.indexOf('mixer-video-caption', frameAt);
  assert.ok(childrenAt > frameAt && childrenAt < frameEnd, 'panel children render inside the frame, before the caption');
  const btnAt = panel.indexOf('mixer-video-fullscreen-btn');
  const videoClose = panel.indexOf('</MixerVideo>', btnAt);
  assert.ok(btnAt > -1 && videoClose > btnAt, 'the button is passed as MixerVideo children');
  assert.equal((panel.match(/mixer-video-fullscreen-btn/g) || []).length, 1);
  assert.equal(panel.includes('mixer-fullscreen-exit'), false);
  assert.equal(css.includes('.mixer-fullscreen-exit'), false);
  assert.match(css, /\.mixer-video-fullscreen-btn \{[^}]*position:\s*absolute[^}]*right:\s*8px[^}]*bottom:\s*8px/, 'the icon is pinned to the frame corner');
});

test('resizing and full screen switch never remount the video element', () => {
  assert.equal((video.match(/<video\s/g) || []).length, 1, 'exactly one video element');
  const tagAt = panel.indexOf('<MixerVideo');
  const tagEnd = panel.indexOf('>', panel.indexOf('onStripDoubleClick={resetVideoOffset}', tagAt));
  assert.equal(panel.slice(tagAt, tagEnd).includes('key='), false, 'MixerVideo carries no key, so aspect and size changes cannot remount it');
  assert.equal(video.includes('key='), false, 'the video element carries no key');
});

test('the thin VIDEO strip is measured from the voice lane top to the music lane bottom and remeasured on resize', () => {
  assert.ok(panel.includes('const [videoStripBox, setVideoStripBox] = useState(null);'));
  assert.ok(panel.includes('const stripTop = voiceRect.top - timelineRect.top;'));
  assert.ok(panel.includes('const stripHeight = musicRect.bottom - voiceRect.top;'));
  assert.ok(panel.includes("window.addEventListener('resize', measure);"));
  assert.ok(panel.includes("return () => window.removeEventListener('resize', measure);"));
  assert.ok(panel.includes("style={videoStripBox ? { marginTop: videoStripBox.top + 'px', height: videoStripBox.height + 'px', alignSelf: 'flex-start' } : undefined}"));
  assert.ok(read('VideoRail.jsx').includes('style={style}'));
});
