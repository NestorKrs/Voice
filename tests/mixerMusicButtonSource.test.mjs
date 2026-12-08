import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const pickerStart = panel.indexOf('const openMusicPicker = () => {');
const picker = panel.slice(pickerStart, panel.indexOf('const isFileDrag = (event)', pickerStart));

test('there is no Choose File button anywhere in the Mixer panel', () => {
  assert.ok(pickerStart > -1, 'expected openMusicPicker');
  assert.equal(panel.includes('>Choose File</button>'), false, 'the button must be gone');
  assert.equal(panel.includes('Choose File'), false, 'no Choose File text may remain');
});

test('clicking the empty music lane opens the OS picker through the hidden input', () => {
  assert.ok(panel.includes('onClick={musicInfo ? undefined : openMusicPicker}'), 'lane click handler');
  assert.ok(picker.includes('fileRef.current?.click()'), 'the picker opens the hidden file input');
});

test('without a voice the lane click shows the exact reason and never opens the picker', () => {
  const gate = picker.slice(0, picker.indexOf('fileRef.current?.click()'));
  assert.match(gate, /if \(!voiceInfo\) \{/, 'the gate reads the voiceInfo state');
  assert.equal(gate.includes('Ref.current'), false, 'the gate must not read a ref');
  assert.ok(gate.includes("busy ? 'Loading voice...' : 'Load a voice first.'"), 'exact reasons');
  assert.ok(gate.includes('setMusicWarning(wait)'), 'reason in the warning element');
  assert.ok(gate.includes('showStatus(wait, true)'), 'reason in the status line');
  assert.ok(gate.includes("logEvent('Mixer music rejected: ' + wait)"), 'reason in the event log');
});

test('the empty lane shows a pointer cursor and the hint says click or drop', () => {
  assert.ok(panel.includes("' mixer-lane-choose'"), 'empty lane gets the choose class');
  const rule = css.split('\n').find((l) => l.includes('.mixer-lane-choose {'));
  assert.ok(rule && rule.includes('cursor: pointer'), 'pointer cursor rule');
  assert.ok(panel.includes("'Click or drop a music file ('"), 'hint wording');
});
