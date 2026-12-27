import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the lanes come first and the audio library drawer is outside the grid flow', () => {
  const bodyAt = panel.indexOf('className="mixer-body"');
  assert.ok(bodyAt >= 0, 'the mixer-body exists');
  assert.equal(panel.includes('className="mixer-folder-rail"'), false, 'the old rail is gone');
  const stageRowAt = panel.indexOf('className="mixer-stage-row"', bodyAt);
  assert.ok(stageRowAt > bodyAt, 'the stage row follows the body start');
  const libAt = panel.indexOf('<AudioLibrary', stageRowAt);
  assert.ok(libAt > -1, 'the library is mounted');
  assert.ok(libAt > stageRowAt, 'the library source exists in the panel');
  assert.ok(panel.includes("mixer-library' + (libraryOpen ? ' is-open' : '')"), 'the library is wrapped in the new bar');
  assert.ok(!panel.includes('browserOpen'), 'the stage row width no longer depends on popup state');
});

test('the timer chip is inside the lanes block, not a child of the stage row', () => {
  const lanesAt = panel.indexOf('className="mixer-lanes-block"');
  const chipAt = panel.indexOf('mixer-chip-row');
  assert.ok(lanesAt >= 0 && chipAt > lanesAt, 'the chip is rendered inside the lanes block');
});

test('the audio library wrapper is fixed at the bottom and the toggle is in the bar', () => {
  const at = css.indexOf('.mixer-library {');
  assert.ok(at > -1, 'the wrapper rule exists');
  const wrapper = css.slice(at, css.indexOf('}', at));
  assert.ok(wrapper.includes('position: absolute'), 'the wrapper is fixed');
  assert.ok(wrapper.includes('left: 0'), 'the wrapper spans the left edge');
  assert.ok(wrapper.includes('right: 0'), 'the wrapper spans the right edge');
  assert.ok(wrapper.includes('bottom: 0'), 'the wrapper sits above the statusbar');
  assert.ok(!wrapper.includes('flex: 0 0 auto'), 'the wrapper does not claim a grid track');
  assert.ok(lib.includes('aria-label="Audio library"'), 'the bar keeps the label');
  assert.equal((panel.match(/className="mixer-folder-rail"/g) || []).length, 0, 'the old rail is gone');
  assert.equal((panel.match(/<button[^>]*aria-label="Audio library"/g) || []).length, 0, 'no library button in the panel rows');
});

test('the library is outside flow and the old overlay and popup CSS are gone', () => {
  assert.ok(!css.includes('.mixer-folder-overlay'), 'old overlay CSS gone');
  assert.ok(!css.includes('.mixer-browser {'), 'old popup CSS gone');
  assert.ok(!css.includes('.audio-library {'), 'the old drawer class has no CSS');
  const wrapperAt = css.indexOf('.mixer-library {');
  assert.ok(wrapperAt > -1, 'the wrapper rule exists');
  const wrapper = css.slice(wrapperAt, css.indexOf('}', wrapperAt));
  assert.ok(wrapper.includes('position: absolute'), 'the wrapper is out of flow');
  assert.ok(wrapper.includes('flex-direction: column'), 'the wrapper stacks the panel and the bar');
  assert.ok(!wrapper.includes('flex: 0 0 auto'), 'the wrapper does not claim a flex/grid track');
});

test('lane redraw uses the live timeline width, with a ResizeObserver to re-run the draw', () => {
  assert.ok(panel.includes('new ResizeObserver'), 'the timeline has a ResizeObserver');
  assert.ok(panel.includes('setRedraw((n) => n + 1)'), 'the observer bumps the redraw tick');
  assert.ok(panel.includes('voiceCanvas.getBoundingClientRect()'), 'the voice draw reads the live canvas box');
  assert.ok(panel.includes('ruler.getBoundingClientRect()'), 'the ruler draw reads the live canvas box');
  assert.equal(panel.includes('musicCanvas.getBoundingClientRect()'), false, 'the music canvas is shared, not a separate lane');
});