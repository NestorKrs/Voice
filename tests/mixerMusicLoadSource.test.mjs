import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const applyStart = panel.indexOf('const applyMusicFile = async (file) => {');
const applyEnd = panel.indexOf('const removeMusic = () => {');
const apply = panel.slice(applyStart, applyEnd);
const remove = panel.slice(applyEnd, panel.indexOf('const onMusicChosen = (file) => {'));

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

test('the Remove disabled and title expressions read no ref', () => {
  const line = panel.split('\n').find((l) => l.includes('aria-label="Remove music"'));
  assert.ok(line, 'expected the Remove control');
  assert.equal(/Ref\.current/.test(line), false, 'the Remove control must not read a ref');
  assert.match(line, /disabled=\{!musicInfo\}/);
  assert.match(line, /title=\{musicInfo \? 'Remove the music' : 'No music loaded\.'\}/);
});

test('the Choose disabled and title expressions read no ref', () => {
  const line = panel.split('\n').find((l) => l.includes('>Choose File Only</button>'));
  assert.ok(line, 'expected the Choose button');
  const attrs = line.slice(0, line.indexOf('onClick'));
  assert.equal(/Ref\.current/.test(attrs), false, 'the disabled and title expressions must not read a ref');
  assert.match(attrs, /disabled=\{!voiceInfo\}/);
});

test('the three exact titles exist', () => {
  for (const text of ['Load a voice first.', 'Loading voice...', 'No music loaded.']) {
    assert.ok(panel.includes(text), 'missing title: ' + text);
  }
});

test('Remove logs the exact line and clears the music state', () => {
  assert.ok(remove.includes("logEvent('Mixer music removed')"), 'expected the removed log');
  assert.match(remove, /setMusicInfo\(null\)/);
  assert.match(remove, /musicRef\.current = null/);
});

test('a stale music response is dropped', () => {
  assert.match(apply, /\+\+musicRequestRef\.current/);
  assert.equal((apply.match(/request !== musicRequestRef\.current/g) || []).length, 2, 'both paths must drop a stale response');
});