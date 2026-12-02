import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');

function supportsBlock(source) {
  const start = source.indexOf('@supports (appearance: base-select)');
  assert.notEqual(start, -1, 'the open select state must be wrapped in @supports (appearance: base-select)');
  const open = source.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) { end = i; break; }
    }
  }
  assert.ok(end !== -1, 'the @supports (appearance: base-select) block must close');
  return source.slice(start, end + 1);
}

test('the open select state is one @supports (appearance: base-select) block with the app popup and option states', () => {
  const blocks = css.split('@supports (appearance: base-select)').length - 1;
  assert.equal(blocks, 1, 'the open select state must live in exactly one @supports (appearance: base-select) block');
  const block = supportsBlock(css);
  assert.ok(block.includes('::picker(select)'), 'the open popup is styled through ::picker(select)');
  assert.ok(block.includes('option:checked'), 'the chosen option is styled through option:checked');
  assert.ok(block.includes('option:hover'), 'the hovered option is styled through option:hover');
});

test('the open select state uses the app variables and no browser blue or highlight literal', () => {
  const block = supportsBlock(css);
  assert.ok(/var\(--/.test(block), 'the open select state uses the app variables');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(block), 'the open select state adds no hex colour');
  assert.ok(!/highlight/i.test(block), 'the open select state adds no highlight colour');
  assert.ok(!/-webkit-/.test(block), 'the open select state adds no -webkit- literal');
});
