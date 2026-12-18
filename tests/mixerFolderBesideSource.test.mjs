import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the folder rail and the stage row are siblings in mixer-body, rail first', () => {
  const bodyAt = panel.indexOf('className="mixer-body"');
  assert.ok(bodyAt >= 0, 'the mixer-body exists');
  const railAt = panel.indexOf('className="mixer-folder-rail"', bodyAt);
  const stageRowAt = panel.indexOf('className="mixer-stage-row"', bodyAt);
  assert.ok(railAt > bodyAt, 'the rail is rendered');
  assert.ok(stageRowAt > railAt, 'the stage row follows the rail in mixer-body');
  // Stage row no longer carries --mixer-video-w from browserOpen
  const stageRowSnippet = panel.slice(stageRowAt, stageRowAt + 300);
  assert.ok(stageRowSnippet.includes('--mixer-video-w'), 'the stage row carries the video width variable');
  assert.ok(!stageRowSnippet.includes('browserOpen'), 'stage row width no longer depends on browserOpen');
  const rowCssAt = css.indexOf('.mixer-stage-row {');
  assert.ok(rowCssAt >= 0, 'the stage row rule exists');
  const rowRule = css.slice(rowCssAt, css.indexOf('}', rowCssAt));
  assert.ok(rowRule.includes('display: flex'), 'the row is a flex row');
  assert.ok(!rowRule.includes('flex-direction: column'), 'the row is not a column');
});

test('the timer chip is inside the lanes block, not a child of the stage row', () => {
  const lanesAt = panel.indexOf('className="mixer-lanes-block"');
  const chipAt = panel.indexOf('mixer-chip-row');
  assert.ok(lanesAt >= 0 && chipAt > lanesAt, 'the chip is rendered inside the lanes block');
});

test('the folder rail is a 40px left column with a toggle button', () => {
  const railCssAt = css.indexOf('.mixer-folder-rail {');
  assert.ok(railCssAt >= 0, 'the rail rule exists');
  const railRule = css.slice(railCssAt, css.indexOf('}', railCssAt));
  assert.ok(railRule.includes('flex: 0 0 40px'), 'the rail keeps a 40px basis');
  assert.ok(railRule.includes('width: 40px'), 'the rail is 40px wide');
  const btnCssAt = css.indexOf('.mixer-folder-rail-btn {');
  assert.ok(btnCssAt >= 0, 'the rail button rule exists');
  const btnRule = css.slice(btnCssAt, css.indexOf('}', btnCssAt));
  assert.ok(btnRule.includes('width: 28px'), 'the button is 28px');
  assert.ok(btnRule.includes('height: 28px'), 'the button is 28px');
  assert.ok(css.includes('.mixer-folder-rail-btn.active'), 'active state exists');
});

test('the folder overlay is a 280px fixed panel portaled to body', () => {
  const overlayCssAt = css.indexOf('.mixer-folder-overlay {');
  assert.ok(overlayCssAt >= 0, 'the overlay rule exists');
  const overlayRule = css.slice(overlayCssAt, css.indexOf('}', overlayCssAt));
  assert.ok(overlayRule.includes('position: fixed'), 'overlay is fixed');
  assert.ok(overlayRule.includes('z-index: 15'), 'overlay z-index is 15');
  const browserCssAt = css.indexOf('.mixer-browser {');
  assert.ok(browserCssAt >= 0, 'the browser rule exists');
  const browserRule = css.slice(browserCssAt, css.indexOf('}', browserCssAt));
  assert.ok(browserRule.includes('position: fixed'), 'browser is fixed (portaled)');
  assert.ok(browserRule.includes('left: 44px'), 'browser starts after 40px rail + 4px gap');
  assert.ok(browserRule.includes('top: 56px'), 'browser is below top bar');
  assert.ok(browserRule.includes('width: 280px'), 'browser is 280px wide');
  assert.ok(browserRule.includes('max-height: 300px'), 'browser is quarter-page height');
  assert.ok(browserRule.includes('height: auto'), 'browser height is content-based');
  assert.ok(browserRule.includes('border-radius: 6px'), 'browser has rounded corners');
  assert.ok(browserRule.includes('box-shadow'), 'browser has shadow');
  assert.ok(browserRule.includes('z-index: 15'), 'browser z-index is 15');
});

test('lane redraw uses the live timeline width, with a ResizeObserver to re-run the draw', () => {
  assert.ok(panel.includes('new ResizeObserver'), 'the timeline has a ResizeObserver');
  assert.ok(panel.includes('setRedraw((n) => n + 1)'), 'the observer bumps the redraw tick');
  assert.ok(panel.includes('voiceCanvas.getBoundingClientRect()'), 'the voice draw reads the live canvas box');
  assert.ok(panel.includes('musicCanvas.getBoundingClientRect()'), 'the music draw reads the live canvas box');
  assert.ok(panel.includes('ruler.getBoundingClientRect()'), 'the ruler draw reads the live canvas box');
});