import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the Mixer renders the clip editor timer class before the ruler', () => {
  const timer = panel.indexOf('className="edit-timecode"');
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  assert.ok(timer > -1, 'expected the clip-time timer');
  assert.ok(ruler > -1, 'expected the mixer ruler');
  assert.ok(timer < ruler, 'the timer must sit above the ruler');
});

test('the Mixer timeline rows take the remaining width beside the folder panel', () => {
  // Retargeted 2026-12-15: .mixer-lanes-block contains .mixer-rows-area,
  // a flex row whose .mixer-timeline-rows child is the lane column. The
  // lanes fill that row and the timeline must not grow vertically.
  const headers = css.split('\n').find((l) => l.includes('.mixer-lanes-block {'));
  assert.ok(headers, 'expected the .mixer-lanes-block rule');
  assert.ok(headers.includes('flex: 1 1 0'), 'headers take the remaining row width: ' + headers.trim());
  assert.ok(headers.includes('min-width: 0'), 'headers can shrink beside the panel');
  const rowsArea = css.split('\n').find((l) => l.includes('.mixer-rows-area {'));
  assert.ok(rowsArea, 'expected the .mixer-rows-area rule');
  assert.ok(rowsArea.includes('display: flex'), 'the rows area is the lane/dock row');
  assert.ok(rowsArea.includes('flex-direction: row'), 'the rows area lays the lanes and the dock side by side');
  const rows = css.split('\n').find((l) => l.includes('.mixer-timeline-rows {'));
  assert.ok(rows, 'expected the .mixer-timeline-rows rule');
  assert.ok(rows.includes('flex: 1 1 auto'), 'rows fill the rows area width');
  assert.ok(rows.includes('width: auto'), 'rows size to the rows area');
  assert.ok(rows.includes('min-width: 0'), 'rows can shrink beside the panel');
  assert.ok(!/flex-grow|min-height:(?!\s*0;)/.test(rows), 'the timeline must not grow vertically: ' + rows.trim());
  assert.ok(css.includes('.mixer-body {'), 'body row exists');
  assert.ok(css.includes('width: 280px'), 'folder column is 280px');
});

test('the Duck row is untouched under the lanes', () => {
  const rule = css.split('\n').find((l) => l.startsWith('.mixer-mix-row {'));
  assert.ok(rule, '.mixer-mix-row rule exists');
  assert.ok(!/position: absolute/.test(rule), 'the mix row must be untouched and in flow under the lanes, not absolute: ' + rule.trim());
  assert.ok(!/height: 36px/.test(rule), 'the mix row must not use the old 36px bar: ' + rule.trim());
  assert.ok(rule.includes('margin-top: 8px'), 'the mix row must stay under the lanes with its normal 8px gap: ' + rule.trim());
});

test('no music-name rule remains in the track head', () => {
  assert.equal(css.includes('.mixer-track-head .mixer-music-name'), false, 'the track-head music name rule is gone');
  assert.equal(css.includes('.mixer-track-name'), false, 'the old lane name rule is gone');
  assert.equal(panel.includes('mixer-music-name'), false, 'the old mixer-music-name class is gone');
  // music name now rides inside the clip as mixer-sfx-name
  assert.ok(css.includes('.mixer-sfx-name'), 'clip name style exists for music clips');
});

test('no volume percent bubble remains in the Mixer', () => {
  const uses = panel.match(/slider-bubble/g) || [];
  const defs = panel.match(/className="slider-bubble"/g) || [];
  assert.ok(uses.length > 0, 'the Size slider still uses a bubble');
  assert.equal(defs.length, uses.length, 'every slider-bubble use matches a definition');
  assert.equal(panel.includes('percent={pct}'), false, 'no volume percent bubble');
});