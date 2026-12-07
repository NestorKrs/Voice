import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const mixerPanel = readFileSync(resolve('src/MixerPanel.jsx'), 'utf8');

test('MixerPanel imports nudgeTarget from seekNudge.js', () => {
  assert.ok(mixerPanel.includes("import { nudgeTarget } from './seekNudge.js';"), 'must import nudgeTarget from seekNudge.js');
});

test('MixerPanel has a keydown effect that adds and removes the listener', () => {
  // Check for the effect that adds keydown listener
  assert.ok(mixerPanel.includes("window.addEventListener('keydown', onKey);"), 'must add keydown listener');
  assert.ok(mixerPanel.includes("window.removeEventListener('keydown', onKey);"), 'must remove keydown listener in cleanup');
  // Check they're in the same effect (between useEffect and return)
  const effectStart = mixerPanel.indexOf("useEffect(() => {");
  const addListener = mixerPanel.indexOf("window.addEventListener('keydown', onKey);");
  const removeListener = mixerPanel.indexOf("window.removeEventListener('keydown', onKey);");
  const effectEnd = mixerPanel.indexOf("}, [voiceInfo, position, playing]);");
  assert.ok(effectStart < addListener && addListener < removeListener && removeListener < effectEnd, 'add and remove must be in the same effect');
});

test('MixerPanel has the typing guard isTyping', () => {
  assert.ok(mixerPanel.includes("const isTyping = (target) => target && ("), 'must have isTyping function');
  assert.ok(mixerPanel.includes("target.tagName === 'INPUT'"), 'isTyping must check INPUT');
  assert.ok(mixerPanel.includes("target.tagName === 'SELECT'"), 'isTyping must check SELECT');
  assert.ok(mixerPanel.includes("target.tagName === 'TEXTAREA'"), 'isTyping must check TEXTAREA');
  assert.ok(mixerPanel.includes("target.isContentEditable"), 'isTyping must check isContentEditable');
});

test('MixerPanel handles Space for play/pause', () => {
  assert.ok(mixerPanel.includes("if (event.code === 'Space') {"), 'must handle Space');
  assert.ok(mixerPanel.includes("event.preventDefault();"), 'must preventDefault on Space');
  assert.ok(mixerPanel.includes("onPlayPause();"), 'must call onPlayPause on Space');
});

test('MixerPanel handles Home to seek to 0', () => {
  assert.ok(mixerPanel.includes("if (event.code === 'Home') {"), 'must handle Home');
  assert.ok(mixerPanel.includes("engine.seek(0);"), 'must seek to 0 on Home');
  assert.ok(mixerPanel.includes("setPosition(0);"), 'must set position to 0 on Home');
  assert.ok(mixerPanel.includes("setPlaying(false);"), 'must set playing false on Home');
});

test('MixerPanel handles ArrowLeft and ArrowRight with Shift for 10s', () => {
  assert.ok(mixerPanel.includes("if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {"), 'must handle ArrowLeft and ArrowRight');
  assert.ok(mixerPanel.includes("const step = event.shiftKey ? 10 : 5;"), 'must use 10s with Shift, 5s without');
  assert.ok(mixerPanel.includes("nudgeTarget(position, voiceInfo.total / voiceInfo.rate, delta);"), 'must use nudgeTarget with voice duration');
  assert.ok(mixerPanel.includes("engine.seek(next);"), 'must seek engine on arrow keys');
});

test('MixerPanel guards against ctrl/alt/meta and repeat', () => {
  assert.ok(mixerPanel.includes("if (event.ctrlKey || event.metaKey || event.altKey) return;"), 'must guard against modifier keys');
  assert.ok(mixerPanel.includes("if (isTyping(event.target) || event.repeat) return;"), 'must guard against typing and repeat');
});