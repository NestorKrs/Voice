import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('the mixer mix row is untouched under the lanes and the lanes area is the corral bar', () => {
  const css = read('src/App.css');
  const wrapAt = css.indexOf('.mixer-lanes-wrap {');
  assert.ok(wrapAt > -1, '.mixer-lanes-wrap rule exists');
  const wrap = css.slice(wrapAt, css.indexOf('}', wrapAt));
  assert.ok(wrap.includes('position: relative'), '.mixer-lanes-wrap is the corral bar containing block');

  const rowAt = css.indexOf('.mixer-mix-row {');
  assert.ok(rowAt > -1, '.mixer-mix-row rule exists');
  const row = css.slice(rowAt, css.indexOf('}', rowAt));
  assert.ok(!/position: absolute/.test(row), '.mixer-mix-row must be untouched and in flow under the lanes, not absolute');
  assert.ok(!/left: 0/.test(row) && !/right: 0/.test(row) && !/top: 0/.test(row) && !/bottom: 0/.test(row), '.mixer-mix-row must not be positioned over the lanes');
  assert.ok(!/height: 36px/.test(row), '.mixer-mix-row must not use the old 36px bar');
  assert.ok(!/height: var\(--mixer-mixbar-height\)/.test(row), '.mixer-mix-row must not use the old 36px variable');
  assert.ok(row.includes('margin-top: 8px'), '.mixer-mix-row must stay under the lanes with its normal 8px gap: ' + row.trim());

  const readoutAt = css.indexOf('.mixer-readout {');
  const readout = css.slice(readoutAt, css.indexOf('}', readoutAt));
  assert.ok(!/height: var\(--mixer-mixbar-height\)/.test(readout), '.mixer-readout must be back to auto height');
  const numAt = css.indexOf('.mixer-num {');
  const num = css.slice(numAt, css.indexOf('}', numAt));
  assert.ok(!/height: var\(--mixer-mixbar-height\)/.test(num), '.mixer-num must be back to auto height');
});