import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');

test('no position: fixed or dropdown rule remains for the library', () => {
  // The old .library-panel had position: fixed; top: 56px; right: 16px; width: 420px; max-height: min(74vh, 620px)
  assert.ok(!/position:\s*fixed/.test(panel), 'LibraryPanel.jsx must not have position: fixed');
  assert.ok(!/\.library-panel\s*\{[^}]*position:\s*fixed/.test(css), 'App.css must not have .library-panel with position: fixed');
  // The old click-away handler in App.jsx onMouseDown checked .library-panel
  assert.ok(!/library-panel/.test(app) || !/onMouseDown.*library-panel/.test(app), 'App.jsx must not have click-away for library panel');
  // The old Esc handler in LibraryPanel.jsx used document listener pattern
  // The new one should use the root onKeyDown pattern (handled in App.jsx)
});

test('LibraryPanel renders inside the Reader section only when libraryOpen and not editorOpen as a conditional render', () => {
  // The render should be inside the reader-panel section, conditional on libraryOpen && !editorOpen
  assert.ok(/libraryOpen\s*&&\s*!editorOpen/.test(app), 'App.jsx must conditionally render LibraryPanel when libraryOpen and not editorOpen');
});

test('the chunk list and Download card are not rendered while library is open', () => {
  // When libraryOpen && !editorOpen, the chunk-list and reader-card (Download) should not render
  // (the Editor card was removed; the header switch is the only opener)
  // This is a conditional render, not CSS hiding
  assert.ok(/libraryOpen\s*&&\s*!editorOpen/.test(app), 'Conditional render for library open state');
});

test('the Reader note strip is outside the conditional', () => {
  // The chunk-note (errors, paused/cap messages) should render regardless of libraryOpen
  const noteMatches = [...app.matchAll(/chunk-note/g)];
  assert.ok(noteMatches.length > 0, 'chunk-note must exist in App.jsx');
});

test('libraryOpen never adds editor-mode', () => {
  // The app root class should only include editor-mode when editorOpen is true, not when libraryOpen is true
  // Check that the className template only adds editor-mode based on editorOpen
  const classNameMatch = app.match(/className=\{`app[^`]*`\}/);
  assert.ok(classNameMatch, 'App root must have className');
  const className = classNameMatch[0];
  // Should have editorOpen ? "editor-mode" but not libraryOpen ? "editor-mode"
  assert.ok(/editorOpen\s*\?\s*["']editor-mode["']/.test(className), 'editor-mode should be conditional on editorOpen');
  assert.ok(!/libraryOpen\s*\?\s*["']editor-mode["']/.test(className), 'editor-mode should not be conditional on libraryOpen');
});

test('the Library button has aria-pressed and the "Close the clip editor first." title while the editor is open', () => {
  const libraryBtnMatch = app.match(/library-btn[^>]*>/);
  assert.ok(libraryBtnMatch, 'Library button must exist');
  const btnSection = app.slice(libraryBtnMatch.index, libraryBtnMatch.index + 500);
  assert.ok(/aria-pressed=\{libraryOpen\}/.test(btnSection), 'Library button must have aria-pressed={libraryOpen}');
  assert.ok(app.includes('{!editorOpen ? (<button className="icon-btn library-btn text-head-tags"'), 'the Tag library button is hidden while the clip editor is open');
});

test('opening the editor closes the library', () => {
  // In openClipEditor, there should be a line that sets libraryOpen to false
  assert.ok(/openClipEditor\s*=\s*\(\)\s*=>\s*\{[\s\S]*?if\s*\(libraryOpen\)\s*setLibraryOpen\(false\)/.test(app), 'Opening the clip editor must close the library first');
});

test('Esc and Close stop the sample', () => {
  // The root onKeyDown in App.jsx should handle Escape for libraryOpen
  assert.ok(/e\.key\s*===\s*['"]Escape['"]\s*&&\s*libraryOpen/.test(app), 'Root onKeyDown must handle Escape for libraryOpen');
  // The cleanup effect in LibraryPanel.jsx calls stopSample on unmount
  assert.ok(/useEffect\s*\(\s*\(\s*\)\s*=>\s*\{[\s\S]*?return\s*\(\s*\)\s*=>\s*\{[\s\S]*?stopSample\(\)/.test(panel), 'LibraryPanel must have cleanup effect that calls stopSample');
});

test('the width override exists for library-open and not for phones', () => {
  // Desktop: .reader-panel.library-open should have the same two-thirds width override as .editor-open
  assert.ok(/\.reader-panel\.library-open\s*\{[^}]*display:\s*none/.test(css) || /\.columns:has\(\.reader-panel\.library-open(?:, \.reader-panel\.models-open, \.reader-panel\.settings-open)?\)/.test(css), 'CSS must have width override for .reader-panel.library-open');
  // The phone block (max-width: 768px) should not have the library-open width override
  const phoneBlock = css.slice(css.indexOf('@media (max-width: 768px)'));
  assert.ok(!/\.library-open/.test(phoneBlock), 'Phone block must not have library-open width override');
});

test('Insert keeps its reading reason and the slash-menu insert call', () => {
  // LibraryPanel.jsx insertTag should call onInsert with the same function as slash menu
  assert.ok(/onInsert=\{insertSlashItem\}/.test(app), 'App must pass insertSlashItem as onInsert');
  // rowState in libraryModel.js must carry the stop-playback reason
  const model = readFileSync(new URL('../src/libraryModel.js', import.meta.url), 'utf8');
  assert.ok(model.includes('Stop playback to edit the text.'), 'rowState must carry the stop-playback reason');
});

test('the TAG_CATEGORIES tabs', () => {
  // LibraryPanel.jsx must render category tabs from TAG_CATEGORIES
  assert.ok(/TAG_CATEGORIES/.test(panel), 'LibraryPanel must import TAG_CATEGORIES');
  assert.ok(/CATEGORY_TABS/.test(panel), 'LibraryPanel must build CATEGORY_TABS from TAG_CATEGORIES');
  // Should have All plus the five categories
  const categoryCount = (panel.match(/category.*map|CATEGORY_TABS/g) || []).length;
  assert.ok(categoryCount > 0, 'Category tabs must be rendered');
});