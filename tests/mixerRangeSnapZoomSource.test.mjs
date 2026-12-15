import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: without the Ctrl snap in the I/O keys and handle drag, the
// snap assertions fail. Without the Zoom button and its clamped range view,
// the zoom assertions fail. Without the coral dashed edges and the slight
// wash, the CSS assertions fail.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');

test('Ctrl+I and Ctrl+O snap the range edges to the quietest voice spot', () => {
  assert.ok(panel.includes("import { snapToQuiet } from './clipSnap.js';"), 'reuses the clip editor snap helper');
  assert.ok(panel.includes('snapToQuiet(voiceInfo.samples, voiceInfo.rate'), 'snaps in the voice samples');
  assert.ok(panel.includes("event.key !== 'i' && event.key !== 'I' && event.key !== 'o' && event.key !== 'O'"), 'Ctrl guard lets I/O through');
  assert.ok(panel.includes("event.ctrlKey ? snapEdgeSec(raw) : raw"), 'I/O snap only while Ctrl held');
  assert.ok(panel.includes('event.ctrlKey ? snapEdgeSec(rawAt) : rawAt'), 'handle drag snaps only while Ctrl held');
});

test('Zoom button fits the timeline to the range', () => {
  assert.ok(panel.includes('className="mixer-range-zoom"'), 'zoom button rendered');
  assert.ok(panel.includes('aria-label="Zoom to the range"'), 'zoom button labelled');
  const at = panel.indexOf('const onZoomRangeClick');
  assert.ok(at > -1, 'handler exists');
  const body = panel.slice(at, panel.indexOf('const onRangeHandleDown', at));
  assert.ok(body.includes('clampView({ start, span: Math.max(MIN_SPAN, end - start) }, mixSamples)'), 'view clamped to the range with a minimum span');
  assert.ok(css.includes('.mixer-range-zoom {'), 'zoom button style');
});

test('range edges are faded coral dashes over a slight wash', () => {
  assert.ok(theme.includes('--danger: #c9605f;'), 'coral defined once in the root palette');
  const tintAt = css.indexOf('.mixer-range-tint {');
  const tint = css.slice(tintAt, css.indexOf('}', tintAt));
  assert.ok(tint.includes('color-mix(in srgb, var(--accent) 10%, transparent)'), 'slight faded teal wash');
  assert.ok(tint.includes('2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'faded coral dashed edges in lanes');
  const bandAt = css.indexOf('.mixer-range-band {');
  const band = css.slice(bandAt, css.indexOf('}', bandAt));
  assert.ok(!band.includes('var(--accent)'), 'band edges no longer teal solid');
  assert.ok(band.includes('2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'band edges faded coral dashed');
});

test('the range overlay never blocks lane selection, but its Zoom button stays clickable', () => {
  const areaAt = css.indexOf('.mixer-range-area {');
  assert.ok(areaAt > -1, 'range area style must exist');
  const area = css.slice(areaAt, css.indexOf('}', areaAt));
  assert.ok(area.includes('pointer-events: none'), 'the range area must not intercept lane presses');
  const zoomAt = css.indexOf('.mixer-range-zoom {');
  assert.ok(zoomAt > -1, 'range zoom style must exist');
  const zoom = css.slice(zoomAt, css.indexOf('}', zoomAt));
  assert.ok(zoom.includes('pointer-events: auto'), 'the Zoom button must stay clickable');
});
