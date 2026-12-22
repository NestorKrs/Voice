import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => css.split('\n').find((l) => l.startsWith(selector + ' {')) || '';

test('the reader head is one grid with the 1fr auto 1fr template', () => {
  const head = rule('.studio-head');
  assert.ok(head, '.studio-head rule not found in App.css');
  assert.ok(head.includes('grid-template-columns: 1fr auto 1fr'), head);
});

test('one tab switch renders once and is centered in the top bar', () => {
  assert.equal((app.match(/className="studio-tabs"/g) || []).length, 1, 'expected one fixed tab switch, not one per mode');
  const tabs = rule('.studio-tabs');
  assert.ok(tabs.includes('position: absolute'), tabs);
  assert.ok(tabs.includes('left: 50%'), tabs);
  assert.ok(tabs.includes('transform: translate(-50%, -50%)'), tabs);
});

test('the tab switch is a 32px segmented control with the accent active state', () => {
  const tabs = rule('.studio-tabs');
  assert.ok(tabs.includes('height: 32px'), tabs);
  assert.ok(tabs.includes('border-radius: 8px'), tabs);
  assert.ok(tabs.includes('border: 1px solid var(--line)'), tabs);
  const active = rule('.studio-tab[aria-selected="true"]');
  assert.ok(active.includes('background: var(--accent-fill)'), active);
  assert.ok(active.includes('border-color: var(--accent)'), active);
  assert.ok(active.includes('color: var(--accent)'), active);
});

test('the right zone holds the portal target and the Tag library Close in both modes', () => {
  const blocks = app.split('className="studio-head-actions"').slice(1);
  assert.equal(blocks.length, 2, 'expected the fixed studio actions zone and the tag-library-only zone');

  const studio = blocks[0];
  assert.ok(studio.includes('className="reader-head-slot"'), 'studio zone lost the portal target');
  assert.ok(studio.includes('close-editor-btn'), 'studio zone carries the Tag library Close');
  assert.ok(studio.includes('aria-label="Close tag library"'), 'studio zone carries the Tag library Close label');
  assert.ok(!studio.includes("'Close editor'") && !studio.includes("'Close mixer'"), 'studio zone has no mode Close labels');

  const libraryOnly = blocks[1];
  assert.ok(libraryOnly.includes("aria-label={libraryOpen ? 'Close tag library' : 'Close models'}"), 'tag-library-only zone carries the Close label');
  assert.ok(libraryOnly.includes("'Close models'"), 'tag-library-only zone names the models Close');
  assert.ok(!libraryOnly.includes('Close editor'), 'tag-library-only zone gained an editor Close');
});

test('no handler, ref or prop name from the old head disappeared', () => {
  for (const name of ['closeMixer', 'closeClipEditor', 'focusIfConnected', 'editorOpenerRef', 'setHeadSlot', 'openClipEditor', 'openMixer', 'setLibraryOpen', 'zipRunning', 'joinedRunning', 'editorScopes', 'noReadyReason']) {
    assert.ok(app.includes(name), `${name} disappeared from App.jsx`);
  }
  assert.ok(clipEditor.includes('headSlot'), 'ClipEditor no longer takes the head slot prop');
  assert.ok(mixerPanel.includes('headSlot'), 'MixerPanel no longer takes the head slot prop');
  assert.equal((app.match(/className="reader-head-slot"/g) || []).length, 1, 'expected one fixed portal target');
});

test('the phone block still hides the tab switch and the text panel head', () => {
  const phone = css.slice(css.indexOf('@media (max-width: 768px)'));
  assert.ok(phone.includes('.studio-tabs { display: none; }'), 'phone block no longer hides the tab switch');
  assert.ok(phone.includes('.text-panel .panel-head { display: none; }'), 'phone block no longer hides the text panel head');
  assert.ok(phone.includes('.columns { display: flex; flex-direction: column;'), 'phone block column layout changed');
});

test('the left zone truncates and the right zone keeps nowrap', () => {
  const titles = rule('.studio-head-left > .reader-head-titles');
  assert.ok(titles.includes('overflow: hidden'), titles);
  const line = rule('.studio-head-left > .reader-head-line');
  assert.ok(line.includes('text-overflow: ellipsis'), line);
  const actions = rule('.studio-head > .studio-head-actions');
  assert.ok(actions.includes('white-space: nowrap'), actions);
  assert.ok(actions.includes('justify-content: flex-end'), actions);
});