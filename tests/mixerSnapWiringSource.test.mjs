import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the mixer-snapping CSS rule has an outline and no colour literal', () => {
  const match = css.match(/\.mixer-snapping \{([^}]*)\}/);
  assert.ok(match, 'a .mixer-snapping rule must exist');
  const rule = match[1];
  assert.ok(rule.includes('outline:'), 'snapping rule must set an outline');
  assert.ok(rule.includes('var(--accent)'), 'snapping outline must use the accent variable');
  assert.equal(rule.includes('#'), false, 'snapping rule must not contain a hex colour literal');
  assert.equal(rule.includes('rgb'), false, 'snapping rule must not contain an rgb colour literal');
});