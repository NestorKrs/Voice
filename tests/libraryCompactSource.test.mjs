import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');
const model = readFileSync(new URL('../src/libraryModel.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the row has no sentence element and no play icon', () => {
  assert.equal(panel.includes('library-sentence'), false, 'the sentence element must be gone');
  assert.equal(panel.includes('library-play-icon'), false, 'the play icon must be gone');
  assert.equal(panel.includes('library-row-line2'), false, 'the second line must be gone');
  assert.equal(panel.includes('library-row-line3'), false, 'the note line must be gone');
  assert.equal(panel.includes('No sample for this voice.'), false, 'the no-file message must be gone');
  assert.match(panel, /role="button"/);
  assert.match(panel, /tabIndex=\{0\}/);
  assert.match(panel, /aria-disabled=\{rs\.playDisabled \? 'true' : undefined\}/);
});

test('the row click stops the audio when the same row is clicked', () => {
  assert.match(panel, /onClick=\{\(\) => \{ if \(rs\.playDisabled\) return; playTag\(tag\); \}\}/, 'the row click must call playTag');
  assert.match(panel, /if \(playingId === tag\.id\) \{\s*stopSample\(\);\s*return;\s*\}/, 'the same row click must stop the audio');
  assert.match(panel, /onKeyDown=\{\(e\) => \{\s*if \(e\.key === 'Enter' \|\| e\.key === ' '\)/, 'Enter and Space must activate the row');
});

test('the search no longer reads the sentence field', () => {
  const start = model.indexOf('export function tagsFor');
  assert.ok(start > -1, 'tagsFor must exist');
  const fn = model.slice(start, model.indexOf('\n}', start));
  assert.ok(!fn.includes('t.sentence'), 'tagsFor must not read the sentence');
  assert.match(fn, /CATEGORY_LABEL\[t\.category\]/, 'tagsFor must search the category label');
  assert.ok(!model.includes("const hay = (t.tag + ' ' + t.sentence)"), 'the old sentence hay must be gone');
});

test('the library-open rule is 340px once per order and hides the drag handle', () => {
  assert.equal((css.match(/grid-template-columns: minmax\(0, 1fr\) 12px 336px/g) || []).length, 1, 'one 1fr 336px rule');
  assert.equal((css.match(/grid-template-columns: 336px 12px minmax\(0, 1fr\)/g) || []).length, 1, 'one 336px 1fr rule');
  assert.ok(css.includes('.app:has(.reader-panel.library-open, .reader-panel.models-open, .reader-panel.settings-open) .col-handle { display: none; }'), 'the handle must be hidden while the library, Models or Settings panel is open');
});

test('the row look is padding 8px 12px, the name 13px accent and Insert is the shared secondary button', () => {
  assert.match(css, /\.library-row \{[^}]*padding: 8px 12px/, 'row padding must be 8px 12px');
  assert.match(css, /\.library-tag-name \{[^}]*font-size: 13px/, 'the name must be 13px');
  assert.match(css, /\.library-tag-name \{[^}]*color: var\(--accent\)/, 'the name must be accent colour');
  assert.match(panel, /className="btn-secondary library-insert-btn"/, 'Insert must use the shared secondary button');
});