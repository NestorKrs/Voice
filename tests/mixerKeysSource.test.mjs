import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('MixerPanel adds only its own Delete/Backspace removal listener', () => {
  assert.ok(mixerPanel.includes("window.addEventListener('keydown', onMixerKeyDown)"), 'the sfx removal listener must exist');
  const start = mixerPanel.indexOf('const onMixerKeyDown =');
  const handler = mixerPanel.slice(start, mixerPanel.indexOf("window.addEventListener('keydown', onMixerKeyDown)", start));
  assert.ok(handler.includes("event.key !== 'Delete' && event.key !== 'Backspace'"), 'only the removal keys are handled');
  assert.ok(handler.includes("tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'"), 'the typing guard must apply');
});

test('App.jsx Space handler routes to the Mixer handle', () => {
  const start = app.indexOf('spaceRef.current = (event, type) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes('mixerCtlRef.current?.toggle();'), 'Space must call the Mixer toggle');
});

test('App.jsx Home key seeks the Mixer to 0', () => {
  const start = app.indexOf('seekNudgeRef.current = (event) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes("if (event.code === 'Home') {"), 'must handle Home');
  assert.ok(body.includes('mixerCtlRef.current?.home()'), 'Home must call the Mixer home');
});

test('App.jsx arrows nudge the Mixer with Shift for 10s', () => {
  const start = app.indexOf('seekNudgeRef.current = (event) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes('const step = event.shiftKey ? 10 : 5;'), 'must use 10s with Shift, 5s without');
  assert.ok(body.includes('nudgeTarget(mixerTransport.position, mixerTransport.total, delta)'), 'must nudge the Mixer position');
  assert.ok(body.includes('mixerCtlRef.current?.seekTo(next)'), 'must seek the Mixer');
});

test('App.jsx Mixer key branch keeps the typing guard', () => {
  const start = app.indexOf('seekNudgeRef.current = (event) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes("if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target.isContentEditable) return;"), 'must skip typing targets');
  assert.ok(body.includes("if (event.target.closest('.slash-menu')) return;"), 'must skip the slash menu');
  assert.ok(body.includes('if (event.repeat || event.isComposing) return;'), 'must skip repeat and composition');
  assert.ok(body.includes('if (event.ctrlKey || event.metaKey || event.altKey) return;'), 'must skip modifier keys');
});