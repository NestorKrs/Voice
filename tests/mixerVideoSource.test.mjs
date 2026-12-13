import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const session = readFileSync(new URL('../src/mixSession.js', import.meta.url), 'utf8');
const mixVideo = readFileSync(new URL('../src/mixVideo.js', import.meta.url), 'utf8');

const dropStart = panel.indexOf('const onDrop = async (event)');
const dropEnd = panel.indexOf('const applyEffectFiles', dropStart);
const drop = panel.slice(dropStart, dropEnd);

test('a dropped video goes to the video path before the music path', () => {
  const fileBranch = drop.indexOf('isVideoName(files[0].name)');
  const musicBranch = drop.indexOf('applyMusicFile(files[0])');
  assert.ok(fileBranch > 0, 'the drop must test for a video');
  assert.ok(fileBranch < musicBranch, 'the video branch must come before the music branch');
  const browserBranch = drop.indexOf('isVideoName(file.name)');
  assert.ok(browserBranch > 0 && browserBranch < drop.indexOf('applyMusicFile(file)'), 'the browser-drop path must route video first');
});

test('the panel revokes the object URL on replace and remove, and on a real unmount only', () => {
  assert.equal(video.includes('useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, []);'), false, 'MixerVideo must not revoke on unmount: the rail remounts the element and the URL would die');
  assert.ok(panel.includes('if (videoUrl) URL.revokeObjectURL(videoUrl)'), 'replacing a video must revoke the old URL (in MixerPanel)');
  const removeAt = panel.indexOf('const removeVideo = () =>');
  const removeEnd = panel.indexOf('const handleRemoveVideo', removeAt);
  assert.ok(panel.slice(removeAt, removeEnd).includes('URL.revokeObjectURL(videoUrl)'), 'removing the video must revoke its URL');
  assert.ok(panel.includes('panelMountedRef'), 'MixerPanel needs a mounted ref to tell a StrictMode remount from a real unmount');
  assert.ok(panel.includes('URL.revokeObjectURL(videoUrlRef.current)'), 'a real panel unmount must revoke the current URL');
  assert.ok(panel.includes('setTimeout(() => {'), 'the unmount cleanup must wait a tick so a StrictMode remount survives');
});

test('the export uses the mix length, never a separate video-only or video-less length', () => {
  assert.ok(panel.includes('totalSec: mixSec'), 'renderMix must get the mix length');
  assert.equal(/\bexportSec\b/.test(panel), false, 'there must be no separate export length');
  assert.ok(panel.includes('videoEndSec'), 'the video end must join the timeline length');
  assert.ok(panel.includes('laneEndsSec'), 'the video end must be added to the lane ends');
  const renderAt = panel.indexOf('renderMix({');
  assert.ok(renderAt > 0);
  assert.equal(panel.slice(renderAt, renderAt + 400).includes('videoEndSec'), false, 'renderMix must not get the video length directly');
});

test('removing the video clears the audio-removed flag and the split audio has its own remove', () => {
  const removeAt = panel.indexOf('const removeVideo = () =>');
  assert.ok(removeAt > -1, 'removeVideo must exist');
  const handleAt = panel.indexOf('const handleRemoveVideo', removeAt);
  assert.ok(handleAt > removeAt, 'handleRemoveVideo must follow removeVideo');
  const body = panel.slice(removeAt, handleAt);
  assert.ok(body.includes('setVideoAudioRemoved(false)'), 'removing the video must clear the audio-removed flag');
  assert.ok(body.includes('setVideoAudioInfo(null)'), 'removing the video must clear the split audio');
  assert.ok(panel.slice(removeAt, removeAt + 200).includes('setVideoUrl(null)'), 'remove video must clear the element');
  const splitAt = panel.indexOf('const handleSplitAudioRemove');
  assert.ok(splitAt > removeAt, 'the split audio must have its own remove handler');
  assert.ok(panel.slice(splitAt, splitAt + 400).includes('setVideoAudioInfo(null)'), 'removing the split audio must clear the peaks');
  assert.equal((panel.match(/aria-label="Remove video audio"/g) || []).length, 0, 'the video remove keeps the Remove video label');
  assert.equal(panel.includes('Remove audio'), false, 'no Remove audio control may remain (button removed, handler kept)');
});

test('the video path makes no request, speech call or request counter', () => {
  assert.equal(/fetch\s*\(/.test(video), false, 'MixerVideo must not fetch');
  assert.equal(video.includes('requestSpeech'), false);
  assert.equal(video.includes('usedToday'), false);
  assert.equal(/fetch\s*\(/.test(mixVideo), false, 'mixVideo.js is pure and must not fetch');
  assert.equal(mixVideo.includes('requestSpeech'), false);
});

test('the picture is a 16:9 frame with no native controls and no interval, and follows the live position', () => {
  assert.ok(css.includes('.mixer-video-frame {') && css.includes('aspect-ratio: 16 / 9'), 'the frame must be 16:9');
  assert.ok(css.includes('.mixer-video { display: block; width: auto; max-width: 100%; height: auto; max-height: 100%; object-fit: contain;'), 'the video must be auto width, capped by the frame, contain');
  assert.ok(video.includes('controls={false}'));
  assert.equal(video.includes('setInterval'), false, 'the video must not start a timer');
  assert.ok(video.includes('positionRef') && video.includes('livePosition'), 'while playing it reads the live engine position itself');
  assert.ok(video.includes('if (text === captionTextRef.current) return;'), 'the caption state changes only when the subtitle cue changes');
  assert.ok(video.includes('needsResync') && video.includes('videoTargetSec'), 'sync must use the existing position and the resync rule');
});

test('the session keeps the video file, offset, mute, volume and audio-removed', () => {
  for (const field of ['videoFile', 'videoOffset', 'videoMuted', 'videoVolume', 'videoAudioRemoved']) {
    assert.ok(session.includes("'" + field + "'"), 'SESSION_FIELDS is missing ' + field);
  }
});

test('the folder panel offers Use as video for a video row', () => {
  assert.ok(browser.includes('isVideoName(row.name) ? \'Use as video\' : \'Use as music\''));
  assert.ok(browser.includes('const useAsVideo = (row)'));
  assert.ok(browser.includes('onUseAsVideo(file)'));
});