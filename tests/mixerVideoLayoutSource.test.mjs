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

test('the dock sits after the track rows and lanes and renders under videoUrl', () => {
  const trackAt = panel.indexOf('mixer-track-row');
  const dockAt = panel.indexOf("mixer-video-dock mixer-video-dock-'");
  const railAt = panel.indexOf('<VideoRail');
  assert.ok(trackAt > -1, 'the track rows must exist');
  assert.ok(dockAt > trackAt, 'the dock must come after the track rows');
  assert.ok(railAt > trackAt, 'the rail must come after the track rows');
  assert.ok(dockAt > railAt, 'the dock must come after the rail in the markup');
  const block = panel.slice(dockAt, panel.lastIndexOf(': null}', panel.indexOf('mixer-message')));
  assert.ok(panel.includes('{videoUrl ? ('), 'the dock must be conditional on a loaded video');
  assert.ok(block.includes('<MixerVideo'), 'the dock must render MixerVideo');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
  assert.equal(panel.includes('mixer-video-row'), false, 'the old picture row must be gone');
  assert.equal(rail.includes('<MixerVideo'), false, 'the rail must not render the picture');
  assert.equal(panel.includes('videoNode='), false, 'the panel must not pass the picture to the rail');
  assert.equal(rail.includes('videoNode'), false, 'VideoRail must not take a picture node');
});

test('the dock controls row holds the controls under the picture', () => {
  const dockAt = panel.indexOf("mixer-video-dock mixer-video-dock-'");
  const videoAt = panel.indexOf('<MixerVideo', dockAt);
  const controlsAt = panel.indexOf('mixer-video-dock-controls', dockAt);
  const actionsAt = panel.indexOf('mixer-video-dock-actions', dockAt);
  assert.ok(videoAt > -1, 'the dock must render MixerVideo');
  assert.ok(controlsAt > videoAt, 'the controls must be under the picture');
  assert.ok(actionsAt > controlsAt, 'the buttons row must be below the controls');
  const controls = panel.slice(controlsAt, actionsAt);
  assert.ok(controls.includes('aria-label="Video audio volume"'), 'the controls row must keep the volume slider');
  assert.ok(controls.includes('aria-label="Remove video"'), 'the controls row must keep the single Remove video button');
  assert.ok(controls.includes('toggleVideoMute'), 'the dock mute must use the panel toggle handler');
  assert.ok(controls.includes('onClick={handleRemoveVideo}'), 'the Remove video button must call the handler');
  assert.equal(controls.includes('Export SRT'), false, 'Export SRT belongs in the buttons row, not the controls row');
  const actions = panel.slice(actionsAt, panel.lastIndexOf(': null}', panel.indexOf('mixer-message')));
  assert.ok(actions.includes('Export SRT'), 'the buttons row must keep Export SRT');
  assert.ok(actions.includes('onClick={onExportVideoSrt}'), 'the SRT export must call the panel handler');
  assert.ok(actions.includes('Replace video'), 'the buttons row must keep Replace video');
});

test('the track rows are 208px grids and the rail is a flex child', () => {
  assert.match(rule('mixer-track-row'), /grid-template-columns: 208px minmax\(0, 1fr\)/);
  assert.match(rule('mixer-track-head'), /align-self: stretch/);
  assert.match(rule('mixer-timeline-rows'), /flex: 1 1 auto/);
  assert.match(rule('mixer-timeline-rows'), /width: auto/);
  assert.match(rule('mixer-timeline-rows'), /min-width: 0/);
  assert.match(rule('mixer-rows-area'), /display: flex/);
  assert.match(rule('mixer-rows-area'), /flex-direction: row/);
  assert.match(rule('mixer-timeline-headers'), /display: flex/);
  assert.match(rule('mixer-timeline-headers'), /flex-direction: column/);
  assert.match(rule('video-rail'), /flex: 0 0 auto/);
  assert.match(rule('video-rail'), /width: var\(--video-rail-width, 32px\)/);
});

test('the phone layout keeps the row full width and the rail a 32px tab', () => {
  const at = css.indexOf('@media (max-width: 900px)');
  assert.ok(at > -1, 'expected the 900px media query');
  const block = css.slice(at, css.indexOf('@media (max-width: 768px)', at));
  assert.match(block, /\.mixer-chip-row, \.mixer-timeline-rows \{ width: 100%; \}/);
  assert.match(block, /\.video-rail \{ width: 32px; justify-self: start; \}/);
  assert.equal(block.includes('.mixer-track-heads'), false, 'the old header column is gone');
  assert.equal(block.includes('.mixer-timeline '), false, 'the old timeline grid is gone');
});

test('the VIDEO lane is last and conditional on a loaded video', () => {
  const voiceTrack = panel.indexOf("className={'mixer-track-row' + (params.voiceGain");
  const sfxTrack = panel.indexOf("className={'mixer-track-row mixer-sfx-track'");
  const musicTrack = panel.indexOf("className={'mixer-track-row' + (params.musicGain");
  const videoTrack = panel.indexOf("className={'mixer-track-row mixer-video-track'");
  assert.ok(voiceTrack > 0 && sfxTrack > 0 && musicTrack > 0 && videoTrack > 0, 'all four lanes must exist');
  assert.ok(voiceTrack < sfxTrack, 'VOICE lane must be first');
  assert.ok(sfxTrack < musicTrack, 'SFX lane must come after VOICE');
  assert.ok(musicTrack < videoTrack, 'MUSIC lane must come before VIDEO');
  const laneAt = panel.indexOf('<VideoAudioLane');
  assert.ok(laneAt > videoTrack, 'the VIDEO lane must be inside the VIDEO track');
  const laneCond = panel.lastIndexOf('{videoUrl ? (', laneAt);
  assert.ok(laneCond > -1 && laneAt - laneCond < 900, 'the VIDEO lane must be conditional on videoUrl');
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
  assert.equal(panel.includes('mixer-video-row'), false, 'MixerPanel must not render the old full-width picture row');
  assert.ok(panel.includes('mixer-video-dock'), 'MixerPanel must render the picture in the dock');
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
});