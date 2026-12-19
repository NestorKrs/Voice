import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/App.jsx');
const statusBar = read('../src/StatusBar.jsx');
const playerBar = read('../src/PlayerBar.jsx');
const css = read('../src/App.css');
const theme = read('../src/theme.css');

const ruleBodies = (text, selector) => {
  const out = [];
  let at = text.indexOf(selector);
  while (at !== -1) {
    const end = text.indexOf('}', at);
    if (end === -1) break;
    out.push(text.slice(at, end + 1));
    at = text.indexOf(selector, at + 1);
  }
  return out;
};

test('eventLevel is imported and used by the status bar and the notice', () => {
  assert.match(statusBar, /import\s*\{\s*eventLevel\s*\}\s*from\s*'\.\/eventLevel\.js';/);
  assert.ok((statusBar.match(/eventLevel\(/g) || []).length >= 2, 'StatusBar must call eventLevel for the line and the log');
  assert.match(playerBar, /import\s*\{\s*eventLevel\s*\}\s*from\s*'\.\/eventLevel\.js';/);
  assert.ok(playerBar.includes('eventLevel(notice)'), 'PlayerBar must gate the notice with eventLevel(notice)');
  assert.equal(app.includes('statusbar'), false, 'App.jsx must still contain no status bar markup');
});

test('the safety focus rule exists exactly once', () => {
  const line = '*:focus, *:focus-visible { outline: none !important; }';
  assert.equal(css.split('\n').filter((l) => l.trim() === line).length, 1);
  assert.ok(css.includes('html { -webkit-tap-highlight-color: transparent; }'));
  assert.ok(css.includes('button:focus-visible { background-color: var(--bg-hover, #252a31); }'));
  assert.ok(css.includes('button::-moz-focus-inner, input::-moz-focus-inner { border: 0; }'));
});

test('removed focus selectors are gone', () => {
  [
    '.text-panel .text-read:focus-visible',
    '.chunk-seg:focus-visible',
    '.icon-btn:focus-visible',
    '.sel-speaker:focus-visible',
    '.chunk-row .icon-btn.chunk-download:focus-visible',
    '.drawer .switch input:focus-visible + .slider',
    '.drawer .segmented-text-button:focus-visible',
    '.pill-slider input[type="range"]:focus-visible',
    '.clip-select-all .switch input:focus-visible + .slider',
    '.clip-select:focus-visible',
    '.library-search:focus-visible',
  ].forEach((sel) => assert.equal(css.includes(sel), false, sel + ' must be gone'));
});

test('kept focus states carry no outline and no focus box-shadow', () => {
  ['.col-handle:focus-visible', '.provider-select:focus-visible'].forEach((sel) => {
    const bodies = ruleBodies(css, sel);
    assert.ok(bodies.length > 0, sel + ' must still exist as a rule');
    bodies.forEach((body) => {
      assert.ok(!/outline\s*:/.test(body), sel + ' still has an outline');
      assert.ok(!/box-shadow\s*:/.test(body), sel + ' still has a focus box-shadow');
    });
  });
});

test('the status bar keeps the log and colours only the error entries', () => {
  assert.ok(statusBar.includes('events[0]'), 'the collapsed line must read the latest event');
  assert.ok(!statusBar.includes("'ready'"), 'the collapsed line must not show a stale ready text');
  assert.ok(statusBar.includes("eventLevel(e) === 'error' ? 'event-error' : ''"), 'error log entries must be marked');
  assert.ok(css.includes('.eventlist .event-error { color: var(--fail, #e5484d); }'));
  assert.ok(theme.includes('option:focus-visible'), 'the dropdown option focus style is not a ring and stays');
});

test('the logEvent caller count includes the new Stop and Resume refusal logs', () => {
  assert.equal((app.match(/logEvent\(/g) || []).length, 135, 'the stop log and the refusal log are counted');
});