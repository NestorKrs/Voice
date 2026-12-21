import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the library renders through the parent mount window and animates closed', () => {
  assert.ok(panel.includes('{libraryRendered && ('), 'library renders while the parent keeps it mounted for the exit');
  assert.ok(!panel.includes('is-collapsed'), 'no collapsed render path');
  assert.ok(!lib.includes('if (!open) return null;'), 'the drawer stays mounted so it can slide out');
  assert.ok(lib.includes('aria-hidden={!open}'), 'closed drawer is hidden from assistive tech');
  assert.ok(lib.includes("is-open'"), 'open drawer gets the is-open class');
});

test('the drawer is a bottom sheet that slides up from the panel bottom', () => {
  const at = css.indexOf('.audio-library {');
  assert.ok(at > -1, 'drawer rule exists');
  const block = css.slice(at, css.indexOf('}', at));
  assert.ok(block.includes('position: absolute'), 'drawer is position absolute');
  assert.ok(block.includes('left: 50%'), 'drawer is horizontally centered');
  assert.ok(block.includes('bottom: 0'), 'drawer sits on the panel bottom');
  assert.ok(block.includes('translate(-50%, 100%)'), 'drawer starts hidden below the bottom');
  assert.ok(block.includes('max-height: min(320px, 60%)'), 'drawer max-height min');
  assert.ok(block.includes('width: min(420px, 92%)'), 'drawer width min');
  assert.ok(block.includes('border-radius: var(--radius-sm'), 'drawer is only slightly rounded');
  const open = css.indexOf('.audio-library.is-open {');
  assert.ok(open > -1, 'open rule exists');
  const openBlock = css.slice(open, css.indexOf('}', open));
  assert.ok(openBlock.includes('translate(-50%, 0)'), 'open rule slides up');
});

test('no grid-template or grid-column rule mentions the library', () => {
  const lines = css.split('\n');
  let found = false;
  for (const line of lines) {
    if (line.includes('audio-library') && (line.includes('grid-template') || line.includes('grid-column'))) {
      found = true;
      break;
    }
  }
  assert.ok(!found, 'no grid rule places the library');
});

test('the saved state writes only sort and the read ignores open', () => {
  assert.ok(lib.includes("writePrefs({ sort: next })"), 'library writes sort only');
  assert.ok(!lib.includes("writePrefs({ open, sort: next })"), 'library does not write open');
  assert.ok(!panel.includes("prefs.open = libraryOpen"), 'panel does not write open to storage');
  assert.ok(lib.includes("readPrefs().sort || 'Name'"), 'library read ignores open');
  assert.ok(panel.includes('useState(false)'), 'library open starts false');
});

test('Escape handler inside the drawer stops propagation', () => {
  assert.ok(lib.includes('onKeyDown'), 'drawer has keydown handler');
  assert.ok(lib.includes('preventDefault'), 'drawer keydown prevents default');
  assert.ok(lib.includes('stopPropagation'), 'drawer keydown stops propagation');
});

test('the two chevron buttons are gone', () => {
  assert.ok(!lib.includes('chevronIcon'), 'chevron icon constant removed');
  assert.ok(!lib.includes('lib-collapse'), 'collapse button class removed');
});

test('"Recent folders" and "Hide library" titles exist once', () => {
  const recentCount = (lib.match(/title="Recent folders"/g) || []).length;
  assert.equal(recentCount, 1, 'Recent folders title exists once');
  const hideCount = (lib.match(/title="Hide library"/g) || []).length;
  assert.equal(hideCount, 1, 'Hide library title exists once');
});

test('the timecode rule has nowrap', () => {
  const at = css.indexOf('.edit-timecode {');
  assert.ok(at > -1, 'timecode rule exists');
  const block = css.slice(at, css.indexOf('}', at));
  assert.ok(block.includes('white-space: nowrap'), 'timecode has nowrap');
  assert.ok(block.includes('min-width: max-content'), 'timecode has min-width max-content');
});
