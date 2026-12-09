import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: if the preview URL were never revoked, releasePreviewUrl
// would not exist at the ended/error/stop/catch/cleanup sites and these
// assertions fail. If preview touched the engine, the forbidden-import
// checks fail. On the task-3 panel there is no preview button at all.

const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const count = (s, n) => s.split(n).length - 1;
const body = (src, from, to) => { const at = src.indexOf(from); assert.ok(at > -1, 'missing ' + from); return src.slice(at, src.indexOf(to, at)); };

test('preview titles exist and toggle icon by playing state', () => {
  assert.ok(browser.includes("'Play preview'"), 'Play preview title');
  assert.ok(browser.includes("'Stop preview'"), 'Stop preview title');
  assert.ok(browser.includes('togglePreview(row)'), 'preview button wired');
});

test('one object URL created; revocation at every exit site', () => {
  assert.equal(count(browser, 'URL.createObjectURL('), 1, 'createObjectURL once');
  assert.ok(count(browser, 'URL.revokeObjectURL(') >= 1, 'revoke inside releasePreviewUrl');
  const ended = body(browser, 'audio.onended', 'audio.onerror');
  assert.ok(ended.includes('releasePreviewUrl()'), 'ended revokes');
  const errored = body(browser, 'audio.onerror', 'audioRef.current = audio');
  assert.ok(errored.includes('releasePreviewUrl()'), 'error revokes');
  const stop = body(browser, 'const stopPreview', 'const getPreviewAudio');
  assert.ok(stop.includes('releasePreviewUrl()'), 'stop revokes');
  const toggle = body(browser, 'const runPreviewToggle', 'const togglePreview');
  assert.ok(toggle.includes('releasePreviewUrl()'), 'failed play revokes in catch');
  const cleanup = body(browser, 'useEffect(() => () =>', 'const focusRow');
  assert.ok(cleanup.includes('releasePreviewUrl()'), 'unmount cleanup revokes');
  assert.ok(cleanup.includes('pause()'), 'unmount cleanup pauses');
});

test('preview is independent of the mixer engine', () => {
  assert.ok(!browser.includes('controlRef'), 'no controlRef');
  assert.ok(!browser.includes('setPlan'), 'no setPlan');
  assert.ok(!/from '\.\/mixEngine/.test(browser), 'no engine import');
  assert.ok(!browser.includes('fetch('), 'no fetch');
  assert.ok(!browser.includes('createWritable'), 'no createWritable');
  assert.ok(!browser.includes('requestSpeech'), 'no requestSpeech');
  assert.ok(!browser.includes('speak('), 'no speak');
  assert.ok(!browser.includes('counter'), 'no counter');
});

test('playing class exists in CSS with no colour literal in browser block', () => {
  assert.ok(browser.includes('mixer-browser-playing'), 'playing class used');
  assert.ok(css.includes('.mixer-browser-playing'), 'playing class defined');
  const at = css.indexOf('.mixer-browser {');
  const block = css.slice(at, css.indexOf('.mixer-lanes-wrap', at));
  assert.ok(!block.includes('#'), 'no # in browser CSS block');
});
