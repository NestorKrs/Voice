import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

const rule = (selector) => {
  const at = css.indexOf(selector + ' {');
  assert.notEqual(at, -1, 'the rule exists: ' + selector);
  const start = at + selector.length + 2;
  const end = css.indexOf('}', start);
  assert.notEqual(end, -1, 'the rule closes: ' + selector);
  return css.slice(start, end);
};

test('the clip row gives the name a 40% column clamped to 180-420px and a free track before the right group', () => {
  const row = rule('.clip-row');
  assert.ok(
    row.includes('grid-template-columns: auto auto minmax(180px, min(420px, 40%, calc(100% - 505.188px))) minmax(0, 1fr) 28px 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-actions-w)'),
    'the row columns are grip, play, 40% name (180-420), free, download, push, times, 76px duration, select, shared actions width'
  );
  assert.ok(row.includes('minmax(180px, min(420px, 40%, calc(100% - 505.188px)))'), 'the name column is 40% with a 180px floor and a 420px ceiling');
  assert.equal((row.match(/minmax\(180px, min\(420px, 40%/g) || []).length, 1, 'exactly one name column');
  assert.ok(row.includes('minmax(0, 1fr) 28px 28px'), 'an empty free track sits between the name and the right group');
});

test('the duration cell never wraps and its grid column is 76px', () => {
  const duration = rule('.clip-row .clip-duration');
  assert.ok(duration.includes('white-space: nowrap'), 'the duration cell does not wrap');
  assert.ok(duration.includes('min-width: 76px'), 'the duration cell keeps a 76px minimum');
  assert.ok(duration.includes('text-align: right'), 'the duration cell is right aligned');
  assert.ok(clipEditor.includes('className="clip-duration"'), 'the row renders the duration class');
  assert.ok(rule('.clip-row').includes('22ch 76px'), 'the duration grid column is widened to 76px');
});

test('the dragged row gets a 30% wash and a 3px left bar; the drop target 20% and both keep 10px corners', () => {
  const reorder = rule('.clip-row.reordering');
  assert.ok(reorder.includes('color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent)'), 'the dragged row is a 30% accent wash');
  assert.ok(reorder.includes('inset 3px 0 0 var(--accent, #4fa9a2)'), 'the dragged row has a 3px left bar');
  assert.ok(reorder.includes('border-radius: 10px'), 'the dragged row keeps the 10px corners');
  const drop = rule('.clip-row.drop-target:not(.selected)');
  assert.ok(drop.includes('color-mix(in srgb, var(--accent, #4fa9a2) 20%, transparent)'), 'the drop target is a 20% accent wash');
  assert.ok(drop.includes('border-radius: 10px'), 'the drop target keeps the 10px corners');
  assert.equal(css.includes('.clip-row.reordering, .clip-row.drop-target:not(.selected)'), false, 'the old combined rule is gone');
  assert.ok(!css.includes('border: 1px solid var(--clip-row-hl)'), 'no old highlight border is left');
  assert.ok(!css.includes('var(--clip-row-hl)'), 'the old highlight variable is unused');
});

test('the Script slide has exactly one 220ms --script-w transition on .sliding with no overshoot curve', () => {
  const at = css.indexOf('.sliding { transition: --script-w 220ms');
  assert.notEqual(at, -1, 'the one 220ms script transition exists');
  const end = css.indexOf('}', at);
  const block = css.slice(at, end + 1);
  assert.equal((block.match(/--script-w\s*220ms/g) || []).length, 1, 'exactly one 220ms --script-w transition');
  assert.equal((block.match(/transition\s*:/g) || []).length, 1, 'the .sliding rule has one transition declaration');
  const curve = block.match(/cubic-bezier\(([^)]+)\)/);
  assert.ok(curve, 'the transition uses an eased curve');
  const values = curve[1].split(',').map((value) => Number(value));
  assert.ok(values.length === 4, 'a cubic-bezier has four values');
  assert.ok(values.every((value) => value >= 0 && value <= 1), 'no overshoot control point: every value is between 0 and 1');
  assert.equal((css.match(/transition:[^;]*--script-w/g) || []).length, 1, 'no other transition animates the Script track');
  assert.equal((css.match(/transition:[^;]*grid-template-columns/g) || []).length, 0, 'no transition animates the panel width');
});

test('no second transition or keyframe animates the Script panel width and resizing disables the slide', () => {
  assert.equal(css.includes('.columns > .panel { transition:'), false, 'the panel has no second transition');
  assert.ok(!css.includes('0.24s'), 'the old 0.24s slide is gone');
  assert.ok(!css.includes('translateX(-4px)'), 'the old 4px panel nudge is gone');
  assert.ok(!/@keyframes[^}]*grid-template-columns/s.test(css), 'no keyframe animates the panel width');
  assert.equal((css.match(/\.columns\.resizing \{ transition: none;/g) || []).length, 1, 'resizing a panel handle has no slide transition');
  const cursorAt = css.indexOf('.columns.resizing {');
  const cursorEnd = css.indexOf('}', cursorAt);
  assert.ok(!css.slice(cursorAt, cursorEnd).includes('transition'), 'the resize cursor rule itself carries no transition');
});