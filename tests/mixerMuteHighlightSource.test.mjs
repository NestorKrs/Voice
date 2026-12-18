import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the muted selector shares the highlighted player button rule', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-track-controls .icon-btn.play-active'));
  assert.ok(rule, 'the muted selector must exist');
  assert.ok(rule.includes('.playerbar button.play-active'), 'it must be in the same rule as the highlighted player button');
  assert.ok(rule.includes('background: var(--accent-fill)'), 'the rule must keep the accent-filled background');
});

test('the muted selector block adds no new colour literal', () => {
  const at = css.indexOf('.mixer-track-controls .icon-btn.play-active');
  const block = css.slice(at, css.indexOf('}', at) + 1);
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(block), 'no hex colour may appear in the block');
  assert.ok(!block.includes('rgb('), 'no rgb colour may appear in the block');
});