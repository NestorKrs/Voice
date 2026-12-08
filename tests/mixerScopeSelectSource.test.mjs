import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const selectLine = panel.split('\n').find((l) => l.includes('aria-label="Voice source"'));

test('the scope select is found', () => {
  assert.ok(selectLine, 'expected the Voice source select');
});

test('the select value is bound to the scope state', () => {
  assert.match(selectLine, /value=\{scope\}/);
  assert.match(selectLine, /onChange=\{\(e\) => onScopeChange\(e\.target\.value\)\}/);
});

test('a request counter ref exists and is compared before applying a response', () => {
  assert.match(panel, /const voiceRequestRef = useRef\(0\)/);
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const onScopeChange'));
  assert.match(load, /\+\+voiceRequestRef\.current/);
  assert.equal((load.match(/request !== voiceRequestRef\.current/g) || []).length, 6, 'the success, the failure, the music re-decode, the decode-failure and the two effects re-decode paths must drop a stale response');
});

test('the failure path restores the previous scope id', () => {
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const onScopeChange'));
  const catchBlock = load.slice(load.indexOf('catch (e)'));
  assert.match(catchBlock, /setScope\(lastGoodScopeRef\.current\)/);
  assert.match(catchBlock, /showStatus\(e\.message, true\)/);
});

test('the one-option title is exact and the select has no busy guard', () => {
  assert.ok(panel.includes('Only one voice source is available.'), 'expected the exact title');
  assert.match(selectLine, /disabled=\{scopeOptions\.length <= 1\}/);
  assert.equal(/disabled=\{busy \|\| reading\}/.test(selectLine), false, 'the busy/reading guard must be gone');
});

test('the loading voice line is shown while a load runs', () => {
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const onScopeChange'));
  assert.match(load, /setVoiceText\('Loading voice\.\.\.'\)/);
});