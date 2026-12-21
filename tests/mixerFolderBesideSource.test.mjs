import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
  assert.ok(panel.indexOf('mixer-library-layer') > -1, 'the library is wrapped in a layer div');
  assert.ok(!panel.includes('browserOpen'), 'the stage row width no longer depends on popup state');
});

test('the timer chip is inside the lanes block, not a child of the stage row', () => {
  const lanesAt = panel.indexOf('className="mixer-lanes-block"');
  const chipAt = panel.indexOf('mixer-chip-row');
  assert.ok(lanesAt >= 0 && chipAt > lanesAt, 'the chip is rendered inside the lanes block');
});

test('the audio library drawer is absolutely positioned and the toggle is in the mix row', () => {
  const libCssAt = css.indexOf('.audio-library {');
  assert.ok(libCssAt >= 0, 'the drawer rule exists');
  const libRule = css.slice(libCssAt, css.indexOf('}', libCssAt));
  assert.ok(libRule.includes('position: absolute'), 'the drawer is absolutely positioned');
  assert.ok(libRule.includes('left: 50%'), 'the drawer is centered');
  assert.ok(libRule.includes('bottom: 0'), 'the drawer is bottom-aligned');
  assert.ok(libRule.includes('translate(-50%, 100%)'), 'the drawer starts hidden below');
  assert.ok(!libRule.includes('flex: 0 0 auto'), 'the drawer does not take a grid column');
  const toggleAt = panel.indexOf('aria-label="Audio library"');
  assert.ok(toggleAt > -1, 'the toggle exists');
  assert.ok(panel.slice(0, toggleAt).includes('aria-pressed'), 'the toggle reports pressed');
  assert.equal((panel.match(/className="mixer-folder-rail"/g) || []).length, 0, 'the old rail is gone');
});

test('the drawer is outside flow and the old overlay and popup CSS are gone', () => {
  assert.ok(!css.includes('.mixer-folder-overlay'), 'old overlay CSS gone');
  assert.ok(!css.includes('.mixer-browser {'), 'old popup CSS gone');
  const dockAt = css.indexOf('.audio-library {');
  assert.ok(dockAt > -1, 'the drawer rule exists');
  const dockRule = css.slice(dockAt, css.indexOf('}', dockAt));
  assert.ok(dockRule.includes('flex-direction: column'), 'the drawer stacks its header and list');
  assert.ok(dockRule.includes('position: absolute'), 'the drawer is out of flow');
  assert.ok(!dockRule.includes('flex: 0 0 auto'), 'the drawer does not claim a flex/grid track');
});

test('lane redraw uses the live timeline width, with a ResizeObserver to re-run the draw', () => {
  assert.ok(panel.includes('new ResizeObserver'), 'the timeline has a ResizeObserver');
  assert.ok(panel.includes('setRedraw((n) => n + 1)'), 'the observer bumps the redraw tick');
  assert.ok(panel.includes('voiceCanvas.getBoundingClientRect()'), 'the voice draw reads the live canvas box');
  assert.ok(panel.includes('musicCanvas.getBoundingClientRect()'), 'the music draw reads the live canvas box');
  assert.ok(panel.includes('ruler.getBoundingClientRect()'), 'the ruler draw reads the live canvas box');
});