import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const ruleLines = (selector) => css.split('\n').filter((line) => line.trim().startsWith(selector + ' {'));

test('ChunkStrip is a presentational component with the group label and no side effects', () => {
  assert.ok(component.includes('export default function ChunkStrip'), 'default export');
  assert.ok(component.includes('role="group"'), 'group role');
  assert.ok(component.includes('aria-label="Chunks"'), 'group aria-label');
  assert.ok(component.includes('chunk-seg-${segment.state}'), 'state class form');
  assert.ok(component.includes('--fill'), 'progress fill custom property');
  assert.ok(component.includes('chunk-strip-detail'), 'detail line class');
  assert.ok(component.includes('if (!segments || segments.length === 0) return null;'), 'null without segments');
  assert.ok(component.includes('onClick={() => onSelect(segment.from)}'), 'click jumps to the segment start');
  for (const token of ['fetch(', 'localStorage', 'setInterval', 'useEffect', 'requestSpeech']) {
    assert.ok(!component.includes(token), 'no ' + token);
  }
});

test('ChunkStrip labels single chunks and groups, and marks the selected segment', () => {
  assert.ok(component.includes('`Chunks ${segment.from + 1} to ${segment.to + 1} of ${total}, ${segment.state}`'), 'group label');
  assert.ok(component.includes('`Chunk ${segment.from + 1} of ${total}, ${segment.state}`'), 'single label');
  assert.ok(component.includes('`${label} Click to jump.`'), 'title invites the jump');
  assert.ok(component.includes("chunk-seg-selected"), 'selected class');
});

test('App.css defines each new selector once', () => {
  const selectors = [
    '.chunk-strip',
    '.chunk-seg.queued',
    '.chunk-seg.generating',
    '.chunk-seg.ready',
    '.chunk-seg.played',
    '.chunk-seg.playing',
    '.chunk-seg.partial',
    '.chunk-seg.failed',
    '.chunk-seg-selected',
    '.chunk-strip-detail',
    '.chunk-strip-detail-failed',
  ];
  for (const selector of selectors) {
    assert.equal(ruleLines(selector).length, 1, selector + ' appears once');
  }
  assert.equal(css.split('\n').filter((line) => line.trim() === '.chunk-seg { flex: 1 1 0; min-width: 0; height: 20px; padding: 0; border: 0; border-radius: 3px; cursor: pointer; background: var(--bg-hover, #252a31); }').length, 1, 'base segment rule once');
  assert.equal(css.split('\n').filter((line) => line.trim().startsWith('@keyframes chunk-pulse {')).length, 1, 'keyframes once');
});

test('App.css paints the playing fill, the failed colour and the selected outline', () => {
  assert.ok(css.includes('linear-gradient(to right, var(--signal, #ff6f6f) 0'), 'playing coral gradient');
  assert.ok(css.includes('var(--fail, #e5484d)'), 'failed colour');
  assert.ok(css.includes('var(--accent-strong, #6bd1c8)'), 'selected outline colour');
  assert.ok(css.includes('chunk-pulse 1.6s ease-in-out infinite'), 'slow pulse');
  assert.ok(css.includes('50% { opacity: 0.55; }'), 'pulse reaches 0.55');
});

test('the phone block gives the segment 28px and hides the strip with the stats row', () => {
  assert.ok(css.includes('.chunk-seg { height: 28px; }'), 'phone segment height');
  assert.ok(css.includes('.text-panel .stats, .text-panel .chunk-strip, .text-panel .chunk-strip-detail { display: none; }'), 'phone hide list');
});

test('the strip is hidden in fullscreen, editor, mixer and tag-library modes', () => {
  for (const selector of [
    '.app.text-fullscreen-mode .text-panel .chunk-strip,',
    '.app.text-fullscreen-mode .text-panel .chunk-strip-detail,',
    '.app.editor-mode .text-panel .chunk-strip,',
    '.app.editor-mode .text-panel .chunk-strip-detail,',
    '.app.mixer-mode .text-panel .chunk-strip',
    '.app.mixer-mode .text-panel .chunk-strip-detail',
    '.app:has(.reader-panel.library-open) .text-panel .chunk-strip',
    '.app:has(.reader-panel.library-open) .text-panel .chunk-strip-detail',
  ]) {
    assert.ok(css.includes(selector), selector);
  }
});