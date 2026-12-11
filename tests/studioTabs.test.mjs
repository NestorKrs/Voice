// studioTabs.test.mjs — pure module tests for src/studioTabs.js
// Task 2 of batch 20261211-1.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_TABS, studioTab, otherTab, tabState, studioDownload } from '../src/studioTabs.js';

test('STUDIO_TABS is the expected array', () => {
  assert.deepEqual(STUDIO_TABS, ['clips', 'mix']);
});

test('studioTab returns clips when only editorOpen', () => {
  assert.equal(studioTab({ editorOpen: true, mixerOpen: false }), 'clips');
  assert.equal(studioTab({ editorOpen: true, mixerOpen: true }), null);
  assert.equal(studioTab({ editorOpen: false, mixerOpen: false }), null);
});

test('studioTab returns mix when only mixerOpen', () => {
  assert.equal(studioTab({ editorOpen: false, mixerOpen: true }), 'mix');
});

test('studioTab returns null when both or neither', () => {
  assert.equal(studioTab({ editorOpen: true, mixerOpen: true }), null);
  assert.equal(studioTab({ editorOpen: false, mixerOpen: false }), null);
});

test('otherTab returns the other id', () => {
  assert.equal(otherTab('clips'), 'mix');
  assert.equal(otherTab('mix'), 'clips');
  assert.equal(otherTab('unknown'), null);
  assert.equal(otherTab(null), null);
});

test('tabState active tab: selected true, disabled false, title empty', () => {
  const r = tabState({ tab: 'clips', active: 'clips', clipsReason: 'some reason', mixReason: '' });
  assert.deepEqual(r, { selected: true, disabled: false, title: '' });
  const r2 = tabState({ tab: 'mix', active: 'mix', clipsReason: '', mixReason: 'some reason' });
  assert.deepEqual(r2, { selected: true, disabled: false, title: '' });
});

test('tabState other tab disabled when reason non-empty', () => {
  const r = tabState({ tab: 'mix', active: 'clips', clipsReason: '', mixReason: 'Stop playback first.' });
  assert.deepEqual(r, { selected: false, disabled: true, title: 'Stop playback first.' });
  const r2 = tabState({ tab: 'clips', active: 'mix', clipsReason: 'No clips ready.', mixReason: '' });
  assert.deepEqual(r2, { selected: false, disabled: true, title: 'No clips ready.' });
});

test('tabState other tab enabled when reason empty', () => {
  const r = tabState({ tab: 'mix', active: 'clips', clipsReason: '', mixReason: '' });
  assert.deepEqual(r, { selected: false, disabled: false, title: '' });
});

test('tabState unknown tab returns not selected, disabled false, title empty', () => {
  const r = tabState({ tab: 'unknown', active: 'clips', clipsReason: '', mixReason: '' });
  assert.deepEqual(r, { selected: false, disabled: false, title: '' });
});

test('studioDownload clips tab: disabled with clipsReason', () => {
  const r = studioDownload({ tab: 'clips', clipsReason: 'No clips ready.', mixReason: '', selectedCount: 0, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: true, title: 'No clips ready.' });
});

test('studioDownload clips tab: enabled, selectedCount > 0', () => {
  const r = studioDownload({ tab: 'clips', clipsReason: '', mixReason: '', selectedCount: 3, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: false, title: 'Download the selected clips' });
});

test('studioDownload clips tab: enabled, selectedCount === 0', () => {
  const r = studioDownload({ tab: 'clips', clipsReason: '', mixReason: '', selectedCount: 0, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: false, title: 'Download all clips' });
});

test('studioDownload mix tab: disabled with mixReason', () => {
  const r = studioDownload({ tab: 'mix', clipsReason: '', mixReason: 'Load a voice first.', selectedCount: 0, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: true, title: 'Load a voice first.' });
});

test('studioDownload mix tab: enabled, format mp3', () => {
  const r = studioDownload({ tab: 'mix', clipsReason: '', mixReason: '', selectedCount: 0, format: 'mp3' });
  assert.deepEqual(r, { label: 'Download', disabled: false, title: 'Download the mix as MP3' });
});

test('studioDownload mix tab: enabled, format wav', () => {
  const r = studioDownload({ tab: 'mix', clipsReason: '', mixReason: '', selectedCount: 0, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: false, title: 'Download the mix as WAV' });
});

test('studioDownload mix tab: non-mp3 format counts as wav', () => {
  const r = studioDownload({ tab: 'mix', clipsReason: '', mixReason: '', selectedCount: 0, format: 'ogg' });
  assert.deepEqual(r, { label: 'Download', disabled: false, title: 'Download the mix as WAV' });
});

test('studioDownload unknown tab: disabled with generic title', () => {
  const r = studioDownload({ tab: 'unknown', clipsReason: '', mixReason: '', selectedCount: 0, format: 'wav' });
  assert.deepEqual(r, { label: 'Download', disabled: true, title: 'Open the Clips or Mix tab first.' });
});

test('inputs unchanged after calls', () => {
  const args = { tab: 'clips', clipsReason: 'reason', mixReason: '', selectedCount: 1, format: 'mp3' };
  const argsCopy = { ...args };
  studioDownload(args);
  assert.deepEqual(args, argsCopy);
  const args2 = { tab: 'clips', active: 'mix', clipsReason: 'r1', mixReason: 'r2' };
  const args2Copy = { ...args2 };
  tabState(args2);
  assert.deepEqual(args2, args2Copy);
});

test('every branch can fail — smoke checks', () => {
  // These assertions are designed to fail if logic changes unexpectedly
  assert.equal(studioTab({ editorOpen: true, mixerOpen: false }), 'clips');
  assert.equal(studioTab({ editorOpen: false, mixerOpen: true }), 'mix');
  assert.equal(otherTab('clips'), 'mix');
  assert.equal(otherTab('mix'), 'clips');
  assert.equal(tabState({ tab: 'clips', active: 'clips', clipsReason: '', mixReason: '' }).selected, true);
  assert.equal(tabState({ tab: 'mix', active: 'clips', clipsReason: '', mixReason: 'reason' }).disabled, true);
  assert.equal(studioDownload({ tab: 'clips', clipsReason: '', mixReason: '', selectedCount: 0, format: 'wav' }).title, 'Download all clips');
  assert.equal(studioDownload({ tab: 'mix', clipsReason: '', mixReason: '', selectedCount: 0, format: 'mp3' }).title, 'Download the mix as MP3');
  assert.equal(studioDownload({ tab: 'unknown', clipsReason: '', mixReason: '', selectedCount: 0, format: 'wav' }).disabled, true);
});