import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tagsFor } from '../src/libraryModel.js';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');

const MANIFEST = {
  groups: [],
  tags: [
    { id: 'zebra', category: 'tone', tag: 'Zebra', sentence: 's', files: { nadine: 'zebra.mp3' }, durationMs: {} },
    { id: 'alpha', category: 'tone', tag: 'alpha', sentence: 's', files: { nadine: 'alpha.mp3' }, durationMs: {} },
    { id: 'Mike', category: 'tone', tag: 'Mike', sentence: 's', files: { nadine: 'mike.mp3' }, durationMs: {} },
    { id: 'bravo', category: 'emotion', tag: 'bravo', sentence: 's', files: { nadine: 'bravo.mp3' }, durationMs: {} },
  ],
};

test('tagsFor sorts case-insensitively and does not mutate the manifest', () => {
  const m = MANIFEST;
  const before = m.tags.map((t) => t.id);
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'nadine' }).map((t) => t.id), ['alpha', 'bravo', 'Mike', 'zebra']);
  assert.deepEqual(m.tags.map((t) => t.id), before, 'the manifest order is untouched');
  assert.deepEqual(tagsFor(m, { category: 'emotion', voiceId: 'nadine' }).map((t) => t.id), ['bravo']);
});

test('the tag row is one flex line with the name then Insert', () => {
  assert.equal(panel.includes('library-row-line1'), false, 'the row wrapper is gone');
  assert.ok(panel.includes('<span className="library-tag-name">{tag.tag}</span>'), 'the name is a direct child of the row');
  assert.ok(panel.includes('<div className="library-row-actions">'), 'Insert stays in its own actions group');
  assert.ok(css.includes('.library-row { display: flex; flex-direction: row; align-items: center; gap: 10px; padding: 6px 10px;'), 'the row is one line with a 10px gap and 6px 10px padding');
  assert.ok(!/\.library-row[^{]*\{[^}]*margin-left:\s*auto/.test(css), 'the row has no margin-left auto');
});

test('the compact tabs and select rules are in place', () => {
  assert.ok(css.includes('.slash-tabs.library-tabs { flex-wrap: nowrap; padding: 3px; gap: 2px; min-width: 0; }'), 'the library tab row is nowrap and compact');
  assert.ok(css.includes('.slash-tabs.library-tabs button { padding: 4px 7px; font-size: 11px; min-width: 0; }'), 'the library tabs are 4px 7px at 11px');
  assert.ok(css.includes('.library-voice-select { flex: 0 1 104px; min-width: 0; max-width: 104px; margin-left: auto;'), 'the voice select is capped at 104px and pushed right');
  assert.ok(css.includes('grid-template-columns: minmax(0, 1fr) 12px 320px !important;'), 'the library drawer is 320px in the default order');
  assert.ok(css.includes('grid-template-columns: 320px 12px minmax(0, 1fr) !important;'), 'the library drawer is 320px in the swapped order');
});