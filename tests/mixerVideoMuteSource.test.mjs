// retargeted 20261227-5: the Remove video X moved from the header to the lane caption.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');

const slice = (text, start, end) => {
  const at = text.indexOf(start);
  assert.ok(at > -1, 'missing: ' + start);
  const to = text.indexOf(end, at);
  assert.ok(to > at, 'missing end for: ' + start);
  return text.slice(at, to);
};

const rowBlock = () => {
  const at = panel.indexOf("className={'mixer-video-dock'");
  assert.ok(at > -1, 'the video dock must exist');
  const end = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));
  assert.ok(end > at, 'the dock must close');
  return panel.slice(at, end);
};

test('the panel passes the mute and volume state into the video dock MixerVideo', () => {
  assert.ok(panel.includes('const [videoMuted, setVideoMuted]'), 'the panel keeps the videoMuted state');
  assert.ok(panel.includes('const [videoVolume, setVideoVolume]'), 'the panel keeps the videoVolume state');
  assert.ok(panel.includes('const toggleVideoMute'), 'the panel keeps the mute handler');
  const block = rowBlock();
  assert.ok(block.includes('muted={videoMuted}'), 'the rail picture MixerVideo must receive muted');
  assert.ok(block.includes('volume={videoVolume}'), 'the rail picture MixerVideo must receive volume');
});

test('the video dock MixerVideo receives muted and volume from the panel', () => {
  assert.ok(video.includes('muted, volume,'), 'MixerVideo must accept the muted and volume props');
  assert.equal(rail.includes('<MixerVideo'), false, 'VideoRail must not render MixerVideo');
  const block = rowBlock();
  const videoAt = block.indexOf('<MixerVideo');
  assert.ok(videoAt > -1, 'the picture row must render MixerVideo');
  assert.ok(block.slice(videoAt).includes('muted={videoMuted}'), 'the picture row MixerVideo must receive muted');
  assert.ok(block.slice(videoAt).includes('volume={videoVolume}'), 'the picture row MixerVideo must receive volume');
});

test('MixerVideo writes muted and volume on the element on mount and on change', () => {
  const effect = slice(
    video,
    'useEffect(() => {\n    const video = videoRef.current;\n    if (!video) return;\n    if (elementAudio) {',
    '}, [muted, volume, audioRemoved, elementAudio]'
  );
  assert.ok(effect.includes('if (elementAudio) {'), 'the effect must keep the panel audio graph from double-applying volume');
  assert.ok(effect.includes('video.muted = muted || audioRemoved;'), 'the effect must mute the element when audio is removed');
  assert.ok(effect.includes('video.volume = Math.min(1, Math.max(0, volume));'), 'the effect must write the clamped video.volume (HTMLMediaElement caps at 1)');
  assert.ok(effect.includes('video.muted = Boolean(audioRemoved);'), 'the element-audio path must mute the element when audio is removed');
  assert.equal(effect.includes('revokeObjectURL'), false, 'the effect must not revoke the object URL');
  assert.equal(video.includes('revokeObjectURL'), false, 'MixerVideo must not revoke the URL on unmount');
});

test('the video lane caption carries the Remove video X and the header and dock carry none', () => {
  const headerAt = panel.indexOf('label="VIDEO"');
  assert.ok(headerAt > -1, 'the VIDEO header exists');
  const headerEnd = panel.indexOf('/>', headerAt);
  assert.ok(headerEnd > headerAt, 'MixerHead self-closes');
  const header = panel.slice(headerAt, headerEnd + 2);
  assert.equal((header.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 0, 'the one-line header has no Remove video X');
  assert.equal(header.includes('aria-label="Remove video"'), false, 'the header has no Remove video');
  const captionAt = panel.indexOf('mixer-lane-buttons', headerEnd);
  assert.ok(captionAt > -1, 'the lane caption exists');
  const caption = panel.slice(captionAt, panel.indexOf('</div>', captionAt));
  assert.equal((caption.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 1, 'the caption has the one Remove video X');
  assert.ok(caption.includes('aria-label="Remove video"'), 'the kept X must be Remove video');
  assert.ok(caption.includes('onClick={handleRemoveVideo}'), 'the caption X must call the handler');
  const block = rowBlock();
  assert.equal(block.includes('mixer-video-dock-actions'), false, 'the dock buttons row is gone');
  const actions = block.slice(block.indexOf('mixer-video-dock-size-row'));
  assert.equal((actions.match(/className="icon-btn edit-tool mixer-remove"/g) || []).length, 0, 'the dock must carry no Remove video X');
  assert.equal(panel.includes('aria-label="Remove video audio"'), false, 'the audio-only X must be gone');
  assert.equal(panel.includes('const removeVideoAudio'), false, 'there is no audio-only remove handler');
  assert.equal(panel.includes('Remove video audio'), false, 'the removed label must not remain');
  assert.equal(block.includes('mixer-video-dock-controls'), false, 'the dock controls row must be gone');
});
