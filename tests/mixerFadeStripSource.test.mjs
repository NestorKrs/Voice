import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const rule = (sel) => css.split('\n').find((l) => l.startsWith(sel + ' {')) || css.split('\n').find((l) => l.startsWith(sel + ':')) || '';

test('fade handles sit inside the full-height music clip, with no strip or wave box', () => {
  assert.equal(panel.includes('className="mixer-fade-strip"'), false, 'no fade strip');
  assert.equal(panel.includes('className="mixer-wave-box"'), false, 'no wave box');
  const blockAt = panel.indexOf("className={'mixer-sfx-block'");
  const inAt = panel.indexOf('className="mixer-fade-handle mixer-fade-in');
  const outAt = panel.indexOf('className="mixer-fade-handle mixer-fade-out');
  assert.ok(blockAt > -1 && inAt > -1 && outAt > -1, 'the clip and both handles exist');
  assert.ok(blockAt < inAt && inAt < outAt, 'fade handles inside the full-height clip');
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
  assert.ok(panel.includes('title="Fade in"'));
  assert.ok(panel.includes('title="Fade out"'));
  assert.ok(panel.includes("'in ' + Math.round(eff.fadeInSec * 10000) / 10 + ' ms'"));
  assert.ok(panel.includes("'out ' + Math.round(eff.fadeOutSec * 10000) / 10 + ' ms'"));
  assert.ok(panel.includes('sfxDragKind'));
});
