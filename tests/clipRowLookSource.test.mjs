import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => css.split('\n').map((l) => l.trim()).find((l) => l.startsWith(selector + ' {'));

test('the clip row is a flat list row with a thin bottom line and 44px height', () => {
  const row = rule('.clip-row');
  assert.ok(row, '.clip-row rule must exist');
  assert.ok(row.includes('height: 44px'), 'row height 44px');
  assert.ok(row.includes('padding: 0 8px'), 'row padding 0 8px');
  assert.ok(row.includes('background: transparent'), 'row background transparent');
  assert.ok(row.includes('border: 0'), 'row has no border box');
  assert.ok(row.includes('border-bottom: 1px solid var(--line, #262b32)'), 'row bottom line');
  assert.ok(row.includes('grid-template-columns: auto auto minmax(180px, min(420px, 40%, calc(100% - 505.188px))) minmax(0, 1fr) 28px 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-actions-w)'), 'the name column is 40% clamped, the duration column is 76px and the last track is the shared actions width');
  assert.ok(row.includes('gap: 12px'), 'row gap unchanged');
});

test('the selected and playing rows get the 2px left bar and the 8% accent wash, with no outline', () => {
  const selected = rule('.clip-row.selected');
  assert.ok(selected, '.clip-row.selected rule must exist');
  assert.ok(selected.includes('background: color-mix(in srgb, var(--accent, #4fa9a2) 8%, transparent)'), 'selected wash');
  assert.ok(selected.includes('box-shadow: inset 2px 0 0 var(--accent, #4fa9a2)'), 'selected 2px left bar');
  assert.ok(!selected.includes('outline'), 'selected has no outline');
  const playing = rule('.clip-row.playing');
  assert.ok(playing, '.clip-row.playing rule must exist');
  assert.ok(playing.includes('box-shadow: inset 2px 0 0 var(--accent, #4fa9a2)'), 'playing 2px left bar');
  assert.ok(playing.includes('background: color-mix(in srgb, var(--accent, #4fa9a2) 8%, transparent)'), 'playing wash');
  assert.ok(css.includes('.clip-row.playing .clip-name { color: var(--accent-strong, #6bd1c8); }'), 'playing name is accent-strong');
  assert.equal((css.match(/\.clip-row\.playing \{/g) || []).length, 1, 'one playing row rule');
});

test('the name input is borderless, UI-font and transparent until hover', () => {
  const name = rule('.clip-row .clip-name');
  assert.ok(name, '.clip-row .clip-name rule must exist');
  assert.ok(name.includes('background: transparent'), 'name background transparent');
  assert.ok(name.includes('border: 0'), 'name has no border');
  assert.ok(name.includes('font-family: var(--font-ui)'), 'name uses the UI font');
  assert.ok(name.includes('font-size: 13px'), 'name 13px');
  assert.ok(name.includes('color: var(--text, #e9e7e2)'), 'name colour');
  assert.ok(css.includes('.clip-row .clip-name::placeholder { color: var(--text-faint, #6a7078); }'), 'placeholder faint');
  assert.ok(css.includes('.clip-row .clip-name:hover { background: var(--bg-raised, #1c2025); }'), 'hover raised');
  assert.ok(css.includes('.clip-row .clip-name:focus { outline: none; box-shadow: none; }'), 'no focus ring');
  assert.ok(clipEditor.includes('className="clip-name"'), 'the input carries the clip-name class');
  assert.ok(clipEditor.includes('onFocus={(e) => e.target.select()}'), 'select-on-focus kept');
  assert.ok(clipEditor.includes('e.target.blur()'), 'Enter blur kept');
});

test('times and duration use mono 12px tabular-nums in text-dim', () => {
  const spans = rule('.clip-row > span');
  assert.ok(spans, '.clip-row > span rule must exist');
  assert.ok(spans.includes('font-family: var(--font-mono)'), 'mono font');
  assert.ok(spans.includes('font-size: 12px'), '12px');
  assert.ok(spans.includes('font-variant-numeric: tabular-nums'), 'tabular nums');
  assert.ok(spans.includes('color: var(--text-dim, #a0a5ac)'), 'text-dim colour');
});

test('row icon buttons are ghost 28px with 16px icons and a hover wash; the trash waits for hover', () => {
  const buttons = rule('.clip-row .icon-btn');
  assert.ok(buttons, '.clip-row .icon-btn rule must exist');
  assert.ok(buttons.includes('width: 28px') && buttons.includes('height: 28px'), '28px square');
  assert.ok(buttons.includes('background: transparent'), 'ghost background');
  assert.ok(buttons.includes('border: 0'), 'no border');
  assert.ok(css.includes('.clip-row .icon-btn svg { width: 16px; height: 16px; }'), '16px icon');
  assert.ok(css.includes('.clip-row .icon-btn:hover:not(:disabled) { background: var(--bg-hover, #252a31); }'), 'hover wash');
  assert.ok(css.includes('.clip-delete { opacity: 0;'), 'trash hidden until hover');
  assert.ok(css.includes('.clip-row:hover .clip-delete, .clip-row:focus-within .clip-delete { opacity: 1; }'), 'hover reveals the trash');
});

test('the select row and the pinned footer use 12px text-dim with the footer pinned at the bottom', () => {
  const select = rule('.clip-select-all');
  assert.ok(select, '.clip-select-all rule must exist');
  assert.ok(select.includes('font-size: 12px'), 'select row 12px');
  assert.ok(select.includes('color: var(--text-dim, #a0a5ac)'), 'select row text-dim');
  assert.ok(select.includes('margin: 0 0 8px'), 'select row margin-bottom 8px');
  const footer = rule('.clip-now');
  assert.ok(footer, '.clip-now rule must exist');
  assert.ok(footer.includes('font-size: 12px'), 'footer 12px');
  assert.ok(footer.includes('color: var(--text-dim, #a0a5ac)'), 'footer text-dim');
  assert.ok(footer.includes('padding: 12px'), 'footer 12px padding');
  assert.ok(footer.includes('border-top: 1px solid var(--line, #262b32)'), 'footer top border');
  assert.ok(footer.includes('position: sticky; bottom: 0'), 'footer pinned to the bottom');
});

test('reorder and drop-target rows get the stronger accent wash and keep 10px radius', () => {
  const reorder = css.split('\n').map((l) => l.trim()).find((l) => l.startsWith('.clip-row.reordering') && l.includes('{'));
  assert.ok(reorder, 'the reorder rule line must exist');
  assert.ok(reorder.includes('color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent)'), 'reorder is the 30% wash');
  assert.ok(reorder.includes('inset 3px 0 0 var(--accent, #4fa9a2)'), 'reorder has the 3px left bar');
  assert.ok(reorder.includes('border-radius: 10px'), 'reorder keeps the 10px radius');
  const drop = css.split('\n').map((l) => l.trim()).find((l) => l.startsWith('.clip-row.drop-target') && l.includes('{'));
  assert.ok(drop, 'the drop-target rule line must exist');
  assert.ok(drop.includes('color-mix(in srgb, var(--accent, #4fa9a2) 20%, transparent)'), 'drop target is the 20% wash');
  assert.ok(drop.includes('border-radius: 10px'), 'drop target keeps the 10px radius');
});