import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');
const playerBar = readFileSync(join(root, 'src/PlayerBar.jsx'), 'utf8');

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
  const line = app.split('\n').find((l) => l.includes("schedState.state === 'cancelled' || noteState"));
  assert.ok(line, 'expected the note strip condition line');
  assert.match(line, /!mixerOpen &&/);
});

test('the player bar Mixer titles are the new disabled reasons', () => {
  assert.ok(playerBar.includes('Not used in the Mixer.'), 'expected the previous/next Mixer title');
  assert.ok(app.includes('Speed is not used in the Mixer.') === false, 'the speed title must be gone');
  assert.ok(playerBar.includes('{(mixerOpen || editorOpen) ? null : ('), 'the speed slider must not render while the Mixer or the clip editor is open');
  assert.equal(app.includes('Close the Mixer first.'), true, 'the Start Reading reason must stay');
  assert.ok(playerBar.includes('{playerControls}'), 'playerControls render in the one bottom bar in every mode');
  assert.ok(playerBar.includes('{volumeControl}'), 'volumeControl renders in the one bottom bar in every mode');
  assert.equal(app.includes('{editorOpen ? null : playerControls}'), false, 'playerControls must not be gated on editorOpen');
  assert.equal(app.includes('{editorOpen ? null : volumeControl}'), false, 'volumeControl must not be gated on editorOpen');
});

test('the Space handler routes to the Mixer while it is open', () => {
  const start = app.indexOf('spaceRef.current = (event, type) => {');
  assert.ok(start >= 0, 'expected the Space handler');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.match(body, /mixerCtlRef\.current\?\.toggle\(\);/);
  assert.equal(/if \(editorOpen \|\| mixerOpen\) return;/.test(body), false, 'the old Space lock must be gone');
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