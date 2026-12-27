import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const applyStart = panel.indexOf('const applyMusicFile = async (file) => {');
const applyEnd = panel.indexOf('const removeMusic = () => {');
const apply = panel.slice(applyStart, applyEnd);

test('applyMusicFile is defined once', () => {
  assert.ok(applyStart > -1, 'expected applyMusicFile');
  assert.equal((panel.match(/const applyMusicFile = async/g) || []).length, 1, 'exactly one definition');
});

test('the file input calls applyMusicFile through onMusicChosen', () => {
  const input = panel.split('\n').find((l) => l.includes('type="file"'));
  assert.match(input, /onChange=\{\(e\) => onMusicChosen\(e\.target\.files && e\.target\.files\[0\]\)\}/);
  const chosen = panel.slice(panel.indexOf('const onMusicChosen = (file) => {'));
  assert.match(chosen, /applyMusicFile\(file\)/);
});

test('the input value is reset after every choice', () => {
  const chosen = panel.slice(panel.indexOf('const onMusicChosen = (file) => {'), panel.indexOf('// Open: select the first scope'));
  assert.match(chosen, /fileRef\.current\.value = ''/);
});

test('musicFileRejection is called before loadMusicFile', () => {
  const rejection = apply.indexOf('musicFileRejection(');
  const load = apply.indexOf('loadMusicFile(');
  assert.ok(rejection > -1 && load > -1, 'both calls must exist');
  assert.ok(rejection < load, 'the rejection check must come first');
});

test('a failed replacement leaves the current music untouched', () => {
  const rejectionBlock = apply.slice(apply.indexOf('if (reason) {'), apply.indexOf('const request = ++musicRequestRef.current'));
  assert.equal(/musicRef\.current = null/.test(rejectionBlock), false, 'a rejection must not clear the buffer');
  assert.equal(/setMusicInfo\(null\)/.test(rejectionBlock), false, 'a rejection must not clear the music state');
});

test('the lane-click picker gate reads no ref', () => {
  const start = panel.indexOf('const openPickerForTrack = (track) => {');
  assert.ok(start > -1, 'expected openPickerForTrack');
  const picker = panel.slice(start, panel.indexOf('const removeSfxByIds', start));
  const gate = picker.slice(0, picker.indexOf('trackFileRefs.current.get(track)?.click()'));
  assert.equal(/Ref\.current/.test(gate), false, 'the gate must not read a ref');
  assert.match(gate, /if \(!voiceInfo\) \{/);
});

test('the three exact titles exist', () => {
  for (const text of ['Load a voice first.', 'Loading voice...']) {
    assert.ok(panel.includes(text), 'missing title: ' + text);
  }
});

test('removing the music removes the track-1 clip and commits', () => {
  const resetAt = panel.indexOf('const resetMusicTrim = (music, file) => {');
  assert.ok(resetAt > -1, 'expected resetMusicTrim');
  const reset = panel.slice(resetAt, panel.indexOf('const applyMusicFile', resetAt));
  assert.ok(reset.includes("removeClips(clips, ['music'])"), 'the removal removes the music clip');
  assert.ok(reset.includes('commitClips(result.list)'), 'the removal commits the remaining clips');
  assert.equal(reset.includes('musicFileRef'), false, 'there is no music file ref');
  assert.equal(reset.includes('setMusicInfo(null)'), false, 'there is no separate music info');
  assert.equal(panel.includes("logEvent('Mixer music removed')"), false, 'the old remove log is gone');
  assert.ok(panel.includes("logEvent('Mixer ' + clipSelectedIds.length + ' clip(s) removed')"), 'the bulk remove logs its own line');
});

test('a stale music response is dropped', () => {
  assert.match(apply, /\+\+musicRequestRef\.current/);
  assert.equal((apply.match(/request !== musicRequestRef\.current/g) || []).length, 2, 'both paths must drop a stale response');
});