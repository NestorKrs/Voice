// retargeted 20261227-5: the VIDEO header is one line with no Replace/Remove; they live in the lane caption.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const strip = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => {
  const at = css.indexOf('.' + selector + ' {');
  assert.ok(at > -1, 'missing CSS rule .' + selector);
  const end = css.indexOf('}', at);
  assert.ok(end > at, 'unterminated CSS rule .' + selector);
  return css.slice(at, end + 1);
};

const dockAt = panel.indexOf("className={'mixer-video-dock'");
assert.ok(dockAt > -1, 'the dock must exist');
const dockEnd = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));
const dock = panel.slice(dockAt, dockEnd);

test('the dock has one size slider from the old S width to the old L width and no S/M/L buttons', () => {
  for (const text of ['mixer-video-dock-sizes', 'videoDockSize']) {
    assert.equal(dock.includes(text), false, 'the dock must not render ' + text);
  }
  assert.equal((dock.match(/mixer-video-dock-[sml]\b/g) || []).length, 0, 'the dock must not render an S/M/L class');
  assert.equal((panel.match(/setVideoDockSize\('/g) || []).length, 0, 'no size button may set the dock size');
  assert.equal((panel.match(/const \[videoDockSize, setVideoDockSize\]/g) || []).length, 0, 'the old size state must be gone');
  assert.ok(dock.includes('mixer-video-dock-size-slider'), 'the dock must render the size slider');
  assert.ok(dock.includes('min="0"') && dock.includes('max="100"'), 'the slider runs 0 to 100');
  assert.ok(dock.includes('aria-label="Video width"'), 'the slider must be labelled');
  assert.ok(dock.includes('slider-bubble') && dock.includes('>Size<'), 'the size slider carries the shared Size bubble');
  assert.ok(dock.includes('--val'), 'the slider must use the pill slider value');
});

test('the empty state is one narrow strip with the word VIDEO, no icon and no Load video button', () => {
  assert.equal((panel.match(/<VideoRail\b/g) || []).length, 0, 'the old rail component must not be rendered');
  assert.equal((panel.match(/<VideoStrip\b/g) || []).length, 1, 'the strip must be rendered exactly once');
  assert.ok(strip.includes('aria-label="Load video"'), 'the strip must offer a load action');
  assert.ok(strip.includes('type="button"'), 'the strip is a real button so Enter/Space work');
  assert.ok(strip.includes('>VIDEO<'), 'the strip must hold only the word VIDEO');
  assert.ok(css.includes('writing-mode: vertical-rl'), 'the word VIDEO must be written vertically');
  assert.equal(strip.includes('<svg'), false, 'the strip must hold no icon');
  assert.equal(strip.includes('Load video'), true, 'the strip must name the load action');
  assert.equal(panel.includes('>Load video</button>'), false, 'the mixer head must not hold a Load video button');
  assert.ok(strip.includes('aria-label="Load video"'), 'the strip must be reachable by its load label');
});

test('the strip opens the picker on click and loads a drop at once, with the same reasons', () => {
  assert.ok(strip.includes('onClick={openPicker}'), 'click must open the file browser');
  for (const event of ['onDragEnter', 'onDragOver', 'onDragLeave', 'onDrop']) {
    assert.ok(strip.includes(event), 'the strip must handle ' + event);
  }
  assert.ok(strip.includes('event.preventDefault()'), 'the strip must prevent the browser default on drop');
  assert.ok(strip.includes('event.stopPropagation()'), 'the strip must stop the drop from bubbling');
  assert.ok(strip.includes("accept={VIDEO_EXTENSIONS.join(',')}"), 'the strip must accept the same types');
  assert.ok(strip.includes('videoRejection(file.name, file.size)'), 'the strip must show the same rejection reasons');
  assert.ok(strip.includes('setTitle(reason)'), 'the rejection reason must go into the strip title');
  assert.ok(strip.includes('onReject(reason)'), 'the rejection reason must reach the panel status log');
  assert.ok(strip.includes('fileList.length !== 1'), 'the strip must accept one file at a time');
  assert.ok(strip.includes('onLoad(file)'), 'an accepted file must load at once');
});

test('the title is above the video and the controls and buttons sit in their rows', () => {
  const titleAt = dock.indexOf('mixer-video-dock-title');
  const stageAt = dock.indexOf('mixer-video-stage');
  assert.ok(titleAt > -1 && titleAt < stageAt, 'the title must be above the video');
  assert.ok(dock.includes('title={videoName}'), 'the title must carry the full file name');
  assert.equal(dock.includes('mixer-video-caption-row'), false, 'the old file-name row below the video must be gone');
  assert.equal(dock.includes('mixer-video-dock-name'), false, 'the old name row must be gone');
  const sizeAt = dock.indexOf('mixer-video-dock-size-row');
  const refAt = dock.indexOf('videoDockFileRef');
  assert.ok(sizeAt > -1 && refAt > sizeAt, 'the size row and hidden picker must exist');
  assert.equal(panel.includes('mixer-video-dock-actions'), false, 'the dock actions row is gone');
  assert.ok(panel.includes('>SRT</button>'), 'the SRT button lives in the Mixer header');
  assert.ok(panel.includes('aria-label="Export SRT"'), 'SRT keeps Export SRT as its aria-label');
  assert.equal(dock.includes('Export SRT'), false, 'the dock must not hold Export SRT');
  assert.equal(dock.includes('mixer-video-dock-controls'), false, 'the dock controls row must be gone');
  assert.equal(dock.includes('aria-label="Remove video"'), false, 'Remove video moved to the video header');
  const actions = dock.slice(sizeAt);
  assert.equal((actions.match(/icon-btn edit-tool mixer-remove/g) || []).length, 0, 'the dock tail has no remove X');
  assert.equal(dock.slice(sizeAt, refAt).includes('mixer-remove'), false, 'Remove video must move out of the size row');
  const headerAt = panel.indexOf('label="VIDEO"');
  assert.ok(headerAt > -1, 'the VIDEO header exists');
  const headerEnd = panel.indexOf('/>', headerAt);
  assert.ok(headerEnd > headerAt, 'MixerHead self-closes');
  const header = panel.slice(headerAt, headerEnd + 2);
  assert.equal((header.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 0, 'the header is one line and holds no remove X');
  const captionAt = panel.indexOf('mixer-lane-buttons', headerEnd);
  assert.ok(captionAt > -1, 'the lane caption holds the remove X');
  const caption = panel.slice(captionAt, panel.indexOf('</div>', captionAt));
  assert.equal((caption.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 1, 'exactly one remove X in the lane caption');
  assert.equal(dock.includes('onClick={onExportVideoSrt}'), false, 'the dock must not call the SRT handler');
  const portalAt = panel.indexOf('mixer-head-group');
  assert.ok(panel.slice(portalAt, panel.indexOf(', headSlot)', portalAt)).includes('onClick={onExportVideoSrt}'), 'the header Export SRT keeps its handler');
});

test('the video header carries Replace/Remove and the video box corner carries Full screen', () => {
  assert.equal((dock.match(/className="icon-btn"/g) || []).length, 0, 'the dock has no plain round icon button');
  assert.equal((dock.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 0, 'the dock has no Remove video X');
  assert.equal((dock.match(/mixer-video-fullscreen-btn/g) || []).length, 1, 'Full screen is in the video box corner');
  assert.ok(dock.includes("aria-label={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'}"), 'the full screen button toggles its label');
  assert.ok(dock.includes('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), 'Full screen must copy the Text panel icon');
  assert.ok(dock.includes('mixer-video-fullscreen-error'), 'the full screen error stays next to the button');
  assert.equal(dock.includes('mixer-video-dock-fullscreen'), false, 'the old full screen wrapper is gone');
  const headerAt = panel.indexOf('label="VIDEO"');
  assert.ok(headerAt > -1, 'the VIDEO header exists');
  const headerEnd = panel.indexOf('/>', headerAt);
  assert.ok(headerEnd > headerAt, 'MixerHead self-closes');
  const header = panel.slice(headerAt, headerEnd + 2);
  assert.equal(header.includes('aria-label="Replace video"'), false, 'Replace video is not in the one-line header');
  assert.equal(header.includes('aria-label="Remove video"'), false, 'Remove video is not in the one-line header');
  assert.equal((header.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 0, 'the header has no Remove video X');
  const captionAt = panel.indexOf('mixer-lane-buttons', headerEnd);
  assert.ok(captionAt > -1, 'the lane caption holds Replace and Remove');
  const caption = panel.slice(captionAt, panel.indexOf('</div>', captionAt));
  assert.ok(caption.includes('aria-label="Replace video"') && caption.includes('title="Replace video"'), 'Replace video needs its title and label in the caption');
  assert.ok(caption.includes('aria-label="Remove video"') && caption.includes('title="Remove video"'), 'Remove video needs its title and label in the caption');
  assert.ok(caption.includes('M21 12a9 9 0 1 1-3-6.7L21 8'), 'Replace carries the refresh arrow');
});

test('the dock width comes from the video width variable with no hardcoded cap and the slider drives it', () => {
  assert.ok(css.includes('var(--mixer-video-w)'), 'the dock width comes from the video width variable');
  assert.ok(!css.includes('max-width: 45%'), 'dock has no hardcoded max-width cap');
  assert.ok(panel.includes("'--mixer-video-w': computeVideoWidthPx(videoDockWidth, stageRowWidth, 0, portraitVideo ? portraitPanelWidth : null)"), 'the slider drives the video width variable');
  for (const name of ['.mixer-video-dock-s {', '.mixer-video-dock-m {', '.mixer-video-dock-l {', '.video-rail', '.video-rail-collapsed', '.video-rail-panel', '.video-rail-action']) {
    assert.equal(css.includes(name), false, 'App.css must not define ' + name);
  }
  assert.ok(css.includes('.video-strip {'), 'App.css must define the strip');
  assert.ok(css.includes('.video-strip-drop-active'), 'App.css must define the drop highlight');
  assert.ok(css.includes('writing-mode: vertical-rl'), 'the strip text must be vertical');
  assert.ok(css.includes('.mixer-video-dock-title'), 'App.css must define the title');
  assert.ok(css.includes('.mixer-video-dock-size-row'), 'App.css must define the size row');
});

test('the panel passes muted and volume into the single dock picture', () => {
  assert.ok(dock.includes('muted={videoMuted}'), 'the dock picture must receive muted');
  assert.ok(dock.includes('volume={videoVolume}'), 'the dock picture must receive volume');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered once');
  assert.equal(panel.includes('<video'), false, 'the panel must not duplicate the video element');
});