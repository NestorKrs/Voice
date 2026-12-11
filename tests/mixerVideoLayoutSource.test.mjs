import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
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

const rowBlock = () => {
  const at = panel.indexOf('className="mixer-video-row"');
  assert.ok(at > -1, 'the full-width picture row must exist');
  const end = panel.indexOf('className="mixer-track-heads"', at);
  assert.ok(end > at, 'the row must end before the track heads');
  return panel.slice(at, end);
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

test('the full-width picture row sits above the track heads and lanes', () => {
  const rowAt = panel.indexOf('className="mixer-video-row"');
  const trackAt = panel.indexOf('className="mixer-track-heads"');
  const railAt = panel.indexOf('<VideoRail');
  assert.ok(rowAt > -1, 'the full-width picture row must exist');
  assert.ok(trackAt > rowAt, 'the row must be before the track heads');
  assert.ok(railAt > rowAt, 'the rail must be after the row');
  const block = rowBlock();
  assert.ok(panel.includes('{videoUrl ? ('), 'the row must be conditional on a loaded video');
  assert.ok(block.includes('<MixerVideo'), 'the row must render MixerVideo');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
  assert.equal(rail.includes('<MixerVideo'), false, 'the rail must not render the picture');
  assert.equal(panel.includes('videoNode='), false, 'the panel must not pass the picture to the rail');
  assert.equal(rail.includes('videoNode'), false, 'VideoRail must not take a picture node');
});

test('the row footer holds the controls under the picture', () => {
  const block = rowBlock();
  const videoAt = block.indexOf('<MixerVideo');
  const footerAt = block.indexOf('className="mixer-video-row-footer"');
  assert.ok(videoAt > -1, 'the row must render MixerVideo');
  assert.ok(footerAt > videoAt, 'the controls must be under the picture');
  assert.ok(block.includes('className="mixer-video-row-audio"'), 'the footer must hold the audio group');
  assert.ok(block.includes('aria-label="Video audio volume"'), 'the footer must keep the volume slider');
  assert.ok(block.includes('aria-label="Remove video"'), 'the footer must keep the single Remove video button');
  assert.ok(block.includes('Export SRT'), 'the footer must keep the subtitle export');
  assert.ok(block.includes('onClick={onExportVideoSrt}'), 'the SRT export must call the panel handler');
  assert.ok(block.includes('toggleVideoMute'), 'the footer mute must use the panel toggle handler');
  assert.ok(block.includes('onClick={handleRemoveVideo}'), 'the Remove video button must call the handler');
});

test('heads and timeline share the two-row 208px grid and the rail owns the third column', () => {
  assert.match(rule('mixer-timeline-headers'), /grid-template-columns: 208px minmax\(0, 1fr\) var\(--video-rail-width, 280px\)/);
  assert.match(rule('mixer-timeline-headers'), /grid-template-rows: auto minmax\(0, 1fr\)/);
  assert.match(rule('mixer-video-row'), /grid-column: 1 \/ -1/);
  assert.match(rule('mixer-video-row'), /grid-row: 1/);
  assert.match(rule('mixer-track-heads'), /grid-column: 1/);
  assert.match(rule('mixer-track-heads'), /grid-row: 2/);
  assert.match(rule('mixer-timeline'), /grid-column: 2/);
  assert.match(rule('mixer-timeline'), /grid-row: 2/);
  assert.match(rule('mixer-timeline'), /grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(rule('video-rail'), /grid-column: 3/);
  assert.match(rule('video-rail'), /grid-row: 2 \/ -1/);
});

test('the phone layout keeps the row full width and the rail a 32px tab', () => {
  const at = css.indexOf('@media (max-width: 900px)');
  assert.ok(at > -1, 'expected the 900px media query');
  const block = css.slice(at, css.indexOf('@media (max-width: 768px)', at));
  assert.match(block, /\.mixer-video-row \{ grid-column: 1; grid-row: 1; \}/);
  assert.match(block, /\.mixer-track-heads \{ grid-column: 1; grid-row: 2; \}/);
  assert.match(block, /\.mixer-timeline \{ grid-column: 1; grid-row: 3;/);
  assert.match(block, /\.video-rail \{ grid-column: 1; grid-row: 4; justify-self: start; width: 32px; \}/);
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
  assert.equal(rail.includes('Export SRT'), false, 'Export SRT arrives in the picture row footer');
  assert.equal(rail.includes('onExportSrt'), false, 'the rail must not take an export handler');
  assert.equal(rail.includes('<MixerVideo'), false, 'the rail must not render the picture');
  assert.equal(panel.includes('mixer-video-row'), true, 'MixerPanel must render the picture in the full-width row');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
});