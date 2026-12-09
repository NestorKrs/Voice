import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const rule = (sel) => css.split('\n').find((l) => l.startsWith(sel + ' {')) || css.split('\n').find((l) => l.startsWith(sel + ':')) || '';

test('fade strip exists at 22px inside the music lane', () => {
  assert.ok(rule('.mixer-fade-strip').includes('height: 22px'), rule('.mixer-fade-strip'));
  const stripAt = panel.indexOf('className="mixer-fade-strip"');
  const inAt = panel.indexOf('className="mixer-fade-handle mixer-fade-in"');
  const outAt = panel.indexOf('className="mixer-fade-handle mixer-fade-out"');
  const waveAt = panel.indexOf('className="mixer-wave-box"');
  assert.ok(stripAt > -1 && stripAt < inAt && inAt < waveAt, 'fade-in handle inside strip above wave box');
  assert.ok(stripAt < outAt && outAt < waveAt, 'fade-out handle inside strip above wave box');
});

test('handle CSS has the 12px size, 2px ring and 24px hit-area pseudo-element', () => {
  const r = rule('.mixer-fade-handle');
  assert.ok(r.includes('width: 12px'), r);
  assert.ok(r.includes('height: 12px'), r);
  assert.ok(r.includes('box-shadow: 0 0 0 2px var(--bg)'), r);
  assert.ok(r.includes('background: var(--accent)'), r);
  assert.ok(r.includes('cursor: ew-resize'), r);
  const before = css.split('\n').find((l) => l.startsWith('.mixer-fade-handle::before'));
  assert.ok(before && before.includes('inset: -6px'), before || 'missing ::before');
});

test('old ramp class names appear nowhere', () => {
  assert.equal(panel.includes('mixer-fade-ramp'), false);
  assert.equal(css.includes('mixer-fade-ramp'), false);
  assert.equal(panel.includes('className="mixer-fade-ramp'), false);
});

test('SVG overlay has pointer-events none, non-scaling-stroke and polygon plus line for both fades', () => {
  assert.ok(rule('.mixer-fade-svg').includes('pointer-events: none'), rule('.mixer-fade-svg'));
  assert.ok(rule('.mixer-fade-line').includes('vector-effect: non-scaling-stroke'), rule('.mixer-fade-line'));
  assert.ok(rule('.mixer-fade-line').includes('stroke-width: 1;'), rule('.mixer-fade-line'));
  assert.ok(rule('.mixer-fade-fill').includes('fill: rgba(0, 0, 0, 0.35)'), rule('.mixer-fade-fill'));
  assert.ok((panel.match(/<polygon className="mixer-fade-fill"/g) || []).length >= 2, 'at least music fade polygons');
  assert.ok((panel.match(/<line className="mixer-fade-line"/g) || []).length >= 2, 'at least music fade lines');
  assert.ok(panel.includes('viewBox="0 0 100 100"'));
});

test('titles still exist and the live label shows while dragging', () => {
  assert.ok(panel.includes('title="Drag to set the fade in"'));
  assert.ok(panel.includes('title="Drag to set the fade out"'));
  assert.ok(panel.includes("'in ' + fadeInLabelMs + ' ms'"));
  assert.ok(panel.includes("'out ' + fadeOutLabelMs + ' ms'"));
  assert.ok(panel.includes('fadeDragSide'));
});
