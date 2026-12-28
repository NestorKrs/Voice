import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_VIDEO_SPLIT_BYTES,
  MAX_VIDEO_SPLIT_SECONDS,
  videoSplitRejection,
} from '../src/mixVideo.js';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const boundary = readFileSync(new URL('../src/VideoPanelBoundary.jsx', import.meta.url), 'utf8');
const mixVideo = readFileSync(new URL('../src/mixVideo.js', import.meta.url), 'utf8');
const mixSession = readFileSync(new URL('../src/mixSession.js', import.meta.url), 'utf8');

test('videoSplitRejection allows exactly 200 MB and 660 s', () => {
  assert.equal(MAX_VIDEO_SPLIT_BYTES, 209715200);
  assert.equal(MAX_VIDEO_SPLIT_SECONDS, 660);
  assert.equal(videoSplitRejection(0, 0), '');
  assert.equal(videoSplitRejection(MAX_VIDEO_SPLIT_BYTES, MAX_VIDEO_SPLIT_SECONDS), '');
});

test('videoSplitRejection refuses over either limit with its exact message', () => {
  assert.equal(videoSplitRejection(MAX_VIDEO_SPLIT_BYTES + 1, 1), 'Audio was not split: the video is larger than 200 MB.');
  assert.equal(videoSplitRejection(1, MAX_VIDEO_SPLIT_SECONDS + 1), 'Audio was not split: the video is longer than 660 s.');
  assert.equal(videoSplitRejection(MAX_VIDEO_SPLIT_BYTES + 1, MAX_VIDEO_SPLIT_SECONDS + 1), 'Audio was not split: the video is larger than 200 MB.');
});

test('videoSplitRejection refuses an unknown size or duration', () => {
  assert.equal(videoSplitRejection(NaN, 10), 'Audio was not split: the video size is unknown.');
  assert.equal(videoSplitRejection(1, NaN), 'Audio was not split: the video duration is unknown.');
  assert.equal(videoSplitRejection(-1, 10), 'Audio was not split: the video size is unknown.');
});

test('the picture is set from the object URL before any file read, and the split is separate', () => {
  const applyAt = panel.indexOf('const applyVideoFile = (file) => {');
  assert.ok(applyAt > -1, 'applyVideoFile must exist');
  const splitAt = panel.indexOf('const splitVideoAudio', applyAt);
  assert.ok(splitAt > applyAt, 'splitVideoAudio must follow applyVideoFile');
  const apply = panel.slice(applyAt, splitAt);
  assert.ok(apply.includes('URL.createObjectURL(file)'), 'the picture must come from the file URL');
  assert.equal(apply.includes('arrayBuffer'), false, 'the picture path must not read the file');
  assert.ok(apply.includes('if (videoUrl) URL.revokeObjectURL(videoUrl)'), 'replacing must still revoke the old URL');
  const splitEnd = panel.indexOf('const removeVideo', splitAt);
  assert.ok(splitEnd > splitAt, 'removeVideo must follow the split');
  const split = panel.slice(splitAt, splitEnd);
  assert.ok(split.includes('file.arrayBuffer()'), 'the split reads the file');
  assert.ok(split.includes('videoSplitRejection('), 'the split must check the limits first');
  assert.ok(split.includes('MAX_VIDEO_SPLIT_SECONDS'), 'the split must enforce the 660 s limit');
  assert.ok(panel.includes('videoSplitRejection, MAX_VIDEO_SPLIT_SECONDS'), 'MixerPanel must import both helpers');
});

test('the dock content is wrapped in the error boundary with a Remove video fallback', () => {
  const dockAt = panel.indexOf("className={'mixer-video-dock'");
  assert.ok(dockAt > -1, 'the dock must exist');
  const wrapAt = panel.indexOf('<VideoPanelBoundary', dockAt);
  assert.ok(wrapAt > dockAt, 'the boundary must follow the dock opening');
  const dockEnd = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));
  const boundaryEnd = panel.indexOf('</VideoPanelBoundary>', wrapAt);
  assert.ok(boundaryEnd > wrapAt && boundaryEnd < dockEnd, 'the boundary must close inside the dock');
  assert.ok(panel.includes('onRemove={handleRemoveVideo}'), 'the boundary must offer Remove video');
  assert.ok(boundary.includes('Remove video'), 'the fallback must show a Remove video button');
  assert.ok(boundary.includes('getDerivedStateFromError'), 'the boundary must catch render errors');
  assert.ok(boundary.includes('mixer-video-boundary'), 'the fallback must carry its class');
  assert.ok(css.includes('.mixer-video-boundary'), 'the fallback must have CSS');
});

test('an unplayable format shows the exact message plus the media error code', () => {
  assert.ok(video.includes("'This browser cannot play this video format.'"), 'the message must be the exact text');
  assert.ok(video.includes('videoFormatError(code)'), 'the element error must pass the media code');
  assert.ok(video.includes('media error code'), 'the code must be shown');
});

test('the load event never calls full screen; only the app button does', () => {
  assert.equal(/requestFullscreen/.test(video), false, 'MixerVideo must never request full screen');
  assert.equal(/requestFullscreen/.test(css), false, 'CSS must not request full screen');
  const metaAt = panel.indexOf('onMetadata={(duration, width, height)');
  const metaEnd = panel.indexOf('onPlayError=', metaAt);
  assert.ok(metaAt > -1 && metaEnd > metaAt, 'the metadata handler must exist');
  assert.equal(/requestFullscreen/.test(panel.slice(metaAt, metaEnd)), false, 'loading metadata must not request full screen');
  const applyAt = panel.indexOf('const applyVideoFile = (file) => {');
  const applyEnd = panel.indexOf('const splitVideoAudio', applyAt);
  assert.ok(applyAt > -1 && applyEnd > applyAt, 'applyVideoFile must exist');
  assert.equal(/requestFullscreen/.test(panel.slice(applyAt, applyEnd)), false, 'applying a video must not request full screen');
  assert.ok(app.includes('element.requestFullscreen()'), 'the shortcut must still request it on the app root');
  assert.ok(panel.includes('stage.requestFullscreen()'), 'the Mixer button must request the stage');
  assert.equal(/requestFullscreen/.test(panel.slice(metaAt, metaEnd)), false, 'loading metadata must not request full screen');
});

test('the shortcut uses the app root and the Mixer button uses the stage; Escape exits', () => {
  assert.ok(app.includes('document.fullscreenElement === appRef.current'), 'the app root must own the full-screen state');
  assert.ok(app.includes('fullscreenchange'), 'the label must follow the browser fullscreen state');
  assert.ok(app.includes("event.key === 'Escape'") && app.includes('document.exitFullscreen'), 'Esc must exit full screen');
  assert.ok(app.includes('mixerFullscreen'), 'the app must pass the full-screen state to the MixerPanel');
  assert.ok(!panel.includes('fullscreenRef'), 'the panel must not pass a video-element fullscreen ref');
  assert.ok(panel.includes('stage.requestFullscreen()'), 'the panel requests the stage, not the app root');
  assert.ok(panel.includes("videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'"), 'the dock button must offer Full screen');
  assert.ok(app.includes('Full screen was refused by the browser'), 'a refused request must show its exact message');
});

test('restored videos are split again unless their audio was removed, and failures reach both notices', () => {
  assert.ok(panel.includes('useRef(restoredSnapshot ? restoredSnapshot.videoDuration || 0 : 0)'), 'restored duration ref starts ready for the split effect');
  const effectAt = panel.indexOf('useEffect(() => {', panel.indexOf('const splitVideoAudio ='));
  const effectEnd = panel.indexOf('}, [videoUrl, videoDuration, videoAudioRemoved]);', effectAt);
  assert.ok(effectAt > -1 && effectEnd > effectAt, 'split effect watches restored video and removal state');
  const effect = panel.slice(effectAt, effectEnd);
  assert.ok(effect.includes('!videoUrl || !videoFileRef.current || videoSplitStartedRef.current || videoAudioRemoved'), 'removal blocks a restore split');
  assert.ok(effect.includes('splitVideoAudio(videoFileRef.current, request)'), 'restoration re-decodes the restored File');
  const failure = panel.slice(panel.indexOf('const failVideoAudio ='), panel.indexOf('const splitVideoAudio ='));
  assert.ok(failure.includes('showStatus(reason, true)'), 'the exact failure is shown in the status bar');
  const splitAt = panel.indexOf('const splitVideoAudio =');
  const removeAt = panel.indexOf('const removeVideo', splitAt);
  const split = panel.slice(splitAt, removeAt);
  assert.ok(split.includes('await decodeAudio(bytes)'), 'decode errors reach the split catch');
  assert.ok(split.includes('failVideoAudio(message)'), 'the exact failure is routed to the Mixer notice');
  assert.ok(panel.includes('showStatus(reason, true)'), 'the Mixer notice shows the exact reason in the status bar');
  assert.ok(panel.includes('videoAudioInfoRef') || panel.includes('setVideoAudioInfo'), 'the decoded audio info is held in a ref/state, not a session field');
  assert.ok(mixSession.includes("'videoFile'"), 'the source File is retained for restore');
  assert.ok(mixSession.includes("'videoAudioRemoved'"), 'removed-video-audio state is retained');
  assert.equal(mixSession.includes("'videoAudioInfo'"), false, 'decoded waveform data is not stored in the session');
  assert.equal(mixSession.includes("'videoAudioPeaks'"), false, 'peaks are not stored in the session');
});
test('the video holds the last frame past the end and uses the 0.15 s resync', () => {
  assert.ok(video.includes('const pastEnd = durationSec > 0 && at - offsetSec >= durationSec'), 'past the end must be detected');
  assert.ok(video.includes('const hold = pastEnd ? durationSec : 0'), 'the last frame must be held');
  assert.ok(mixVideo.includes('> 0.15'), 'the resync tolerance must be 0.15 s');
  assert.ok(video.includes('playsInline'), 'the element must keep playsInline');
  assert.equal(video.includes('autoPlay'), false, 'the element must not autoplay');
});

test('every load/split step logs step name, size, duration and result through one logger', () => {
  const helperAt = panel.indexOf('const logVideoStep = (step, size, duration, result) => {');
  assert.ok(helperAt > -1, 'the step logger must exist');
  const helperEnd = panel.indexOf('};', helperAt) + 2;
  const helper = panel.slice(helperAt, helperEnd);
  assert.ok(helper.includes('size'), 'the logger must include the size');
  assert.ok(helper.includes('duration'), 'the logger must include the duration');
  assert.ok(helper.includes('result'), 'the logger must include the result');
  for (const step of ['file rejected', 'file chosen', 'object URL created', 'split check', 'audio split', 'audio split failed', 'metadata']) {
    assert.ok(panel.includes("logVideoStep('" + step + "'"), 'the step must log through the four-field logger: ' + step);
  }
  assert.equal(panel.includes("logEvent('Mixer video file chosen"), false, 'the old file-chosen log must be gone');
  assert.equal(panel.includes("logEvent('Mixer video object URL created"), false, 'the old object-URL log must be gone');
  assert.equal(panel.includes("logEvent('Mixer video metadata:"), false, 'the old metadata log must be gone');
  assert.equal(panel.includes("logEvent('Mixer video audio split done"), false, 'the old split-done log must be gone');
  assert.equal(panel.includes("logEvent('Mixer video audio not split"), false, 'the old split-failure log must be gone');
  assert.equal(panel.includes("logEvent('Mixer video audio split failed')"), false, 'the old split-failure log must be gone');
});

test('a restored video starts its split from the saved duration', () => {
  const refAt = panel.indexOf('const videoDurationRef = useRef');
  assert.ok(refAt > -1, 'the duration ref exists');
  const ref = panel.slice(refAt, panel.indexOf(');', refAt) + 2);
  assert.ok(ref.includes('restoredSnapshot ? restoredSnapshot.videoDuration || 0 : 0'), 'the ref starts from the saved duration');
  const splitAt = panel.indexOf('const splitVideoAudio = async');
  assert.ok(splitAt > -1, 'splitVideoAudio exists');
  const effectAt = panel.indexOf('useEffect(() => {', splitAt);
  assert.ok(effectAt > splitAt, 'the split effect follows the splitter');
  const effectEnd = panel.indexOf('const removeVideo', effectAt);
  const effect = panel.slice(effectAt, effectEnd);
  assert.ok(effect.includes('videoDurationRef.current > 0'), 'the split still waits for a duration');
  assert.ok(effect.includes('videoAudioRemoved'), 'removed audio is not re-split');
});