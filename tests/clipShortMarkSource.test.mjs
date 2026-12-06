import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

function durationCell() {
  const start = src.indexOf('toFixed(3)} s');
  assert.notEqual(start, -1, 'the duration cell must exist');
  const open = src.lastIndexOf('<span>', start);
  const inner = src.indexOf('</span>', start);
  const end = src.indexOf('</span>', inner + 1);
  assert.notEqual(end, -1, 'the duration cell must close');
  return src.slice(open, end);
}

test('the short-clip threshold is a named constant of 100 ms', () => {
  assert.ok(/const SHORT_CLIP_MS = 100;/.test(src), 'SHORT_CLIP_MS must be 100');
});

test('the comparison uses the sample rate', () => {
  const cell = durationCell();
  assert.ok(cell.includes('msToSamples(SHORT_CLIP_MS, rate)'), 'the length must be compared in samples at the real rate');
  assert.ok(cell.includes('segment.end - segment.start <'), 'the clip length must be compared against the threshold');
});

test('the marker carries the exact title', () => {
  const cell = durationCell();
  assert.ok(cell.includes('title="Shorter than 100 ms: probably a double key press."'), 'the title text must be exact');
  assert.ok(cell.includes('>short<'), 'the marker text must be short');
});

test('the marker uses the muted colour and no new colour', () => {
  assert.ok(/\.clip-row \.clip-short \{ margin-left: 6px; color: var\(--muted\); font-size: 11px; \}/.test(css), 'the CSS rule must use var(--muted)');
});