import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const panel = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/App.css', import.meta.url)), 'utf8');

test('the video slider sets the video column WIDTH, not lane height', () => {
  // The slider reuses videoDockWidth/setVideoDockWidth, now 0-100 percent
  assert.ok(panel.includes('aria-label="Video width"'), 'slider labelled Video width');
  assert.ok(panel.includes('min="0"') && panel.includes('max="100"') && panel.includes('step="1"'), 'slider range 0 to 100 step 1');
  assert.ok(panel.includes('value={videoDockWidth}'), 'slider value is the reused state');
  assert.ok(panel.includes('onChange={(e) => setVideoDockWidth(Number(e.target.value))}'), 'slider writes to the reused handler');
  // No second state, no rename: only one videoDockWidth state
  assert.equal((panel.match(/const \[videoDockWidth, setVideoDockWidth\]/g) || []).length, 1, 'one videoDockWidth state');
});

test('the stage row carries --mixer-video-w and is flex 1 1 0', () => {
  const at = panel.indexOf('<div className="mixer-stage-row"');
  assert.ok(at > -1, 'stage row exists');
  const row = panel.slice(at, at + 300);
  assert.ok(row.includes('ref={stageRowRef}'), 'stage row has a ref');
  assert.ok(row.includes('--mixer-video-w'), 'stage row sets --mixer-video-w');
  assert.ok(row.includes('computeVideoWidthPx(videoDockWidth, stageRowWidth, 0, portraitVideo ? portraitPanelWidth : null)'), 'width comes from mixVideoWidth.js with 0 folder width and the portrait cap');
});

test('.mixer-stage-row CSS is flex 1 1 0', () => {
  const at = css.indexOf('.mixer-stage-row {');
  assert.ok(at > -1, 'stage row rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('flex: 1 1 0'), 'stage row is flex 1 1 0');
  assert.ok(rule.includes('min-width: 0'), 'stage row has min-width 0');
});

test('.mixer-lanes-block CSS is flex 1 1 0', () => {
  const at = css.indexOf('.mixer-lanes-block {');
  assert.ok(at > -1, 'lanes block rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('flex: 1 1 0'), 'lanes block is flex 1 1 0');
  assert.ok(rule.includes('flex-direction: column'), 'lanes block is a column');
});

test('.mixer-lane CSS is an equal-height grid lane', () => {
  const line = css.split('\n').find((l) => l.startsWith('.mixer-lane {')) || '';
  assert.ok(line.includes('min-height: 0'), 'lane has min-height 0');
  assert.ok(line.includes('height: auto'), 'lane has height auto');
  assert.ok(line.includes('flex: none'), 'lane has flex none');
  assert.ok(!line.includes('flex: 1 1 0'), 'lane is no longer flex 1 1 0');
  assert.ok(!line.includes('min-height: 112px'), 'lane no longer has min-height 112px');
});

test('the dock reads var(--mixer-video-w)', () => {
  const at = css.indexOf('.mixer-video-dock {');
  assert.ok(at > -1, 'dock rule exists');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('width: var(--mixer-video-w)'), 'dock width is var(--mixer-video-w)');
  assert.ok(rule.includes('flex: 0 0 var(--mixer-video-w)'), 'dock flex basis is var(--mixer-video-w)');
  assert.ok(!rule.includes('max-width: 45%'), 'dock has no hardcoded max-width cap');
  assert.ok(!rule.includes('max-width: 100%'), 'dock has no overriding max-width 100%');
});

test('the mixVideoWidth helper is imported and used', () => {
  assert.ok(panel.includes("import { videoWidthPx as computeVideoWidthPx } from './mixVideoWidth.js'"), 'helper imported');
  assert.ok(panel.includes('stageRowRef'), 'stage row ref declared');
  assert.ok(panel.includes('stageRowWidth'), 'stage row width state declared');
  assert.ok(panel.includes('new ResizeObserver'), 'ResizeObserver used for stage width');
});
