import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const laneHeader = readFileSync(join(root, 'src/LaneHeader.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

test('each track header holds its controls and the old controls row is gone', () => {
  assert.equal((panel.match(/className="mixer-track-controls"/g) || []).length, 0, 'the under-lane controls row must be gone');
  assert.ok(panel.indexOf("className={'mixer-track-row' + (params.voiceGain") > -1, 'expected the VOICE track row');
  assert.equal(panel.includes('className="mixer-track-heads"'), false, 'the old header column is gone');
  assert.ok(panel.includes('mixer-track-head edit-lane-head'), 'expected a track header');
  assert.ok(panel.includes('<LaneHeader'), 'VOICE uses the shared lane header');
  assert.ok(panel.includes('label="VOICE"'), 'the voice label is passed to the lane header');
  assert.ok(panel.includes('mixer-track-head-name">SFX</span>'), 'SFX header name');
  assert.ok(panel.includes('mixer-track-head-name">MUSIC</span>'), 'MUSIC header name');
  assert.ok(panel.includes('volumeAriaLabel="Voice volume"'), 'voice volume in the header');
  assert.ok(panel.includes('aria-label="Music volume"'), 'music volume in the header');
  assert.ok(panel.includes('aria-label="SFX volume"'), 'SFX volume in the header');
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

test('all three mute buttons carry an aria-pressed state and a title', () => {
  const muteMusic = panel.indexOf('aria-label={params.musicGain === 0 ?');
  const muteSfx = panel.indexOf('aria-label={sfxMasterGain === 0 ?');
  assert.ok(muteMusic > -1, 'expected the music mute aria-label');
  assert.ok(muteSfx > -1, 'expected the SFX mute aria-label');
  assert.ok(laneHeader.includes('aria-label={muted ? unmuteLabel : muteLabel}'), 'LaneHeader owns the voice mute label');
  assert.ok(panel.includes('muteLabel="Mute voice"'), 'the Mixer passes the voice mute label');
  assert.ok(panel.includes('aria-pressed={params.musicGain === 0}'), 'expected the music aria-pressed');
  assert.ok(panel.includes('aria-pressed={sfxMasterGain === 0}'), 'expected the SFX aria-pressed');
  assert.ok(laneHeader.includes('aria-pressed={muted}'), 'LaneHeader owns the voice aria-pressed');
  assert.ok(panel.includes('muted={params.voiceGain === 0}'), 'the Mixer passes the voice muted state');
  assert.ok(panel.includes("title={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}"), 'expected the music title');
  assert.ok(panel.includes("title={sfxMasterGain === 0 ? 'Unmute SFX' : 'Mute SFX'}"), 'expected the SFX title');
  assert.ok(panel.includes('muteLabel="Mute voice"'), 'expected the voice mute label');
  assert.ok(panel.includes('unmuteLabel="Unmute voice"'), 'expected the voice unmute label');
});

test('muted lane sliders retain the last gain and remain visible but disabled', () => {
  assert.ok(panel.includes('volume={params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain}'), 'voice slider value must survive mute');
  assert.ok(panel.includes('volumeDisabled={params.voiceGain === 0}'), 'voice slider must be disabled while muted');
  for (const [lane, state, ref] of [['music', 'params.musicGain', 'musicLastGainRef'], ['SFX', 'sfxMasterGain', 'sfxLastGainRef']]) {
    assert.ok(panel.includes(`value={${state} === 0 ? ${ref}.current : ${state}}`), `${lane} slider value must survive mute`);
    assert.ok(panel.includes(`disabled={${state} === 0}`), `${lane} slider must be disabled while muted`);
  }
  assert.ok(css.includes('.mixer-volume-muted { opacity: 0.5; }'), 'muted slider must look grayed out');
});

test('the Duck/Loop row still exists', () => {
  assert.ok(panel.includes('className="mixer-mix-row"'), 'expected the mix row');
  assert.equal(panel.includes('>Duck<'), false, 'the Duck text label is gone (icon button)');
  assert.equal(panel.includes('>Loop<'), false, 'the Loop text label is gone (icon button)');
  assert.ok(panel.includes('aria-label="Duck the music under the voice"'), 'expected the Duck button');
  assert.ok(panel.includes('aria-label="Loop the music until the end of the voice"'), 'expected the Loop button');
});