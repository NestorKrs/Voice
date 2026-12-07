import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

test('mixer-open makes the columns a single full-width column', () => {
  const rule = css.split('\n').find((l) => l.includes('.columns:has(.reader-panel.mixer-open)') && l.includes('grid-template-columns: 1fr'));
  assert.ok(rule, 'expected a .columns:has(.reader-panel.mixer-open) grid-template-columns rule');
  assert.match(rule, /grid-template-columns:\s*1fr\s*!important/);
});

test('mixer-open hides the Text panel and the column handles', () => {
  const rule = css.split('\n').find((l) => l.includes('.columns:has(.reader-panel.mixer-open)') && l.includes('display: none'));
  assert.ok(rule, 'expected a mixer-open rule that hides siblings');
  assert.match(rule, /> \.text-panel/);
  assert.match(rule, /> \.col-handle/);
});

test('the note strip is not rendered while the Mixer is open', () => {
  const line = app.split('\n').find((l) => l.includes('jobError || (noteState'));
  assert.ok(line, 'expected the note strip condition line');
  assert.match(line, /&& !mixerOpen/);
});

test('the player bar lock names the Mixer', () => {
  assert.ok(app.includes('Close the Mixer first.'), 'expected the player bar Mixer title');
  const locked = app.split('\n').filter((l) => l.includes('playerControls') || l.includes('volumeControl'));
  assert.ok(locked.some((l) => l.includes('editorOpen || mixerOpen')), 'expected playerControls/volumeControl gated on mixerOpen');
});

test('the Space handler returns while the Mixer is open', () => {
  const start = app.indexOf('spaceRef.current = (event, type) => {');
  assert.ok(start >= 0, 'expected the Space handler');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.match(body, /if \(editorOpen \|\| mixerOpen\) return;/);
});

test('the scoped mixer-open rule spans every column', () => {
  const start = css.indexOf('.columns:has(.reader-panel.mixer-open) > .reader-panel,');
  assert.ok(start > -1, 'expected the scoped mixer-open reader rule');
  const rule = css.slice(start, css.indexOf('}', start));
  assert.match(rule, /grid-column:\s*1\s*\/\s*-1\s*!important/);
});

test('the clip editor two-thirds selector lists no longer name mixer-open', () => {
  const editorRules = css.split('\n').filter((l) => l.includes('grid-template-columns: minmax(0, 25fr) 12px minmax(0, 75fr)') || l.includes('grid-template-columns: minmax(0, 75fr) 12px minmax(0, 25fr)'));
  assert.ok(editorRules.length > 0, 'expected the clip editor width rules');
  for (const rule of editorRules) {
    assert.equal(rule.includes('mixer-open'), false, 'mixer-open must not be in a two-thirds rule: ' + rule);
  }
});