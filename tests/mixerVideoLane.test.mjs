import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const mixExport = readFileSync(new URL('../src/mixExport.js', import.meta.url), 'utf8');

const between = (text, start, end) => {
  const at = text.indexOf(start);
  assert.ok(at > -1, 'missing: ' + start);
  const to = text.indexOf(end, at);
  assert.ok(to > at, 'missing end for: ' + start);
  return text.slice(at, to);
};

test('the VIDEO header has the mute and volume controls, no Remove audio button, and keeps Offset', () => {
  const head = between(panel, '<span className="mixer-track-head-name">VIDEO</span>', '<VideoAudioLane');
  assert.ok(head.includes("videoMuted ? 'Unmute video audio' : 'Mute video audio'"), 'the header must have the video mute button');
  assert.ok(head.includes('aria-label="Video volume"'), 'the header must have the video volume slider');
  assert.equal(head.includes('Remove audio'), false, 'the Remove audio button must be gone from the lane header');
  assert.ok(panel.includes('const handleSplitAudioRemove'), 'the remove-audio function must stay');
  assert.ok(panel.includes('currently not in use'), 'the kept function must be marked currently not in use');
  assert.equal(head.includes('Offset {signedOffsetText(videoOffset)}'), false, 'Offset is gone from the header');
  assert.equal(head.includes('mixer-music-name'), false, 'the video name must not be in the header');
  assert.equal(head.includes('Duration {formatTime(videoDuration, 1)}'), false, 'the video Duration must not be in the header');
});

test('the video lane draws no name or offset and shows the split reason instead', () => {
  assert.equal(video.includes('mixer-video-lane-name'), false, 'the in-lane name must be gone');
  assert.equal(video.includes('mixer-video-lane-offset'), false, 'the in-lane offset must be gone');
  assert.ok(video.includes('reason, viewStartSec'), 'the lane must accept a reason');
  assert.ok(video.includes('mixer-video-lane-reason'), 'the lane must render the reason text');
  assert.ok(panel.includes("peaks={videoAudioRemoved ? null : (videoAudioInfo ? videoAudioInfo.peaks : null)}"), 'removed audio must clear the waveform peaks');
  assert.ok(panel.includes('reason={videoAudioError}'), 'the lane must receive the split reason');
});

test('removing audio mutes the element and clears the waveform, and the strip is not the removed-audio overlay', () => {
  assert.ok(video.includes('video.muted = muted || audioRemoved;'), 'removing audio must mute the video element');
  assert.ok(video.includes('[muted, volume, audioRemoved, elementAudio]'), 'the mute effect must react to audioRemoved and the audio-graph mode');
  assert.ok(panel.includes('setVideoAudioRemoved(true);'), 'removing audio must set the removed state');
  assert.equal(video.includes('url && audioRemoved ?'), false, 'the removed-audio state must not own the picture strip');
  assert.ok(video.includes('url && stripActive ?'), 'the picture strip must show while dragging, not when audio is removed');
});

test('the VIDEO and MUSIC captions sit inside their lanes with the name centred and the duration at the right', () => {
  assert.ok(panel.includes('footer={'), 'the VIDEO caption must be passed into the lane as its footer');
  const videoFooter = panel.indexOf('footer={');
  assert.ok(videoFooter > -1, 'the VIDEO lane needs a footer');
  const videoCaptionBlock = panel.slice(videoFooter, videoFooter + 400);
  assert.ok(videoCaptionBlock.includes('title={videoName}'), 'the VIDEO caption must show the video name');
  assert.ok(videoCaptionBlock.includes('formatTime(videoDuration, 1)'), 'the VIDEO caption must use the video Duration format');
  assert.ok(panel.includes("title={musicInfo ? musicInfo.name : ''}"), 'the MUSIC caption must show the music name');
  assert.ok(panel.includes('formatTime(musicInfo.total, musicInfo.rate)'), 'the MUSIC caption must use the music length');
  assert.ok(panel.includes('</div>\n                          <div className="mixer-lane-caption">\n                            <span className="mixer-lane-caption-name" title={musicInfo'), 'the MUSIC caption must sit inside the MUSIC lane');
  assert.equal(panel.includes('mixer-music-name" title={musicInfo.name}'), false, 'the MUSIC header name is gone; the caption carries it');
  assert.equal(panel.includes('mixer-music-length" title="Music length"'), false, 'the MUSIC header length is gone; the caption carries it');
  assert.ok(css.includes('.mixer-lane-caption'), 'App.css must style the caption row');
  assert.ok(css.includes('.mixer-lane-video { display: flex; flex-direction: column; }'), 'the VIDEO lane is a column so its footer sits at the bottom');
  assert.equal(css.includes('grid-column: 2; grid-row: 2;'), false, 'the caption is no longer a grid item outside the lane');
});

test('Export SRT is in the Mixer header, the dock keeps the hidden picker, while Replace/Remove move to the video header controls', () => {
  assert.equal(panel.includes('mixer-video-dock-controls'), false, 'the dock controls row must be gone');
  assert.equal(panel.includes('>Remove audio</button>'), false, 'the dock Remove audio text button must be gone');
  const dockAt = panel.indexOf("className={'mixer-video-dock'");
  const dockEnd = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));
  const dock = panel.slice(dockAt, dockEnd);
  assert.equal(dock.includes('Export SRT'), false, 'Export SRT moved to the Mixer header');
  assert.equal(dock.includes('onClick={onExportVideoSrt}'), false, 'the dock must not hold the SRT handler');
  assert.ok(dock.includes('videoDockFileRef'), 'the dock must keep the hidden picker input');
  assert.equal(dock.includes('aria-label="Replace video"'), false, 'Replace video moved out of the dock');
  assert.equal(dock.includes('aria-label="Remove video"'), false, 'Remove video moved out of the dock');
  const sizeRowAt = dock.indexOf('mixer-video-dock-size-row');
  assert.ok(sizeRowAt > -1, 'the dock size row must exist');
  const afterSizeRow = dock.slice(sizeRowAt);
  assert.equal(afterSizeRow.includes('aria-label={mixerFullscreen ? \'Exit full screen\' : \'Full screen\'}'), false, 'Full screen is not below the size row');
  assert.equal(afterSizeRow.includes('mixer-video-fullscreen-btn'), false, 'the fullscreen button is not below the size row');
  assert.equal(afterSizeRow.includes('Replace video'), false, 'Replace is not below the size row');
  assert.equal(afterSizeRow.includes('Remove video'), false, 'Remove is not below the size row');
  const headerAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  assert.ok(headerAt > -1, 'the VIDEO header exists');
  const headerEnd = panel.indexOf('<VideoAudioLane', headerAt);
  const header = panel.slice(headerAt, headerEnd);
  const labels = ['Remove video', 'Duck the video audio under the voice', 'Loop the video until the end of the mix', 'Replace video'];
  const order = labels.map((label) => header.indexOf(label));
  for (let i = 0; i < labels.length; i += 1) assert.ok(order[i] > -1, 'the header must have ' + labels[i]);
  for (let i = 1; i < order.length; i += 1) assert.ok(order[i] > order[i - 1], 'the four buttons must be in order Remove, Duck, Loop, Replace');
  assert.ok(header.includes('onClick={handleRemoveVideo}'), 'the header Remove must call the handler');
  assert.ok(header.includes('onClick={openVideoDockPicker}'), 'the header Replace must call the handler');
  assert.ok(header.includes('aria-pressed={videoLoop}'), 'the video Loop must be toggleable');
  assert.ok(header.includes('aria-pressed={params.videoDuck}'), 'the header Duck must be toggleable');
  assert.ok(header.includes('disabled={!videoAudioInfo || videoAudioRemoved}'), 'the header Duck must be disabled only without a video audio track');
  assert.ok(header.includes('This video has no audio to duck from.'), 'the header Duck must carry the required no-audio title');
  assert.ok(header.includes('Turn off the video duck'), 'the header Duck must carry the on-state title');
  assert.equal(header.includes('Video duck is not available yet.'), false, 'the old unavailable title must be gone');
});

test('split failures show the exact reason in the lane and the status log', () => {
  assert.ok(panel.includes('const failVideoAudio = (reason) => {'), 'the split failures must share a reporter');
  assert.ok(panel.includes('setVideoAudioError(reason);'), 'the reason must be stored for the lane');
  assert.ok(panel.includes('showStatus(reason, true);'), 'the reason must reach the status log');
  assert.ok(panel.includes('logEvent(\'Mixer video audio: \' + reason);'), 'the reason must reach the event log');
  assert.ok(panel.includes('The video has no audio track, so there is no waveform.'), 'the no-audio-track reason must be exact');
  assert.ok(panel.includes('the video is longer than 660 s.'), 'the over-long reason must be exact');
});

test('the Download mix does not carry video audio', () => {
  assert.equal(mixExport.includes('videoAudio'), false, 'the Download mix must not include video audio');
  assert.equal(mixExport.includes('videoUrl'), false, 'the Download mix must not include the video');
  assert.equal(mixExport.includes('videoName'), false, 'the Download mix must not include the video name');
});

test('removed audio mutes the element and clears the lane peaks', () => {
  assert.ok(video.includes('video.muted = muted || audioRemoved;'), 'the element must mute when the audio is removed');
  assert.ok(panel.includes('peaks={videoAudioRemoved ? null : (videoAudioInfo ? videoAudioInfo.peaks : null)}'), 'the lane must receive null peaks when the audio is removed');
  const handlerAt = panel.indexOf('const handleSplitAudioRemove');
  assert.ok(handlerAt > -1, 'the kept remove handler must exist');
  assert.ok(panel.slice(handlerAt, handlerAt + 400).includes('setVideoAudioRemoved(true)'), 'removing the audio must set the removed flag');
});

test('the lane canvas draws the buildPeaks pyramid, not a flat array', () => {
  assert.ok(video.includes('peaks.levels'), 'the lane must read the pyramid levels');
  assert.ok(video.includes('mins[idx]'), 'the lane must draw the level mins/maxs');
  assert.equal(video.includes('peaks[Math.min(peaks.length'), false, 'the flat-array index that flattened every peak to 0 must be gone');
});