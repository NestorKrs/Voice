import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

const rule = (selector) => {
  const at = css.indexOf('.' + selector + ' {');
  assert.ok(at > -1, '.' + selector + ' rule must exist');
  return css.slice(at, css.indexOf('}', at));
};

test('the VIDEO header keeps mute and volume, has no Remove audio and no Offset, and Export SRT is in the Mixer header while Replace and Remove video are in the video header', () => {
  const dockAt = panel.indexOf('mixer-video-dock');
  assert.ok(dockAt > -1, 'the dock exists');
  const headerAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  assert.ok(headerAt > -1, 'the VIDEO header exists');
  const headerEnd = panel.indexOf('<VideoAudioLane', headerAt);
  const header = panel.slice(headerAt, headerEnd);
  assert.ok(header.includes('aria-label="Video volume"'), 'the header must keep the volume slider');
  assert.ok(header.includes('toggleVideoMute'), 'the header must have the mute');
  assert.equal(header.includes('Remove audio'), false, 'the header must not have Remove audio (removed by owner request)');
  assert.equal(header.includes('Offset {signedOffsetText(videoOffset)}'), false, 'Offset is gone from the header');
  assert.equal(header.includes('mixer-music-name'), false, 'the video name must not be in the header');
  assert.equal(header.includes('Duration {formatTime(videoDuration, 1)}'), false, 'the video Duration must not be in the header');
  const afterSizeAt = panel.indexOf('mixer-video-dock-size-row', dockAt);
  assert.ok(afterSizeAt > dockAt, 'the dock size row must exist');
  const afterSize = panel.slice(afterSizeAt, panel.indexOf('mixer-message', afterSizeAt));
  assert.equal(afterSize.includes('Export SRT'), false, 'Export SRT moved to the Mixer header');
  assert.equal(afterSize.includes('onClick={onExportVideoSrt}'), false, 'the dock must not call the SRT handler');
  assert.equal(afterSize.includes('Replace video'), false, 'Replace video moved to the video header controls');
  assert.equal(afterSize.includes('Remove video'), false, 'Remove video moved to the video header controls');
  assert.equal((afterSize.match(/icon-btn mixer-remove/g) || []).length, 0, 'the dock tail must hold no Remove video X');
  const videoHeaderAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  assert.ok(videoHeaderAt > -1, 'the VIDEO header exists');
  const videoHeaderEnd = panel.indexOf('<VideoAudioLane', videoHeaderAt);
  const videoHeader = panel.slice(videoHeaderAt, videoHeaderEnd);
  const labels = ['Remove video', 'Duck the video audio under the voice', 'Loop the video until the end of the mix', 'Replace video'];
  const order = labels.map((label) => videoHeader.indexOf(label));
  for (let i = 0; i < labels.length; i += 1) assert.ok(order[i] > -1, 'the header must have ' + labels[i]);
  for (let i = 1; i < order.length; i += 1) assert.ok(order[i] > order[i - 1], 'the four buttons must be in order Remove, Duck, Loop, Replace');
  assert.ok(videoHeader.includes('onClick={handleRemoveVideo}'), 'the header Remove must call the handler');
  assert.ok(videoHeader.includes('onClick={openVideoDockPicker}'), 'the header Replace must call the handler');
  assert.ok(videoHeader.includes('aria-pressed={videoLoop}'), 'the header Loop must be toggleable');
  assert.ok(videoHeader.includes('aria-pressed={params.videoDuck}'), 'the header Duck must be toggleable');
  assert.ok(videoHeader.includes('disabled={!videoAudioInfo || videoAudioRemoved}'), 'the header Duck must be disabled only without a video audio track');
  assert.ok(videoHeader.includes('This video has no audio to duck from.'), 'the header Duck must carry the required no-audio title');
  assert.ok(videoHeader.includes('Turn off the video duck'), 'the header Duck must carry the on-state title');
  assert.equal(videoHeader.includes('Video duck is not available yet.'), false, 'the old unavailable title must be gone');
});

test('the track rows are 208px grids and the rail is a flex child', () => {
  assert.match(rule('mixer-track-row'), /grid-template-columns: var\(--lane-head-w\) minmax\(0, 1fr\)/);
  assert.match(rule('mixer-track-head'), /align-self: stretch/);
  assert.match(rule('mixer-timeline-rows'), /flex: 1 1 auto/);
  assert.match(rule('mixer-timeline-rows'), /width: auto/);
  assert.match(rule('mixer-timeline-rows'), /min-width: 0/);
  assert.match(rule('mixer-rows-area'), /display: flex/);
  assert.match(rule('mixer-rows-area'), /flex-direction: row/);
  const rail = readFileSync(join(root, 'src/VideoRail.jsx'), 'utf8');
  assert.ok(rail.includes('video-strip'), 'the strip must have the strip class');
  assert.match(css, /\.video-strip \{[^}]*flex: 0 0 auto/);
  assert.match(css, /\.video-strip \{[^}]*width: 32px/);
  assert.match(css, /\.video-strip \{[^}]*align-self: stretch/);
});

test('the video strip has a visible left dashed border and a 6px inset, with no colour literals', () => {
  const strip = rule('video-strip');
  assert.match(strip, /border-left:\s*1px dashed var\(--line\)/, 'the left edge is dashed');
  assert.match(strip, /margin-left:\s*6px/, 'the strip is inset 6px from the lane column');
  assert.equal(/#/.test(strip), false, 'no literal colour in the strip rule');
  assert.match(rule('mixer-head-group .editor-scope-select'), /var\(--accent\)/);
  assert.equal(/#/.test(rule('mixer-head-group .editor-scope-select')), false, 'no literal colour in the select rule');
});

test('the icon row keeps folder, loop and the range toggle and lost Undo, Redo and the zoom buttons', () => {
  const rowAt = panel.indexOf('className="mixer-mix-row"');
  const row = panel.slice(rowAt, panel.indexOf('className="mixer-message"', rowAt));
  for (const label of ['Loop playback', 'Toggle the range']) {
    assert.equal((row.match(new RegExp('aria-label="' + label + '"', 'g')) || []).length, 1, label + ' must be in the icon row');
  }
  assert.equal((row.match(/aria-label="Audio library"/g) || []).length, 0, 'audio library is in the bar, not the icon row');
  for (const label of ['Undo', 'Redo', 'Zoom out', 'Zoom in']) {
    assert.equal((row.match(new RegExp('aria-label="' + label + '"', 'g')) || []).length, 0, label + ' must be gone from the icon row');
  }
});

test('undo, redo and zoom are still on the controlRef handle', () => {
  assert.ok(panel.includes('undo: onMixerUndo'), 'controlRef undo');
  assert.ok(panel.includes('redo: onMixerRedo'), 'controlRef redo');
  assert.ok(panel.includes('zoomIn:'), 'controlRef zoomIn');
  assert.ok(panel.includes('zoomOut:'), 'controlRef zoomOut');
  assert.ok(panel.includes('zoomInRef.current = onZoomInClick'), 'zoomIn points at the live handler');
  assert.ok(panel.includes('zoomOutRef.current = onZoomOutClick'), 'zoomOut points at the live handler');
});

test('the video header no longer shows Offset and the music header lost its name and length', () => {
  assert.equal(panel.includes('Offset {signedOffsetText(videoOffset)}'), false, 'no Offset text for the video');
  assert.equal(panel.includes('mixer-music-name" title={musicInfo.name}'), false, 'no music name in the MUSIC header');
  assert.equal(panel.includes('mixer-music-length" title="Music length"'), false, 'no music length in the MUSIC header');
  assert.ok(panel.includes('mixer-lane-caption-name" title={videoName}'), 'the video name is under the lane');
  assert.ok(panel.includes("title={musicInfo ? musicInfo.name : ''}"), 'the music name is under the lane');
});

test('the four lane titles and the chunk dropdown use var(--accent)', () => {
  const titles = ['SFX', 'MUSIC', 'VIDEO'];
  for (const title of titles) {
    assert.ok(panel.includes('<span className="mixer-track-head-name">' + title + '</span>'), title + ' label');
  }
  assert.ok(panel.includes('label="VOICE"'), 'the VOICE label is passed to the lane header');
  const titleRule = rule('mixer-track-head-name');
  assert.match(titleRule, /color:\s*var\(--text-faint, #6a7078\)/, 'lane titles use the faint label colour');
  assert.match(rule('mixer-head-group .editor-scope-select'), /color:\s*var\(--accent\)/, 'the chunk dropdown uses the accent');
});

test('the playhead layer sits inside the lanes wrap and ends at the measured lane box', () => {
  const lanesAt = panel.indexOf('className="mixer-lanes-wrap"');
  const layerAt = panel.indexOf('className="mixer-playhead-layer"');
  const rangeAt = panel.indexOf('className="mixer-range-area"');
  const mixRowAt = panel.indexOf('className="mixer-mix-row"');
  assert.ok(lanesAt > -1, 'lanes wrap exists');
  assert.ok(layerAt > lanesAt, 'the playhead layer is inside the lanes wrap');
  assert.ok(layerAt < rangeAt, 'the layer comes before the range area');
  assert.ok(layerAt < mixRowAt, 'the layer is before the icon row');
  assert.ok(panel.includes("bottom: playheadBottom === null ? undefined : playheadBottom + 'px'"), 'the layer bottom is the measured lane box');
  assert.equal(/mixer-playhead-layer[^}]*bottom:\s*0/.test(panel), false, 'the layer must not span to the icon row with a hardcoded bottom');
  const playheadAt = panel.indexOf('className="mixer-playhead"');
  assert.ok(playheadAt > layerAt, 'the playhead line is inside the layer');
  const lineStyle = panel.slice(playheadAt, panel.indexOf('/>', playheadAt));
  assert.match(lineStyle, /top: 0/);
  assert.match(lineStyle, /bottom: 0/);
});

test('the timer chip sits in the wave-area grid, above the lanes', () => {
  const rowsAt = panel.indexOf('className="mixer-timeline-rows"');
  const chipAt = panel.indexOf('className="mixer-chip-row"');
  const lanesAt = panel.indexOf('className="mixer-lanes-wrap"');
  const rulerRowAt = panel.indexOf('className="mixer-ruler-row"');
  const rulerAt = panel.indexOf('className="mixer-ruler edit-ruler"');
  assert.ok(chipAt > rowsAt, 'the chip row is inside the timeline rows');
  assert.ok(chipAt < lanesAt, 'the chip row is above the lanes wrap');
  assert.ok(rulerRowAt > lanesAt, 'the ruler row is inside the lanes wrap');
  assert.ok(rulerAt > rulerRowAt, 'the ruler is in the ruler row');
  assert.match(rule('mixer-chip-row'), /grid-template-columns: minmax\(0, 1fr\)/, 'the chip row is one column once the dead spacer is gone');
  assert.match(rule('mixer-ruler-row'), /grid-template-columns: var\(--lane-head-w\) minmax\(0, 1fr\)/, 'the ruler grid still aligns with the lane head column');
  assert.ok(rule('mixer-chip-row').includes('margin-bottom: 20px'), 'the chip gap is raised by 12px');
});