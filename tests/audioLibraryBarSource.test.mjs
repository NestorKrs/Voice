import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const block = (selector) => {
  const at = css.indexOf('\n' + selector + ' {');
  assert.ok(at > -1, selector + ' rule exists');
  return css.slice(at, css.indexOf('}', at));
};

test('the wrapper is fixed, full width and flush against the statusbar', () => {
  const wrapper = block('.mixer-library');
  assert.ok(wrapper.includes('position: absolute'), 'out of flow, so the Mixer layout cannot shift');
  assert.ok(wrapper.includes('left: 0'), 'left edge at 0');
  assert.ok(wrapper.includes('right: 0'), 'right edge at 0');
  assert.ok(wrapper.includes('bottom: 0'), 'bottom edge at the statusbar top');
  assert.ok(wrapper.includes('z-index: 70'), 'above the lanes');
  assert.ok(wrapper.includes('flex-direction: column'), 'panel above bar');
  assert.ok(wrapper.includes('background: var(--bg-panel, #15181c)'), 'app colours');
  assert.ok(!wrapper.includes('border-radius'), 'no corner radius');
  assert.ok(!wrapper.includes('box-shadow'), 'no shadow');
});

test('the panel slides up with a 0fr/1fr grid and clips while sliding', () => {
  const body = block('.lib-body');
  assert.ok(body.includes('display: grid'), 'grid wrapper');
  assert.ok(body.includes('grid-template-rows: 0fr'), 'closed is 0fr');
  assert.ok(body.includes('transition: grid-template-rows 220ms'), '220ms slide');
  assert.ok(body.includes('overflow: hidden'), 'clips while sliding');
  assert.ok(block('.lib-body-inner').includes('min-height: 0'), 'the child can shrink to zero');
  assert.ok(block('.lib-body.is-open').includes('grid-template-rows: 1fr'), 'open is 1fr');
});

test('the list is exactly one row high and scrolls vertically', () => {
  const list = block('.lib-list');
  assert.ok(list.includes('height: 32px'), 'one row high');
  assert.ok(list.includes('overflow-y: auto'), 'vertical scroll');
  assert.ok(list.includes('overscroll-behavior: contain'), 'no scroll chaining');
  assert.equal((css.match(/\.lib-list \{/g) || []).length, 1, 'one list rule');
});

test('the wheel listener is non-passive, prevents default and scrolls one row per notch', () => {
  assert.ok(lib.includes("addEventListener('wheel', onWheel, { passive: false })"), 'non-passive wheel listener on the list');
  assert.ok(lib.includes('event.preventDefault()'), 'wheel prevents page scroll');
  assert.ok(lib.includes('Math.min(list.scrollTop + ROW_HEIGHT, maxScroll)'), 'scrolls one row down');
  assert.ok(lib.includes('Math.max(list.scrollTop - ROW_HEIGHT, 0)'), 'scrolls one row up and clamps');
  assert.ok(lib.includes('list.scrollHeight - list.clientHeight'), 'clamps to first and last file');
});

test('arrow keys move the selection and keep that row visible', () => {
  assert.ok(lib.includes("event.key === 'ArrowDown'"), 'arrow down moves selection');
  assert.ok(lib.includes("event.key === 'ArrowUp'"), 'arrow up moves selection');
  assert.ok(lib.includes('list.scrollTop = selectedIndex * ROW_HEIGHT'), 'selected row is scrolled into view');
});

test('changing filter or sort shows the first result', () => {
  assert.ok(lib.includes('buildLibraryView({ entries, filter: next, sort }).rows'), 'filter reselects the first row');
  assert.ok(lib.includes('buildLibraryView({ entries, filter, sort: next }).rows'), 'sort reselects the first row');
});

test('the list grows to auto height for empty and permission messages', () => {
  assert.ok(lib.includes("view.rows.length ? undefined : 'auto'"), 'empty list is not clamped to one row');
});

test('the bar is 28px, app-coloured and holds the controls', () => {
  const bar = block('.lib-bar');
  assert.ok(bar.includes('height: 28px'), '28px high');
  assert.ok(bar.includes('box-sizing: border-box'), 'no layout shift from padding');
  assert.ok(bar.includes('border-top: 1px'), 'a top rule marks the bar');
  assert.ok(bar.includes('background: var(--bg-app, #0e1013)'), 'app colours');
  const main = block('.lib-bar-main');
  assert.ok(main.includes('height: 100%'), 'the main part fills the bar');
  assert.ok(main.includes('cursor: pointer'), 'clickable');
  const filter = block('.lib-filter');
  assert.ok(filter.includes('flex: 1 1 auto'), 'the filter takes the spare width');
  assert.ok(filter.includes('height: 22px'), '22px high');
  const sort = block('.lib-sort');
  assert.ok(sort.includes('width: 96px'), '96px sort');
  assert.equal((css.match(/\.lib-bar \{/g) || []).length, 1, 'one bar rule');
});

test('rows are 32px with a 24px play button, a 120x22 waveform and a 48px duration column', () => {
  const row = block('.lib-row');
  assert.ok(row.includes('height: 32px'), '32px high');
  assert.ok(row.includes('padding: 0 12px'), 'horizontal padding');
  assert.ok(row.includes('gap: 10px'), 'consistent gap');
  assert.ok(row.includes('border-bottom: 1px solid'), 'separator');
  assert.ok(row.includes('position: relative'), 'the selected bar is positioned');
  assert.ok(block('.lib-play').includes('width: 24px'), 'play button 24px');
  assert.ok(block('.lib-wave').includes('width: 120px'), 'waveform 120px');
  assert.ok(block('.lib-wave').includes('height: 22px'), 'waveform 22px');
  const name = block('.lib-name');
  assert.ok(name.includes('font-size: 13px'), '13px name');
  assert.ok(name.includes('min-width: 0'), 'the name can shrink');
  assert.ok(name.includes('text-overflow: ellipsis'), 'ellipsis only on overflow');
  const dur = block('.lib-dur');
  assert.ok(dur.includes('min-width: 48px'), '48px duration column');
  assert.ok(dur.includes('text-align: right'), 'duration right aligned');
  assert.ok(block('.lib-actions').includes('display: inline-flex'), 'actions are a flex row');
  assert.ok(block('.lib-add').includes('width: 24px'), 'add buttons 24px');
});

test('the selected row uses a 2px accent bar and a tint, never a shadow or opacity', () => {
  const selected = block('.lib-row.is-selected');
  assert.ok(selected.includes('color-mix(in srgb, var(--accent'), 'tint from the accent');
  const pseudo = css.slice(css.indexOf('.lib-row.is-selected::before'));
  const rule = pseudo.slice(0, pseudo.indexOf('}'));
  assert.ok(rule.includes('width: 2px'), '2px left bar');
  assert.ok(rule.includes('background: var(--accent'), 'accent bar');
  assert.ok(!rule.includes('box-shadow') && !rule.includes('opacity'), 'no shadow or opacity');
  const preview = block('.lib-row.is-previewing .lib-name');
  assert.ok(preview.includes('color: var(--accent-strong'), 'previewing name is the accent');
});

test('no animation, opacity, transform or shadow anywhere in the library rules', () => {
  const start = css.indexOf('.mixer-library {');
  const end = css.indexOf('.mixer-lanes-block {');
  const region = css.slice(start, end);
  assert.ok(!/opacity/.test(region), 'no opacity in the library CSS');
  assert.ok(!/box-shadow/.test(region), 'no box-shadow in the library CSS');
  assert.ok(!region.includes('@keyframes'), 'no keyframes in the library CSS');
  for (const line of region.split('\n')) {
    assert.ok(!/transform\s*:/.test(line) || /text-transform/.test(line), 'no transform: ' + line.trim());
  }
});

test('the markup renders the bar, the body above it, and inert rows while closed', () => {
  assert.ok(lib.includes("className={'lib-body' + (open ? ' is-open' : '')}"), 'open class on the body');
  assert.ok(lib.includes('aria-hidden={!open}'), 'closed list hidden from assistive tech');
  assert.ok(lib.includes("inert={open ? undefined : ''}"), 'closed list inert');
  assert.ok(lib.includes('aria-expanded={open}'), 'the bar reports expanded');
  assert.ok(lib.includes('aria-controls="lib-list"'), 'the bar controls the list');
  assert.ok(lib.includes('aria-label="Audio library"'), 'the bar has the label');
  assert.ok(lib.includes('onClick={() => onTogglePreview()}'), 'one click toggles the preview');
  assert.ok(!lib.includes('onDoubleClick'), 'no double-click handler');
  assert.ok(lib.includes('onMouseDown'), 'a press selects the row');
  assert.ok(lib.includes('title="Add as sound effect"'), 'add SFX title');
  assert.ok(lib.includes('title="Add as music"'), 'add music title');
  assert.ok(lib.includes('title="Change folder"'), 'change folder title');
  assert.ok(lib.includes('title="Recent folders"'), 'recent folders title');
  assert.ok(lib.includes("aria-label={open ? 'Hide audio library' : 'Show audio library'}"), 'chevron reports the action');
  assert.ok(lib.includes('className="lib-list" id="lib-list"'), 'the list id matches aria-controls');
  assert.ok(lib.includes('Filter files'), 'filter placeholder');
  assert.ok(lib.includes('Sort files'), 'sort label');
});

test('the panel keeps the F shortcut and the Escape-to-close behaviour', () => {
  assert.ok(panel.includes("event.key === 'f' || event.key === 'F'"), 'F toggles the library');
  assert.ok(panel.includes('setLibraryOpen'), 'F changes the open state');
  assert.ok(lib.includes("event.key === 'Escape'"), 'Escape closes the library');
  assert.ok(lib.includes('stopPropagation'), 'Escape stops propagation');
  assert.ok(lib.includes('focusBar'), 'closing returns focus to the bar');
});

test('the library is not a grid or flex item of the Mixer layout', () => {
  assert.ok(panel.includes('mixer-library' + "' + (libraryOpen ? ' is-open' : '')"), 'the panel wraps it in the fixed bar');
  assert.equal((css.match(/\.mixer-library \{/g) || []).length, 1, 'one wrapper rule');
  assert.ok(!panel.includes('mixer-library-layer'), 'the old layer is gone');
  assert.ok(!css.includes('.mixer-library-layer'), 'no old layer CSS');
});