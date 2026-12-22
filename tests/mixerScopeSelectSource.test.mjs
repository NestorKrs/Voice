import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const buttonsLine = panel.split('\n').find((l) => l.includes('<ChunkStrip options={scopeOptions}'));

test('the part buttons are found', () => {
  assert.ok(buttonsLine, 'expected the Voice parts button row');
});

test('the buttons are bound to the scope state', () => {
  assert.match(buttonsLine, /value=\{scope\}/);
  assert.match(buttonsLine, /onSelect=\{handleScopeChange\}/);
});

test('a request counter ref exists and is compared before applying a response', () => {
  assert.match(panel, /const voiceRequestRef = useRef\(0\)/);
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const handleScopeChange'));
  assert.match(load, /\+\+voiceRequestRef\.current/);
  assert.equal((load.match(/request !== voiceRequestRef\.current/g) || []).length, 6, 'the success, the failure, the music re-decode, the decode-failure and the two effects re-decode paths must drop a stale response');
});

test('the failure path restores the previous scope id', () => {
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const handleScopeChange'));
  const catchBlock = load.slice(load.indexOf('catch (e)'));
  assert.match(catchBlock, /applyScope\(lastGoodScopeRef\.current\)/);
  assert.match(catchBlock, /showStatus\(e\.message, true\)/);
});

test('the dropdown is gone and the buttons have no busy guard', () => {
  assert.ok(!panel.includes('aria-label="Voice source"'), 'the old select is gone');
  assert.ok(!panel.includes('Only one voice source is available.'), 'the old one-option title is gone');
  assert.equal(/disabled=\{[^}]*busy[^}]*\}/.test(buttonsLine), false, 'the buttons have no busy guard');
});

test('the loading voice line is shown while a load runs', () => {
  const load = panel.slice(panel.indexOf('const loadVoiceInto = async'), panel.indexOf('const handleScopeChange'));
  assert.match(load, /setVoiceText\('Loading voice\.\.\.'\)/);
});