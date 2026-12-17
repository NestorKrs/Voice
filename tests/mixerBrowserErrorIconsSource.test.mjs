import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: if the error banner returned to the panel, the
// mixer-browser-error / setError assertions fail. If icons could shrink
// again, the flex:none assertions fail. If status errors stopped
// auto-clearing within 6 seconds, the 6000 assertion fails.

const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('browser errors go to the status bar, never onto the panel', () => {
  assert.ok(!browser.includes('mixer-browser-error'), 'no error banner class');
  assert.ok(!browser.includes('setError'), 'no panel error state');
  assert.ok(!browser.includes('{error ?'), 'no error div rendered');
  const failAt = browser.indexOf('const fail =');
  const failBody = browser.slice(failAt, browser.indexOf('};', failAt));
  assert.ok(failBody.includes('logEvent(message)'), 'fail logs to the bottom status bar');
  assert.ok(failBody.includes('onError(message)'), 'fail also raises the Mixer status line');
});

test('icons cannot squeeze when the window is resized', () => {
  assert.ok(css.includes('.mixer-browser-row svg, .mixer-browser-head svg { flex: none; }'), 'row and header svgs never shrink');
  assert.ok(css.includes('.mixer-browser-action { flex: none; }'), 'action buttons never shrink');
  // Browser is now an overlay panel, not a flex column
  assert.ok(css.includes('.mixer-browser { position: fixed;'), 'browser is fixed overlay');
  assert.ok(css.includes('width: 280px'), 'browser keeps 280px width');
});

test('Mixer status errors disappear within 6 seconds', () => {
  const at = panel.indexOf('const showStatus');
  const body = panel.slice(at, panel.indexOf('// The music clip', at));
  assert.ok(body.includes('setTimeout'), 'a timer is set');
  assert.ok(body.includes('6000'), 'timer is 6000 ms');
  assert.ok(body.includes("setStatus('')"), 'timer clears the status text');
  assert.ok(body.includes('clearTimeout'), 'a new message resets the timer');
});
