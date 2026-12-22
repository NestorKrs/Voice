import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panelWidths = readFileSync(new URL('../src/panelWidths.js', import.meta.url), 'utf8');
const panelLayout = readFileSync(new URL('../src/panelLayout.js', import.meta.url), 'utf8');

const count = (hay, needle) => hay.split(needle).length - 1;

test('reader-idle is driven by exactly the three open flags', () => {
  assert.equal(count(app, '"reader-idle"'), 1, 'reader-idle appears once in App.jsx');
  const line = app.split('\n').find((l) => l.includes('"reader-idle"'));
  assert.ok(line, 'the reader-idle class expression exists');
  assert.match(line, /!mixerOpen && !editorOpen && !libraryOpen/, 'the condition lists all three open flags in order');
});

test('the reader-idle grid rule exists once', () => {
  const grid = css.match(/\.app\.reader-idle \.columns \{[^}]*grid-template-columns: minmax\(0, 1fr\) !important;[^}]*\}/);
  assert.ok(grid, 'the reader-idle grid rule exists');
  assert.equal((css.match(/\.app\.reader-idle \.columns\s*\{[^}]*grid-template-columns/g) || []).length, 1, 'the grid rule appears once');
  assert.match(grid[0], /!important/, 'the grid rule needs !important for the inline style');
});

test('the reader-idle hide rule hides the panel, handles and grips once, plus the phone hide', () => {
  const base = css.match(/\.app\.reader-idle \.reader-panel,[\s\S]*?\.grip \{ display: none !important; \}/);
  assert.ok(base, 'the base reader-idle hide rule exists');
  assert.match(base[0], /\.reader-panel[\s\S]*\.col-handle[\s\S]*\.grip/, 'the base rule hides the panel, handles and grips');
  assert.equal(count(css, '.app.reader-idle .reader-panel'), 2, 'base hide plus the phone-block hide');
  const phone = css.match(/@media \(max-width: 768px\)(?:(?!@media)[\s\S])*?\.app\.reader-idle \.reader-panel \{ display: none !important; \}/);
  assert.ok(phone, 'the phone block hides the reader panel too');
});

test('the note strip is in the Text footer before ChunkFailure and not inside the Reader', () => {
  const note = app.indexOf('chunk-note');
  const failure = app.indexOf('<ChunkFailure');
  const reader = app.indexOf("panelClass('reader'");
  assert.ok(note > 0, 'the note strip exists');
  assert.ok(failure > 0, 'ChunkFailure exists');
  assert.ok(reader > 0, 'the Reader panel exists');
  assert.ok(note < failure, 'the note strip renders before ChunkFailure');
  assert.ok(failure < reader, 'the Reader panel opens after the footer');
  assert.ok(app.lastIndexOf('chunk-note') < reader, 'no note strip inside the Reader panel JSX');
});

test('the Tag library button sits in the Text head and is the only library button', () => {
  assert.equal(count(app, 'library-btn'), 1, 'one library button in App.jsx');
  const headStart = app.indexOf('text-head');
  const tag = app.indexOf('text-head-tags');
  assert.ok(headStart > 0, 'the Text head exists');
  assert.ok(tag > 0, 'the Tag button has text-head-tags');
  assert.ok(headStart < tag, 'the Tag button is inside the Text head');
  assert.ok(app.indexOf('library-btn') > headStart, 'the library button is not in the top bar');
});

test('the Script head voice button exists once', () => {
  assert.equal(count(app, 'aria-label="Choose model and voice"'), 1, 'the Choose model and voice button exists once');
  assert.ok(app.indexOf('aria-label="Choose model and voice"') < app.indexOf('text-head'), 'the voice button is in the Script head');
  assert.equal(count(app, 'topbar-voice'), 0, 'the top bar voice name is gone');
});

test('panelWidths.js and panelLayout.js are untouched by reader-idle', () => {
  assert.doesNotMatch(panelWidths, /reader-idle/, 'panelWidths.js contains no reader-idle');
  assert.doesNotMatch(panelLayout, /reader-idle/, 'panelLayout.js contains no reader-idle');
});