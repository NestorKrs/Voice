// retargeted 20261227-5: the headers are one MixerHead line, not the old LaneHeader/controls row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const laneHeader = readFileSync(join(root, 'src/LaneHeader.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

test('each track header hides visible numbers but keeps accessible track identifiers', () => {
  assert.equal((panel.match(/className="mixer-track-controls"/g) || []).length, 0, 'the under-lane controls row must be gone');
  assert.ok(panel.indexOf("className={'mixer-track-row' + (params.voiceGain") > -1, 'expected the VOICE track row');
  assert.equal(panel.includes('className="mixer-track-heads"'), false, 'the old header column is gone');
  assert.equal(panel.includes('<LaneHeader'), false, 'the Mixer renders its own one-line header, not LaneHeader');
  assert.ok(panel.includes('function MixerHead'), 'the one-line header component exists');
  assert.ok(panel.includes('label="VOICE"'), 'the voice label is passed to the header');
  assert.ok(panel.includes('label={null}'), 'track numbers are hidden from the visible header');
  assert.ok(panel.includes("title={'Duck track ' + track.track}"), 'track title retains track number');
  assert.ok(panel.includes('aria-label={"Duck track " + track.track}'), 'track number remains in the Duck accessible name');
  assert.ok(panel.includes("title={'Loop track ' + track.track}"), 'Loop title retains track number');
  assert.ok(panel.includes('aria-label={"Loop track " + track.track}'), 'track number remains in the Loop accessible name');
  const header = css.split('\n').find((line) => line.startsWith('.mixer-lane-head-line {'));
  assert.ok(header && header.includes('flex-direction: column'), 'the label sits above the controls');
  const controls = css.split('\n').find((line) => line.startsWith('.mixer-lane-head-line > .mixer-head-row {'));
  assert.ok(controls && controls.includes('width: 100%'), 'the controls use the full freed width');
  const slider = css.split('\n').find((line) => line.startsWith('.mixer-lane-head-line > .mixer-head-row > .pill-slider {'));
  assert.ok(slider && slider.includes('flex: 1 1 auto') && slider.includes('width: auto'), 'the slider takes the remaining width');
  assert.ok(panel.includes('label="VIDEO"'), 'the video label is passed to the header');
  assert.ok(panel.includes('volumeAriaLabel="Voice volume"'), 'voice volume in the header');
  assert.ok(panel.includes('volumeAriaLabel={\'Track \' + track.track + \' volume\'}'), 'track volume in the header');
  assert.ok(panel.includes('volumeAriaLabel="Video volume"'), 'video volume in the header');
});

test('the 208px track row column is the grid and the head stretches', () => {
  assert.match(css, /\.mixer-track-row \{[^}]*grid-template-columns: var\(--lane-head-w\) minmax\(0, 1fr\)/);
  assert.match(css, /\.mixer-track-head \{[^}]*align-self: stretch/);
  assert.match(css, /\.mixer-track-head \{[^}]*height: auto/);
});

test('the readout row is before the ruler in the markup', () => {
  const mixRow = panel.indexOf('className="mixer-mix-row"');
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const lanes = panel.indexOf('className="mixer-lanes"');
  assert.ok(mixRow > -1, 'expected the mix row');
  assert.ok(ruler > -1, 'expected the ruler');
  assert.ok(clipTimeRow > -1, 'expected the clip time row');
  assert.ok(lanes > -1, 'expected the lanes');
  assert.ok(clipTimeRow < ruler && ruler < lanes && lanes < mixRow, 'the order must be clip-time-row < ruler < lanes < mixRow');
});

test('the playhead is a single element and the lane collapses to the shared dashed strip height', () => {
  assert.equal((panel.match(/className="mixer-playhead"/g) || []).length, 1, 'one playhead element');
  const collapsed = css.split('\n').find((l) => l.startsWith('.mixer-lane-collapsed {'));
  assert.ok(collapsed, 'collapsed lane rule exists');
  assert.ok(!collapsed.includes('height:'), 'collapsed lane has no fixed height');
  assert.match(css, /\.mixer-lane-collapsed \{[^}]*border-style: dashed/);
  assert.ok(panel.includes('mixer-lane-collapsed'), 'collapsed class applied to SFX and MUSIC lanes');
});

test('"Mixer saved" is logged but not shown in the strip', () => {
  assert.ok(panel.includes("logEvent('Mixer saved')"), 'the log line stays');
  assert.equal(panel.includes("showStatus('Mixer saved'"), false, 'the in-panel success text is gone');
});

test('all three headers carry a mute button with aria-pressed and a title through MixerHead', () => {
  assert.ok(panel.includes('function MixerHead'), 'one header component owns the mute markup');
  assert.ok(panel.includes('aria-pressed={muted}'), 'MixerHead owns the aria-pressed state');
  assert.ok(panel.includes('aria-label={muted ? unmuteLabel : muteLabel}'), 'MixerHead owns the mute label');
  assert.ok(panel.includes('title={muted ? unmuteLabel : muteLabel}'), 'MixerHead owns the mute title');
  assert.ok(panel.includes('muted={params.voiceGain === 0}'), 'the Mixer passes the voice muted state');
  assert.ok(panel.includes('muted={track.mute}'), 'the Mixer passes the track muted state');
  assert.ok(panel.includes('muted={videoMuted}'), 'the Mixer passes the video muted state');
  assert.ok(panel.includes('muteLabel="Mute voice"'), 'expected the voice mute label');
  assert.ok(panel.includes('unmuteLabel="Unmute voice"'), 'expected the voice unmute label');
  assert.ok(panel.includes('muteLabel={\'Mute track \' + track.track}'), 'expected the per-track mute label');
  assert.ok(panel.includes('muteLabel="Mute video audio"'), 'expected the video mute label');
});

test('muted lane sliders retain the last gain and remain visible but disabled', () => {
  assert.ok(panel.includes('volume={params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain}'), 'voice slider value must survive mute');
  assert.ok(panel.includes('volumeDisabled={params.voiceGain === 0}'), 'voice slider must be disabled while muted');
  assert.ok(panel.includes('volume={track.mute ? track.volume : track.volume || 1}'), 'track slider value must survive mute');
  assert.ok(panel.includes('volumeDisabled={track.mute}'), 'track slider must be disabled while muted');
  assert.ok(panel.includes('volume={videoVolume}'), 'video slider value');
  assert.ok(panel.includes('volumeDisabled={videoMuted}'), 'video slider must be disabled while muted');
  assert.ok(css.includes('.mixer-volume-muted { opacity: 0.5; }'), 'muted slider must look grayed out');
});

test('the Duck/Loop tools still exist in the track header', () => {
  assert.ok(panel.includes('className="mixer-mix-row"'), 'expected the mix row');
  assert.equal(panel.includes('>Duck<'), false, 'the Duck text label is gone (icon button)');
  assert.equal(panel.includes('>Loop<'), false, 'the Loop text label is gone (icon button)');
  assert.ok(panel.includes('aria-label={"Duck track " + track.track}'), 'expected the track Duck button');
  assert.ok(panel.includes('aria-label={"Loop track " + track.track}'), 'expected the track Loop button');
});