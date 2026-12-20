import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const clip = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

test('the 700px clip-list rule shrinks the name column first and hides the times column', () => {
  const start = css.indexOf('@container (max-width: 700px)');
  assert.ok(start > -1, 'the container query exists');
  assert.equal((css.match(/@container \(max-width: 700px\)/g) || []).length, 1, 'the rule appears once');
  const rule = css.slice(start);
  assert.ok(rule.includes('minmax(120px,'), 'the name column minimum is 120px');
  assert.ok(rule.includes('.clip-row > span:nth-child(7) { display: none; }'), 'the times column is hidden');
  assert.ok(rule.includes('--clip-actions-w'), 'the Select all row shares the delete column variable');
  assert.ok(css.includes('.clip-list { display: flex;') && css.slice(css.indexOf('.clip-list { display: flex'), css.indexOf('}', css.indexOf('.clip-list { display: flex'))).includes('container-type: inline-size'), 'the list is the query container');
});

test('the row markup keeps the times span and the select button', () => {
  assert.ok(clip.includes('{formatTime(segment.start, rate)}'), 'the times value is rendered');
  assert.ok(clip.includes('className="clip-free"'), 'the free spacer is rendered');
  assert.ok(clip.includes("className={'clip-select'"), 'the select button is rendered');
});