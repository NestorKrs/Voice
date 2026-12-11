import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => {
  const at = css.indexOf('.' + selector + ' {');
  assert.ok(at > -1, 'missing CSS rule .' + selector);
  const end = css.indexOf('}', at);
  assert.ok(end > at, 'unterminated CSS rule .' + selector);
  return css.slice(at, end + 1);
};

const between = (text, start, end) => {
  const at = text.indexOf(start);
  assert.ok(at > -1, 'missing: ' + start);
  const to = text.indexOf(end, at);
  assert.ok(to > at, 'missing end for: ' + start);
  return text.slice(at, to);
};

test('the VIDEO track head is last after MUSIC', () => {
  const voiceAt = panel.indexOf('<span className="mixer-track-head-name">VOICE</span>');
  const sfxAt = panel.indexOf('<span className="mixer-track-head-name">SFX</span>');
  const musicAt = panel.indexOf('<span className="mixer-track-head-name">MUSIC</span>');
  const videoAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  assert.ok(voiceAt > 0, 'VOICE track head must exist');
  assert.ok(sfxAt > 0, 'SFX track head must exist');
  assert.ok(musicAt > 0, 'MUSIC track head must exist');
  assert.ok(videoAt > 0, 'VIDEO track head must exist');
  assert.ok(sfxAt > voiceAt, 'SFX must come after VOICE');
  assert.ok(musicAt > sfxAt, 'MUSIC must come after SFX');
  assert.ok(videoAt > musicAt, 'VIDEO must come after MUSIC');
  assert.equal((panel.match(/mixer-track-head-name">VIDEO</g) || []).length, 1, 'exactly one VIDEO track head');
});

test('the VIDEO track head is labeled VIDEO', () => {
  const headAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  assert.ok(headAt > -1, 'VIDEO track head must exist');
  const headEnd = panel.indexOf('</span>', headAt);
  assert.ok(headEnd > headAt, 'track head must close');
  const head = panel.slice(headAt, headEnd + 7);
  assert.equal(head, '<span className="mixer-track-head-name">VIDEO</span>');
});

test('the picture goes back into the rail spot, not a top row', () => {
  assert.equal(panel.includes('mixer-video-row'), false, 'the full-width picture row must be gone');
  assert.equal(css.includes('.mixer-video-row'), false, 'the picture row CSS must be gone');
  assert.ok(panel.includes('videoNode={videoUrl ? ('), 'the panel must pass the picture to the rail as videoNode');
  assert.ok(rail.includes('{videoNode}'), 'the rail must render the picture node in its loaded panel');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
});

test('heads and timeline share the single row of the 208px grid', () => {
  assert.match(rule('mixer-timeline-headers'), /grid-template-columns: 208px minmax\(0, 1fr\)/);
  assert.match(rule('mixer-timeline-headers'), /grid-template-rows: minmax\(0, 1fr\)/);
  assert.match(rule('mixer-track-heads'), /grid-column: 1/);
  assert.match(rule('mixer-track-heads'), /grid-row: 1/);
  assert.match(rule('mixer-timeline'), /grid-column: 2/);
  assert.match(rule('mixer-timeline'), /grid-row: 1/);
  assert.match(rule('mixer-lanes-wrap'), /grid-row: 1/);
  assert.match(rule('video-rail'), /grid-row: 1 \/ -1/);
});

test('the rail controls sit under the picture and hold audio plus SRT export', () => {
  const nodeAt = panel.indexOf('videoNode={videoUrl ? (');
  assert.ok(nodeAt > -1, 'the panel must pass the picture node to the rail');
  const rowBlock = panel.slice(nodeAt, panel.indexOf('onReplace={applyVideoFile}', nodeAt));
  const footerAt = rowBlock.indexOf('className="mixer-video-rail-controls"');
  assert.ok(footerAt > -1, 'the rail node must have controls');
  assert.ok(rowBlock.indexOf('<MixerVideo') < footerAt, 'the controls must be under the picture');
  assert.ok(rowBlock.includes('className="mixer-video-rail-audio"'), 'the controls must hold the audio group');
  assert.ok(rowBlock.includes('aria-label="Video audio volume"'), 'the controls must hold the volume control');
  assert.ok(rowBlock.includes('aria-label="Remove video"'), 'the controls must hold the single Remove video button');
  assert.ok(rowBlock.includes('Export SRT'), 'the controls must hold the subtitle export');
  assert.ok(rowBlock.includes('onClick={onExportVideoSrt}'), 'the SRT export must call the panel handler');
});

test('mute/volume/remove video controls preserved', () => {
  const nodeAt = panel.indexOf('videoNode={videoUrl ? (');
  const rowBlock = panel.slice(nodeAt, panel.indexOf('onReplace={applyVideoFile}', nodeAt));
  assert.equal((rowBlock.match(/aria-label="Remove video"/g) || []).length, 1, 'exactly one Remove video button');
  assert.equal(rowBlock.includes('aria-label="Remove video audio"'), false, 'the audio-only X must be gone');
  assert.equal(panel.includes('const removeVideoAudio'), false, 'there is no audio-only remove handler');
  assert.ok(rowBlock.includes('onClick={toggleVideoMute}'), 'the mute button must call toggleVideoMute');
  assert.ok(rowBlock.includes('aria-label={videoMuted ? \'Unmute video audio\' : \'Mute video audio\'}'), 'the mute button must toggle its label');
  assert.ok(rowBlock.includes('onChange={(e) => setVideoAudioVolume(Number(e.target.value))}'), 'the volume slider must write the video volume');
  assert.ok(rowBlock.includes('onClick={handleRemoveVideo}'), 'the Remove video button must call the handler');
});

test('the VIDEO lane is last and conditional on a loaded video', () => {
  const voiceTrack = panel.indexOf("className={'mixer-track' + (params.voiceGain");
  const sfxTrack = panel.indexOf("className={'mixer-track mixer-sfx-track'");
  const musicTrack = panel.indexOf("className={'mixer-track' + (params.musicGain");
  const videoTrack = panel.indexOf('className="mixer-track mixer-video-track"');
  assert.ok(voiceTrack > 0 && sfxTrack > 0 && musicTrack > 0 && videoTrack > 0, 'all four lanes must exist');
  assert.ok(voiceTrack < sfxTrack, 'VOICE lane must be first');
  assert.ok(sfxTrack < musicTrack, 'SFX lane must come after VOICE');
  assert.ok(musicTrack < videoTrack, 'MUSIC lane must come before VIDEO');
  const laneAt = panel.indexOf('<VideoAudioLane');
  assert.ok(laneAt > videoTrack, 'the VIDEO lane must be inside the VIDEO track');
  const laneCond = panel.lastIndexOf('{videoUrl ? (', laneAt);
  assert.ok(laneCond > -1 && laneAt - laneCond < 400, 'the VIDEO lane must be conditional on videoUrl');
  const headAt = panel.indexOf('<span className="mixer-track-head-name">VIDEO</span>');
  const headCond = panel.lastIndexOf('{videoUrl ? (', headAt);
  assert.ok(headCond > -1 && headAt - headCond < 300, 'the VIDEO head must be conditional on videoUrl');
});

test('the rail collapses to its 32px tab and keeps only loading/replacing', () => {
  assert.ok(rail.includes('video-rail-collapsed'), 'the rail must have the collapsed tab');
  assert.match(css, /\.video-rail-collapsed \{[^}]*width: 32px/);
  assert.ok(rail.includes('Replace video'), 'the rail must keep Replace video');
  assert.equal(rail.includes('Export SRT'), false, 'Export SRT arrives via the videoNode the panel passes');
  assert.equal(rail.includes('onExportSrt'), false, 'the rail must not take an export handler');
  assert.equal(rail.includes('<MixerVideo'), false, 'the rail must not render the picture');
  assert.ok(panel.includes('<MixerVideo'), 'MixerPanel must render the picture in the rail node');
  assert.ok(rail.includes('{videoNode}'), 'the rail must render the picture node');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
});