import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const ruleLines = (selector) => css.split('\n').filter((line) => line.trim().startsWith(selector + ' {'));

test('ChunkStrip keeps the group label and the row wheel, with no network or storage side effects', () => {
  assert.ok(component.includes('export default function ChunkStrip'), 'default export');
  assert.ok(component.includes('role="group"'), 'group role');
  assert.ok(component.includes('aria-label="Chunks"'), 'group aria-label');
  assert.ok(component.includes('chunk-seg-${segment.state}'), 'state class form');
  assert.ok(component.includes('--fill'), 'progress fill custom property');
  assert.ok(component.includes('chunk-failure'), 'failure block class');
  assert.ok(component.includes('btn-secondary'), 'shared secondary button class');
  assert.ok(component.includes('if (!segments || segments.length === 0) return null;'), 'null without segments');
  assert.ok(component.includes('onClick={() => onSelect(segment.from)}'), 'click jumps to the segment start');
  for (const token of ['fetch(', 'localStorage', 'setInterval', 'requestSpeech']) {
    assert.ok(!component.includes(token), 'no ' + token);
  }
  assert.ok(component.includes("addEventListener('wheel', onWheel, { passive: false })"), 'the row wheel is native and non-passive');
  assert.ok(component.includes('removeEventListener(\'wheel\', onWheel)'), 'the wheel listener is removed on unmount');
});

test('ChunkStrip labels single chunks and groups with the Part word and no selected class', () => {
  assert.ok(component.includes('`Parts ${segment.from + 1} to ${segment.to + 1} of ${total}, ${segment.state}`'), 'group label');
  assert.ok(component.includes('`Part ${segment.from + 1} of ${total}, ${segment.state}`'), 'single label');
  assert.ok(component.includes('`${label}. Click to jump.`'), 'title invites the jump');
  assert.ok(component.includes('chunk-seg-${mode}'), 'mode class');
  assert.ok(component.includes("option.active || (option.value === value && String(option.value).startsWith('chunk-'))"), 'the scope buttons mark the selected part');
  assert.ok(component.includes("hasControl ? ' chunk-seg-ctl' : ''"), 'the Script chips keep their control class');
});

test('App.css defines each new selector once', () => {
  const selectors = [
    '.chunk-strip',
    '.chunk-seg-generating',
    '.chunk-seg-generating::before',
    '.chunk-seg.ready',
    '.chunk-seg.played',
    '.chunk-seg.playing',
    '.chunk-seg.playing::after',
    '.chunk-seg.partial',
    '.chunk-seg.failed',
    '.chunk-seg-part',
    '.chunk-seg-number',
    '.chunk-seg-none',
    '.chunk-failure',
    '.chunk-failure > span',
  ];
  for (const selector of selectors) {
    assert.equal(ruleLines(selector).length, 1, selector + ' appears once');
  }
  assert.equal(css.split('\n').filter((line) => line.trim().startsWith('@keyframes chunk-sweep {')).length, 1, 'keyframes once');
  const baseCss = css.slice(0, css.indexOf('@media (prefers-reduced-motion: reduce)'));
  const countRule = (source, selector) => source.split('\n').filter((line) => line.trim().startsWith(selector + ' ')).length;
  assert.equal(countRule(baseCss, '.chunk-seg-generating::after'), 1, 'the base bar rule appears once outside reduced motion');
  assert.equal(countRule(css, '.chunk-seg-generating::after'), 2, 'the base and reduced-motion bar rules');
});

test('App.css paints the playing fill, the failed colour and drops the focus ring', () => {
  assert.ok(css.includes('color-mix(in srgb, var(--accent, #4fa9a2) 24%, var(--bg-panel, #15181c))'), 'playing tint');
  assert.ok(css.includes('width: var(--fill, 0%)'), 'progress fill');
  assert.ok(css.includes('var(--fail, #e5484d)'), 'failed colour');
  assert.ok(css.includes('*:focus, *:focus-visible { outline: none !important; }'), 'one safety rule removes the focus ring');
  assert.ok(!css.includes('.chunk-seg:focus-visible'), 'the chip has no focus ring');
  assert.ok(css.includes('animation: chunk-sweep 1.2s linear infinite'), 'the sweep animation');
  assert.ok(css.includes('@keyframes chunk-sweep { from { left: -40%; } to { left: 100%; } }'), 'the sweep moves from left -40% to 100%');
  const base = css.split('\n').filter((line) => line.trim() === '.chunk-seg { position: relative; flex: 0 1 64px; min-width: 4px; overflow: hidden; height: 24px; padding: 0 4px; border: 1px solid var(--line, #262b32); border-radius: 6px; cursor: pointer; background: var(--bg-raised, #1c2025); color: var(--text-faint, #6a7078); font-size: 11px; font-family: inherit; line-height: 1; white-space: nowrap; }');
  assert.equal(base.length, 1, 'base chip rule once');
  assert.ok(css.includes('.chunk-seg-part { flex-basis: 64px; }'), 'part basis');
  assert.ok(css.includes('.chunk-seg-number { flex-basis: 30px; }'), 'number basis');
  assert.ok(css.includes('.chunk-seg-none { flex-basis: 14px; }'), 'none basis');
});

test('the phone block gives the segment 28px and puts the strip on its own full-width row', () => {
  assert.ok(css.includes('.chunk-seg { height: 28px; }'), 'phone segment height');
  assert.ok(css.includes('.write-footer > .chunk-strip { flex: 0 1 100%; width: 100%; min-width: 0; }'), 'phone strip takes the full footer row');
  assert.ok(css.includes('.text-panel .write-footer { flex-wrap: wrap; }'), 'phone footer wraps');
  assert.ok(css.includes('.text-panel .stats { display: none; }'), 'phone hides the stats row');
  assert.ok(!component.includes('chunk-strip-detail'), 'the strip component renders no detail line');
});

test('the strip is hidden in fullscreen, editor, mixer and tag-library modes', () => {
  for (const selector of [
    '.app.text-fullscreen-mode .text-panel .stats,',
    '.app.text-fullscreen-mode .text-panel .chunk-strip,',
    '.app.text-fullscreen-mode .text-panel .row,',
    '.app.editor-mode .text-panel .stats,',
    '.app.editor-mode .text-panel .chunk-strip,',
    '.app.editor-mode .text-panel .row,',
    '.app.mixer-mode .text-panel .chunk-strip,',
    '.app.mixer-mode .text-panel .write-footer,',
    '.app.mixer-mode .text-panel .chunk-failure',
    '.app:has(.reader-panel.library-open) .text-panel .chunk-strip,',
    '.app:has(.reader-panel.library-open) .text-panel .write-footer,',
    '.app:has(.reader-panel.library-open) .text-panel .chunk-failure',
  ]) {
    assert.ok(css.includes(selector), selector);
  }
  assert.ok(!component.includes('chunk-strip-detail'), 'the strip component renders no detail line');
});