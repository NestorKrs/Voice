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
  const at = panel.indexOf('className="mixer-video-row"');
  assert.ok(at > -1, 'the full-width picture row must exist');
  const end = panel.indexOf('className="mixer-track-heads"', at);
  assert.ok(end > at, 'the row must end before the track heads');
  return panel.slice(at, end);
};

test('the panel passes the mute and volume state into the full-width picture row MixerVideo', () => {
  assert.ok(panel.includes('const [videoMuted, setVideoMuted]'), 'the panel keeps the videoMuted state');
  assert.ok(panel.includes('const [videoVolume, setVideoVolume]'), 'the panel keeps the videoVolume state');
  assert.ok(panel.includes('const toggleVideoMute'), 'the panel keeps the mute handler');
  const block = rowBlock();
  assert.ok(block.includes('muted={videoMuted}'), 'the rail picture MixerVideo must receive muted');
  assert.ok(block.includes('volume={videoVolume}'), 'the rail picture MixerVideo must receive volume');
});

test('the full-width picture row MixerVideo receives muted and volume from the panel', () => {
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
    'useEffect(() => {\n    const video = videoRef.current;\n    if (!video) return;\n    video.muted = muted;',
    '}, [muted, volume]'
  );
  assert.ok(effect.includes('video.muted = muted;'), 'the effect must write video.muted');
  assert.ok(effect.includes('video.volume = volume;'), 'the effect must write video.volume');
  assert.equal(effect.includes('revokeObjectURL'), false, 'the effect must not revoke the object URL');
  assert.equal(video.includes('revokeObjectURL'), false, 'MixerVideo must not revoke the URL on unmount');
});

test('the video audio controls keep exactly one Remove video X', () => {
  const block = rowBlock();
  const actionsAt = block.indexOf('className="mixer-video-row-audio"');
  assert.ok(actionsAt > -1, 'the row audio controls must exist');
  assert.equal((block.slice(actionsAt).match(/className="icon-btn mixer-remove"/g) || []).length, 1, 'exactly one remove X');
  assert.ok(block.slice(actionsAt).includes('aria-label="Remove video"'), 'the kept X must be Remove video');
  assert.equal(block.includes('aria-label="Remove video audio"'), false, 'the audio-only X must be gone');
  assert.equal(panel.includes('const removeVideoAudio'), false, 'there is no audio-only remove handler');
  assert.equal(panel.includes('Remove video audio'), false, 'the removed label must not remain');
  assert.ok(block.includes('toggleVideoMute'), 'the footer mute must use the panel toggle handler');
  assert.ok(block.includes('aria-label="Video audio volume"'), 'the footer must keep the volume slider');
  assert.ok(block.includes('onClick={handleRemoveVideo}'), 'the Remove video button must call the handler');
});
