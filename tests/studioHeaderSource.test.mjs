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

test('both modes render the tab switch and place it in the centre column', () => {
  assert.equal((app.match(/className="studio-tabs"/g) || []).length, 2, 'expected one tab switch per mode');
  const tabs = rule('.studio-tabs');
  assert.ok(tabs.includes('grid-column: 2'), tabs);
  assert.ok(tabs.includes('justify-self: center'), tabs);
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

test('the right zone holds the portal target and closes with the mode Close in both modes', () => {
  const blocks = app.split('className="studio-head-actions"').slice(1);
  assert.equal(blocks.length, 3, 'expected actions zones for Mix, Clip Editor and tag-library-only');

  const mix = blocks[0];
  assert.ok(mix.includes('className="reader-head-slot"'), 'Mix zone lost the portal target');
  assert.ok(mix.includes('aria-label="Close mixer"'), 'Mix zone lost its Close');
  assert.ok(!mix.includes('Close tag library'), 'Mix zone gained a tag-library Close');

  const editor = blocks[1];
  assert.ok(editor.includes('aria-label="Close editor"'), 'editor zone lost its Close');
  const closeEditor = editor.lastIndexOf('aria-label="Close editor"');
  const libClose = editor.lastIndexOf('aria-label="Close tag library"');
  assert.ok(closeEditor > libClose, 'the mode Close must be the last control in the editor zone');
  assert.ok(editor.includes('className="reader-head-slot"'), 'editor zone lost the portal target');

  const libraryOnly = blocks[2];
  assert.ok(libraryOnly.includes('aria-label="Close tag library"'), 'tag-library-only zone lost its Close');
  assert.ok(!libraryOnly.includes('aria-label="Close editor"'), 'tag-library-only zone gained an editor Close');
});

test('no handler, ref or prop name from the old head disappeared', () => {
  for (const name of ['closeMixer', 'closeClipEditor', 'focusIfConnected', 'editorOpenerRef', 'setHeadSlot', 'openClipEditor', 'openMixer', 'setLibraryOpen', 'zipRunning', 'joinedRunning', 'editorScopes', 'noReadyReason']) {
    assert.ok(app.includes(name), `${name} disappeared from App.jsx`);
  }
  assert.ok(clipEditor.includes('headSlot'), 'ClipEditor no longer takes the head slot prop');
  assert.ok(mixerPanel.includes('headSlot'), 'MixerPanel no longer takes the head slot prop');
  assert.equal((app.match(/className="reader-head-slot"/g) || []).length, 2, 'expected one portal target per studio mode');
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