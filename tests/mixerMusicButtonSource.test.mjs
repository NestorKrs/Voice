import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const pickerStart = panel.indexOf('const openPickerForTrack = (track) => {');
const picker = panel.slice(pickerStart, panel.indexOf('const removeSfxByIds', pickerStart));

test('there is no Choose File button anywhere in the Mixer panel', () => {
  assert.ok(pickerStart > -1, 'expected openPickerForTrack');
  assert.equal(panel.includes('>Choose File</button>'), false, 'the button must be gone');
  assert.equal(panel.includes('Choose File'), false, 'no Choose File text may remain');
});

test('clicking the empty music lane opens the OS picker through the hidden input', () => {
  assert.ok(panel.includes('onClick={laneClips.length === 0 ? () => openPickerForTrack(track.track) : undefined}'), 'lane click handler');
  assert.ok(picker.includes('trackFileRefs.current.get(track)?.click()'), 'the picker opens the track hidden input');
});

test('without a voice the lane click shows the exact reason and never opens the picker', () => {
  const gate = picker.slice(0, picker.indexOf('trackFileRefs.current.get(track)?.click()'));
  assert.match(gate, /if \(!voiceInfo\) \{/, 'the gate reads the voiceInfo state');
  assert.equal(gate.includes('Ref.current'), false, 'the gate must not read a ref');
  assert.ok(gate.includes("busy ? 'Loading voice...' : 'Load a voice first.'"), 'exact reasons');
  assert.equal(gate.includes('setMusicWarning(wait)'), false, 'no lane warning element');
  assert.ok(gate.includes('showStatus(wait, true)'), 'reason in the status line');
  assert.equal(gate.includes("logEvent('Mixer music rejected: ' + wait)"), false, 'the lane picker does not log');
});

test('clicking the empty lane does not seek: the music pan seek is gone', () => {
  const down = panel.indexOf('const onPanUp = (event) => {');
  assert.ok(down > -1, 'expected onPanUp');
  const up = panel.slice(down, panel.indexOf('const onPanCancel = (event) => {', down));
  assert.equal(up.includes('pan.fromMusic'), false, 'the old music pan seek is gone');
  assert.equal(up.includes('onMusicSeek'), false, 'the old music seek helper is gone');
  assert.ok(up.includes('if (pan.moved)'), 'a moved pan is still handled');
});

test('the empty lane shows the drop hint and the empty-state class', () => {
  assert.ok(panel.includes('mixer-track-empty'), 'the empty lane uses the empty-state class');
  const rule = css.split('\n').find((l) => l.includes('.mixer-track-empty {'));
  assert.ok(rule, 'empty-state CSS rule');
  assert.ok(panel.includes('Drop audio on any track'), 'the hint wording');
  assert.equal(panel.includes('mixer-lane-choose'), false, 'the old choose class is gone');
  assert.equal(panel.includes("'Click or drop a music file ('"), false, 'the old hint is gone');
});
