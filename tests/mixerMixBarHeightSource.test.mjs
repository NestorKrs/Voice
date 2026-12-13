import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('the mixer transport and mix row share one height with the main player bar', () => {
  const css = read('src/App.css');
  const panelAt = css.indexOf('.mixer-panel {');
  assert.ok(panelAt > -1, '.mixer-panel rule exists');
  const panel = css.slice(panelAt, css.indexOf('}', panelAt));
  assert.ok(panel.includes('--mixer-mixbar-height: 36px'), '.mixer-panel must define the mix bar height');

  for (const cls of ['.mixer-readout', '.mixer-mix-row', '.mixer-num']) {
    const at = css.indexOf(cls + ' {');
    assert.ok(at > -1, cls + ' rule exists');
    const rule = css.slice(at, css.indexOf('}', at));
    assert.ok(rule.includes('height: var(--mixer-mixbar-height)'), cls + ' must take the mix bar height');
  }

  const readoutAt = css.indexOf('.mixer-readout {');
  const readout = css.slice(readoutAt, css.indexOf('}', readoutAt));
  assert.ok(readout.includes('line-height: var(--mixer-mixbar-height)'), '.mixer-readout must center its text in the shared height');
});