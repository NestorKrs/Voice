import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the folder panel and the lanes block are siblings in one stage row, panel first', () => {
  const rowAt = panel.indexOf('<div className="mixer-stage-row"');
  assert.ok(rowAt >= 0, 'the stage row exists');
  const browserAt = panel.indexOf('<MixerBrowser', rowAt);
  const lanesAt = panel.indexOf('className="mixer-lanes-block"', rowAt);
  assert.ok(browserAt > rowAt, 'the panel is rendered');
  assert.ok(lanesAt > browserAt, 'the lanes block follows the panel in the same row');
  const stageRowAt = panel.indexOf('<div className="mixer-stage-row"');
  assert.ok(stageRowAt >= 0, 'the stage row exists');
  assert.ok(panel.slice(stageRowAt, stageRowAt + 300).includes('--mixer-video-w'), 'the stage row carries the video width variable');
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

test('the folder panel is a 280px left column whose list scrolls', () => {
  const at = css.indexOf('.mixer-browser {');
  assert.ok(at >= 0, 'the panel rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('flex: 0 0 280px'), 'the panel keeps a 280px basis');
  assert.ok(rule.includes('overflow: auto'), 'the panel scrolls');
  assert.ok(rule.includes('max-height: 100%'), 'the panel never exceeds its row');
  const listAt = css.indexOf('.mixer-browser-list {');
  assert.ok(listAt >= 0, 'the list rule exists');
  const listRule = css.slice(listAt, css.indexOf('}', listAt));
  assert.ok(listRule.includes('overflow-y: auto') && listRule.includes('min-height: 0'), 'the file list scrolls inside');
});

test('lane redraw uses the live timeline width, with a ResizeObserver to re-run the draw', () => {
  assert.ok(panel.includes('new ResizeObserver'), 'the timeline has a ResizeObserver');
  assert.ok(panel.includes('setRedraw((n) => n + 1)'), 'the observer bumps the redraw tick');
  assert.ok(panel.includes('voiceCanvas.getBoundingClientRect()'), 'the voice draw reads the live canvas box');
  assert.ok(panel.includes('musicCanvas.getBoundingClientRect()'), 'the music draw reads the live canvas box');
  assert.ok(panel.includes('ruler.getBoundingClientRect()'), 'the ruler draw reads the live canvas box');
});