import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const laneHeader = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const voiceHeaderColumn = panel.indexOf('label="VOICE"') > -1 ? panel.slice(panel.indexOf('label="VOICE"')) : '';

test('both tracks render a mute button with aria-pressed', () => {
  assert.ok(laneHeader.includes('aria-pressed={muted}'), 'LaneHeader owns the voice mute aria-pressed');
  assert.ok(panel.includes('muted={params.voiceGain === 0}'), 'the Mixer passes the voice muted state');
  assert.ok(panel.includes('muted={track.mute}'), 'each track header passes its muted state');
  assert.equal((panel.match(/aria-pressed=\{params\.voiceGain === 0\}/g) || []).length, 0, 'the voice aria-pressed lives in LaneHeader');
});

test('the exact title strings exist', () => {
  assert.ok(panel.includes('muteLabel="Mute voice"'), 'the voice mute label is passed');
  assert.ok(panel.includes('unmuteLabel="Unmute voice"'), 'the voice unmute label is passed');
  assert.ok(panel.includes("muteLabel={'Mute track ' + track.track}"), 'the per-track mute label is passed');
  assert.ok(panel.includes("unmuteLabel={'Unmute track ' + track.track}"), 'the per-track unmute label is passed');
});

test('the Settings switch markup is gone from the track headers', () => {
  assert.equal(voiceHeaderColumn.includes('className="switch"'), false, 'no switch in the header column');
  assert.equal(panel.includes('className="switch"'), false, 'no switch anywhere in the panel');
});

test('the muted class sets an opacity in the CSS', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-track-row.mixer-track-muted .mixer-lane {'));
  assert.ok(rule, 'expected the .mixer-track-muted rule');
  assert.match(rule, /opacity:\s*0\.45/);
});