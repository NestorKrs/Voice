import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock reports errors through its one-line message and
// logEvent, never an error banner on the panel. The Mixer status still clears
// itself within 6 seconds. The old popup banner, fixed 280px overlay and
// icon-squeeze rules are popup-only and are retired.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('library errors go to the one-line message and the log, never a banner', () => {
  assert.ok(!lib.includes('mixer-browser-error'), 'no error banner class');
  assert.ok(!lib.includes('setError'), 'no panel error state');
  assert.ok(!lib.includes('{error ?'), 'no error div rendered');
  assert.ok(lib.includes('setMessage('), 'message set');
  assert.ok(lib.includes('logEvent('), 'logged');
  assert.ok(css.includes('.lib-msg'), 'one-line message style');
});

test('Mixer status errors disappear within 6 seconds', () => {
  const at = panel.indexOf('const showStatus');
  const body = panel.slice(at, panel.indexOf('// The music clip', at));
  assert.ok(body.includes('setTimeout'), 'a timer is set');
  assert.ok(body.includes('6000'), 'timer is 6000 ms');
  assert.ok(body.includes("setStatus('')"), 'timer clears the status text');
  assert.ok(body.includes('clearTimeout'), 'a new message resets the timer');
});