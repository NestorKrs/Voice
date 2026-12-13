import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('the range lane area is positioned against .mixer-lanes-wrap so the last lane bottom stops it', () => {
  const css = read('src/App.css');
  const wrapAt = css.indexOf('.mixer-lanes-wrap {');
  assert.ok(wrapAt > -1, '.mixer-lanes-wrap rule exists');
  const wrap = css.slice(wrapAt, css.indexOf('}', wrapAt));
  assert.ok(wrap.includes('position: relative'), '.mixer-lanes-wrap must be the range area containing block');

  const panel = read('src/MixerPanel.jsx');
  const wrapMarkupAt = panel.indexOf('className="mixer-lanes-wrap"');
  assert.ok(wrapMarkupAt > -1, '.mixer-lanes-wrap markup exists');
  const areaAt = panel.indexOf('className="mixer-range-area"');
  assert.ok(areaAt > wrapMarkupAt, '.mixer-range-area must be inside .mixer-lanes-wrap');
});