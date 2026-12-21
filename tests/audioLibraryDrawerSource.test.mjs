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

test('the library is a bar with a flush panel that slides up', () => {
  const at = css.indexOf('.mixer-library {');
  assert.ok(at > -1, 'wrapper rule exists');
  const wrapper = css.slice(at, css.indexOf('}', at));
  assert.ok(wrapper.includes('position: absolute'), 'wrapper is out of flow');
  assert.ok(wrapper.includes('left: 0'), 'wrapper spans the left edge');
  assert.ok(wrapper.includes('right: 0'), 'wrapper spans the right edge');
  assert.ok(wrapper.includes('bottom: 0'), 'wrapper bottom is the statusbar top');
  assert.ok(wrapper.includes('flex-direction: column'), 'panel sits above the bar');
  assert.ok(!wrapper.includes('border-radius'), 'wrapper has no corner radius');
  assert.ok(!wrapper.includes('box-shadow'), 'wrapper has no shadow');
  const body = css.slice(css.indexOf('.lib-body {'), css.indexOf('}', css.indexOf('.lib-body {')));
  assert.ok(body.includes('grid-template-rows: 0fr'), 'closed body is 0fr');
  assert.ok(body.includes('overflow: hidden'), 'the body clips while sliding');
  assert.ok(body.includes('transition: grid-template-rows 220ms'), 'the slide is 220ms');
  const open = css.indexOf('.lib-body.is-open {');
  assert.ok(open > -1, 'open rule exists');
  assert.ok(css.slice(open, css.indexOf('}', open)).includes('grid-template-rows: 1fr'), 'open body is 1fr');
  const list = css.slice(css.indexOf('.lib-list {'), css.indexOf('}', css.indexOf('.lib-list {')));
  assert.ok(list.includes('height: 32px'), 'the list is one row high');
  assert.ok(list.includes('overflow-y: auto'), 'the list scrolls vertically');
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
  assert.ok(lib.includes("String(readPrefs().sort || 'name').toLowerCase()"), 'library read normalizes a saved capitalized value and defaults to name');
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

test('"Recent folders" and the show/hide titles exist once', () => {
  const recentCount = (lib.match(/title="Recent folders"/g) || []).length;
  assert.equal(recentCount, 1, 'Recent folders title exists once');
  assert.equal((lib.match(/Hide audio library/g) || []).length, 1, 'Hide audio library title exists once');
  assert.equal((lib.match(/Show audio library/g) || []).length, 1, 'Show audio library title exists once');
});

test('the timecode rule has nowrap', () => {
  const at = css.indexOf('.edit-timecode {');
  assert.ok(at > -1, 'timecode rule exists');
  const block = css.slice(at, css.indexOf('}', at));
  assert.ok(block.includes('white-space: nowrap'), 'timecode has nowrap');
  assert.ok(block.includes('min-width: max-content'), 'timecode has min-width max-content');
});
