import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('../src/ChunkStrip.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const ruleLines = (selector) => css.split('\n').filter((line) => line.trim().startsWith(selector + ' '));

const reducedMotionBlock = () => {
  const start = css.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(start > -1, 'the reduced-motion block exists');
  let depth = 0;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  assert.fail('the reduced-motion block is not closed');
};

test('ChunkStrip renders the exact stop and resume control titles', () => {
  assert.ok(component.includes("aria-label={control.kind === 'stop' ? 'Stop generating' : 'Resume generating'}"), 'the aria-label picks the exact title');
  assert.ok(component.includes("title={control.kind === 'stop' ? 'Stop generating' : 'Resume generating'}"), 'the title picks the exact title');
  assert.ok(component.includes("'Stop generating'"), 'the stop title literal');
  assert.ok(component.includes("'Resume generating'"), 'the play title literal');
});

test('the control stops the chip jump and handles Enter and Space', () => {
  const start = component.indexOf('className="chunk-ctl"');
  assert.ok(start > -1, 'the control span exists');
  const end = component.indexOf('</span>', start);
  assert.ok(end > start, 'the control span closes');
  const span = component.slice(start, end);
  assert.ok(span.includes('event.stopPropagation()'), 'click stops propagation');
  assert.ok(span.includes('event.preventDefault()'), 'click prevents default');
  assert.ok(span.includes("event.key === 'Enter' || event.key === ' '"), 'Enter and Space are handled');
  assert.equal((span.match(/event\.stopPropagation\(\)/g) || []).length, 2, 'both click and keydown stop propagation');
  assert.equal((span.match(/event\.preventDefault\(\)/g) || []).length, 2, 'both click and keydown prevent default');
  assert.ok(span.includes('control.onClick()'), 'the handler calls control.onClick');
});

test('the chip with a control carries chunk-seg-ctl and the control comes before the label', () => {
  assert.ok(component.includes("hasControl ? ' chunk-seg-ctl' : ''"), 'the chip gets chunk-seg-ctl');
  const controlAt = component.indexOf('className="chunk-ctl"');
  const labelAt = component.indexOf('{labelFor(segment, mode)}');
  assert.ok(controlAt > -1 && labelAt > -1, 'both exist');
  assert.ok(controlAt < labelAt, 'the control renders before the label');
});

test('ChunkStrip no longer exports ChunkBusy and App.jsx has no ChunkBusy or CANCELLED', () => {
  assert.ok(!component.includes('export function ChunkBusy'), 'ChunkStrip no longer exports ChunkBusy');
  assert.ok(!component.includes('chunk-busy'), 'ChunkStrip has no chunk-busy markup');
  assert.ok(app.includes('import { ChunkFailure }'), 'App.jsx imports ChunkFailure only');
  assert.ok(!app.includes('ChunkBusy'), 'App.jsx has no ChunkBusy');
  assert.ok(!app.includes('CANCELLED'), 'App.jsx has no CANCELLED text');
  assert.ok(app.includes('<ChunkFailure'), 'ChunkFailure still renders');
});

test('App.jsx builds chunkControl for stop and play and passes it to ChunkStrip', () => {
  const start = app.indexOf('const busyIndex =');
  assert.ok(start > -1, 'the generating index exists');
  const block = app.slice(start, app.indexOf('const panelClass', start));
  assert.ok(block.includes("kind: 'stop'"), 'the stop kind');
  assert.ok(block.includes("kind: 'play'"), 'the play kind');
  assert.ok(block.includes('onClick: handleStopGeneration'), 'the stop action is the stop handler');
  assert.ok(block.includes('onClick: handleResume'), 'the play action is the resume handler');
  assert.ok(block.includes("c.status !== 'ready' && c.status !== 'played'"), 'the play target skips ready and played chunks');
  assert.ok(app.includes('control={chunkControl}'), 'ChunkStrip receives the control');
});

test('the generating chip has one sweep rule with a 3px track and a 40% bar', () => {
  assert.equal(ruleLines('.chunk-seg-generating').length, 1, 'one generating rule');
  assert.ok(css.includes('.chunk-seg-generating::before'), 'the track pseudo-element exists');
  assert.ok(css.includes('.chunk-seg-generating::after'), 'the bar pseudo-element exists');
  assert.ok(css.includes('height: 3px'), 'the line is 3px high');
  assert.ok(css.includes('width: 40%'), 'the bar is 40% wide');
  assert.ok(css.includes('background: color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent)'), 'the track is the accent at 30%');
  assert.ok(css.includes('background: var(--accent-strong, #6bd1c8)'), 'the bar uses the strong accent');
  assert.ok(css.includes('animation: chunk-sweep 1.2s linear infinite'), 'the sweep animation');
  assert.ok(css.includes('@keyframes chunk-sweep { from { left: -40%; } to { left: 100%; } }'), 'the bar moves from left -40% to 100%');
  assert.ok(!css.includes('chunk-pulse'), 'the old pulse is gone');
});

test('the reduced-motion block names the generating bar and freezes it', () => {
  const block = reducedMotionBlock();
  assert.ok(block.includes('.chunk-seg-generating::after'), 'the reduced-motion rule names the bar');
  assert.ok(block.includes('animation: none'), 'the bar does not animate');
  assert.ok(block.includes('width: 100%'), 'the bar is static full width');
  assert.ok(block.includes('opacity: 0.7'), 'the static bar is visible');
});

test('the old busy and note panel CSS is gone and the note is one dim 12px left line', () => {
  assert.ok(!css.includes('.chunk-busy'), 'no .chunk-busy rules');
  assert.ok(!css.includes('job-note'), 'no job-note rules');
  assert.ok(!css.includes('reader-actions'), 'no reader-actions rules');
  assert.ok(css.includes('.chunk-note { color: var(--muted); font-size: 12px;'), 'the note is one dim 12px line');
  assert.ok(css.includes('text-align: left'), 'the note is left aligned');
});

test('the App.jsx control code has no speech or counter logic', () => {
  const controlBlock = app.slice(app.indexOf('const chunkControl ='), app.indexOf('const panelClass'));
  assert.ok(!/requestSpeech/.test(controlBlock), 'no requestSpeech in the control block');
  assert.ok(!/\bspeak\s*\(/.test(controlBlock), 'no speak( call');
  assert.ok(!/\bcounter\b/.test(controlBlock), 'no counter');
  const stripBlock = component.slice(component.indexOf('export default function ChunkStrip'), component.indexOf('export function ChunkFailure'));
  assert.ok(!/requestSpeech/.test(stripBlock), 'no requestSpeech in ChunkStrip');
  assert.ok(!/\bspeak\s*\(/.test(stripBlock), 'no speak( call');
  assert.ok(!/\bcounter\b/.test(stripBlock), 'no counter');
});