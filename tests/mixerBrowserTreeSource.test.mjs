import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: on the old panel there was no role="tree", no setDragImage,
// no dragend clearing dragRef, no chevron rotation and no full-height list,
// so every structural assertion below fails there. If the filter hint, empty
// line, change button or bottom hint were duplicated, the count checks fail.

const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const count = (s, needle) => s.split(needle).length - 1;

test('tree helpers imported and used', () => {
  assert.ok(browser.includes("from './mixBrowseTree.js'"), 'imports mixBrowseTree');
  for (const fn of ['flattenRows', 'keyAction', 'toggleExpanded', 'nodeId']) {
    assert.ok(browser.includes(fn + '(') || browser.includes(fn + '{') || browser.includes(', ' + fn + ','), fn + ' used');
    assert.ok(count(browser, fn) >= 2, fn + ' appears at import and use');
  }
});

test('tree roles and aria exist', () => {
  assert.ok(browser.includes('role="tree"'), 'tree role');
  assert.ok(browser.includes('role="treeitem"'), 'treeitem role');
  assert.ok(browser.includes('aria-level'), 'aria-level');
  assert.ok(browser.includes('aria-expanded'), 'aria-expanded');
  assert.ok(browser.includes('aria-label="Folder tree"'), 'tree label');
});

test('exact lines appear once each', () => {
  for (const s of [
    'Open a folder with your music and sound effects.',
    'Change folder',
    'Drag a file onto SFX or MUSIC.',
    'Filter searches opened folders only.',
  ]) {
    assert.equal(count(browser, s), 1, s);
  }
  assert.ok(browser.includes('This browser cannot open folders. Use Brave or Chrome.'), 'disabled title');
});

test('drag ghost and dragend reset; directories not draggable', () => {
  assert.ok(browser.includes('setDragImage'), 'setDragImage called');
  assert.ok(browser.includes("setData('application/x-voice-browser'"), 'custom type set');
  assert.ok(browser.includes('dragRef.current = null'), 'dragend clears dragRef');
  assert.ok(browser.includes("draggable={row.kind === 'file'}"), 'draggable only for files');
});

test('panel stays read-only with no speech', () => {
  assert.ok(!browser.includes('createWritable'), 'no createWritable');
  assert.ok(!browser.includes('fetch('), 'no fetch');
  assert.ok(!browser.includes('requestSpeech'), 'no requestSpeech');
  assert.ok(!browser.includes('speak('), 'no speak');
  assert.ok(!browser.includes('counter'), 'no counter');
});

test('ghost CSS exists with no colour literal in browser block', () => {
  assert.ok(css.includes('.mixer-browser-ghost'), 'ghost class');
  assert.ok(css.includes('width: 280px'), '280px panel');
  assert.ok(css.includes('align-items: stretch'), 'body stretch');
  const at = css.indexOf('.mixer-browser {');
  const block = css.slice(at, css.indexOf('.mixer-lanes-wrap', at));
  assert.ok(!block.includes('#'), 'no # in browser CSS block');
});

test('MixerPanel keeps browserOpen in draw deps and click-outside effect', () => {
  assert.ok(panel.includes('dragOffset, mixView, browserOpen]'), 'music draw deps');
  assert.ok(panel.includes('mixSamples, redraw, browserOpen]'), 'sfx draw deps');
  assert.ok(panel.includes('[browserOpen]'), 'click-outside effect dep');
  // Now 3: music draw, sfx draw, click-outside effect
  assert.equal(count(panel, 'browserOpen]'), 3, 'three draw/effect dep mentions');
});
