import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the lanes come first and the audio library dock follows in mixer-body', () => {
  const bodyAt = panel.indexOf('className="mixer-body"');
  assert.ok(bodyAt >= 0, 'the mixer-body exists');
  assert.equal(panel.includes('className="mixer-folder-rail"'), false, 'the old rail is gone');
  const stageRowAt = panel.indexOf('className="mixer-stage-row"', bodyAt);
  assert.ok(stageRowAt > bodyAt, 'the stage row follows the body start');
  const libAt = panel.indexOf('<AudioLibrary', stageRowAt);
  assert.ok(libAt > -1, 'the library is mounted');
  assert.ok(libAt > stageRowAt, 'the library is under the lanes, after the stage row');
  assert.ok(!panel.includes('browserOpen'), 'the stage row width no longer depends on popup state');
});

test('the timer chip is inside the lanes block, not a child of the stage row', () => {
  const lanesAt = panel.indexOf('className="mixer-lanes-block"');
  const chipAt = panel.indexOf('mixer-chip-row');
  assert.ok(lanesAt >= 0 && chipAt > lanesAt, 'the chip is rendered inside the lanes block');
});

test('the audio library dock is a bounded flex column and the toggle is in the mix row', () => {
  const libCssAt = css.indexOf('.audio-library {');
  assert.ok(libCssAt >= 0, 'the dock rule exists');
  const libRule = css.slice(libCssAt, css.indexOf('}', libCssAt));
  assert.ok(libRule.includes('flex: 0 0 auto'), 'the dock keeps its own height');
  assert.ok(libRule.includes('min-height: 0'), 'the dock can shrink');
  assert.ok(libRule.includes('border-top'), 'the dock is separated from the lanes');
  const toggleAt = panel.indexOf('aria-label="Audio library"');
  assert.ok(toggleAt > -1, 'the toggle exists');
  assert.ok(panel.slice(0, toggleAt).includes('aria-pressed'), 'the toggle reports pressed');
  assert.equal((panel.match(/className="mixer-folder-rail"/g) || []).length, 0, 'the old rail is gone');
});

test('the library is in flow and the old overlay and popup CSS are gone', () => {
  assert.ok(!css.includes('.mixer-folder-overlay'), 'old overlay CSS gone');
  assert.ok(!css.includes('.mixer-browser {'), 'old popup CSS gone');
  const dockAt = css.indexOf('.audio-library {');
  assert.ok(dockAt > -1, 'the dock rule exists');
  const dockRule = css.slice(dockAt, css.indexOf('}', dockAt));
  assert.ok(dockRule.includes('flex-direction: column'), 'the dock stacks its header and list');
  assert.ok(!dockRule.includes('position: fixed'), 'the dock is in flow');
});

test('lane redraw uses the live timeline width, with a ResizeObserver to re-run the draw', () => {
  assert.ok(panel.includes('new ResizeObserver'), 'the timeline has a ResizeObserver');
  assert.ok(panel.includes('setRedraw((n) => n + 1)'), 'the observer bumps the redraw tick');
  assert.ok(panel.includes('voiceCanvas.getBoundingClientRect()'), 'the voice draw reads the live canvas box');
  assert.ok(panel.includes('musicCanvas.getBoundingClientRect()'), 'the music draw reads the live canvas box');
  assert.ok(panel.includes('ruler.getBoundingClientRect()'), 'the ruler draw reads the live canvas box');
});