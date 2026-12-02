import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');

test('library-open rule gives Text panel two thirds and Reader one third, with swapped-order variant and no phone override', () => {
  // Text panel should be 2/3 (50fr -> 75fr when library open? Actually the grid is 25fr | 50fr | 25fr
  // When library opens, the reader panel (middle) should become 1/3 and text panel (left or right) 2/3
  // The current editor-open rule gives reader 75fr (two-thirds) and text 25fr
  // For library-open we need the opposite: text 75fr (two-thirds) and reader 25fr (one-third)
  assert.ok(/\.columns:has\(\.reader-panel\.library-open\)\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*75fr\)\s+12px\s+minmax\(0,\s*25fr\)/.test(css), 'library-open should give Text panel two-thirds (75fr) and Reader one-third (25fr)');
  // Swapped order variant
  assert.ok(/\.columns:has\(\.reader-panel\.library-open\[style\*=\"grid-column: 1\"\]\)\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*25fr\)\s+12px\s+minmax\(0,\s*75fr\)/.test(css), 'swapped-order variant for library-open');
  // No phone override for library-open
  const phoneBlock = css.slice(css.indexOf('@media (max-width: 768px)'));
  assert.ok(!/\.library-open/.test(phoneBlock), 'Phone block must not have library-open width override');
});

test('toolbar, tab row and footer have flex-shrink: 0 (or flex: 0 0 auto) and no fixed height and no overflow-x on tab row', () => {
  // Toolbar should not shrink
  assert.ok(/\.library-toolbar\s*\{[^}]*flex:\s*0\s+0\s+auto/.test(css), 'library-toolbar must have flex: 0 0 auto');
  // Tab row should not have overflow-x: auto or fixed height
  assert.ok(!/\.library-category-tabs\s*\{[^}]*overflow-x:\s*auto/.test(css), 'library-category-tabs must not have overflow-x: auto');
  assert.ok(!/\.library-category-tabs\s*\{[^}]*height:/.test(css), 'library-category-tabs must not have fixed height');
  // Tab row should use flex-wrap
  assert.ok(/\.library-category-tabs\s*\{[^}]*flex-wrap:\s*wrap/.test(css), 'library-category-tabs must use flex-wrap: wrap');
  // Footer should not shrink
  assert.ok(/\.library-footer\s*\{[^}]*flex:\s*0\s+0\s+auto/.test(css), 'library-footer must have flex: 0 0 auto');
});

test('tab style has 2px teal bottom border on active tab and no border on others', () => {
  // Active tab should have 2px teal bottom border
  assert.ok(/\.library-category-tabs\s+button\.active\s*\{[^}]*border-bottom:\s*2px\s+solid\s+var\(--accent\)/.test(css), 'Active tab must have 2px teal bottom border');
  // Non-active tabs should not have border (or only transparent)
  // The base button should have no border
  assert.ok(/\.library-category-tabs\s+button\s*\{[^}]*border:\s*none/.test(css), 'Tab buttons must have no border by default');
});

test('tab row uses flex-wrap', () => {
  assert.ok(/\.library-category-tabs\s*\{[^}]*flex-wrap:\s*wrap/.test(css), 'library-category-tabs must use flex-wrap: wrap');
});

test('row has onClick, role="button", tabIndex and Enter/Space handling', () => {
  // Row should have onClick handler
  assert.ok(/onClick=\{\s*\(\)\s*=>\s*playTag\(tag\)\s*\}/.test(panel) || /onClick=\{\s*\(\)\s*=>\s*\{[^}]*playTag\(tag\)[^}]*\}\s*\}/.test(panel), 'Row must have onClick that calls playTag');
  // Row should have role="button"
  assert.ok(/role=\"button\"/.test(panel), 'Row must have role="button"');
  // Row should have tabIndex
  assert.ok(/tabIndex=\{0\}/.test(panel) || /tabIndex=0/.test(panel), 'Row must have tabIndex=0');
  // Row should have Enter/Space handling (onKeyDown)
  assert.ok(/onKeyDown=\{\s*\(e\)\s*=>\s*\{[\s\S]*?e\.key\s*===\s*['"]Enter['"][\s\S]*?e\.key\s*===\s*['"] ['"][\s\S]*?\}\s*\}/.test(panel) || /onKeyDown=\{\s*handleRowKeyDown\s*\}/.test(panel), 'Row must toggle on Enter and Space (spacebar)');
});

test('Insert calls stopPropagation', () => {
  // Insert button onClick should call stopPropagation
  assert.ok(/onClick=\{\s*\(e\)\s*=>\s*\{[^}]*e\.stopPropagation\(\)[^}]*insertTag\(tag\)[^}]*\}\s*\}/.test(panel) || /onClick=\{\s*\(e\)\s*=>\s*\{[^}]*insertTag\(tag\)[^}]*e\.stopPropagation\(\)[^}]*\}\s*\}/.test(panel), 'Insert button must call stopPropagation');
});

test('play icon is a decorative aria-hidden span, not a button', () => {
  // Decorative span, aria-hidden, pointer-events disabled in CSS, no separate button.
  assert.ok(/<span[^>]*className="library-play-icon"[^>]*aria-hidden="true"/.test(panel), 'Play icon must be an aria-hidden span');
  assert.ok(/\.library-play-icon\s*\{[^}]*pointer-events:\s*none/.test(css), 'Play icon span must not receive pointer events (CSS)');
  assert.ok(!/library-play-btn/.test(panel), 'Should not have a separate library-play-btn button in the row');
});

test('footer has no "Change" text button and has a folder icon button with aria-label "Change samples location"', () => {
  // Should not have the "Change" text button
  assert.ok(!/library-footer-change/.test(panel) || !/Change<\/button>/.test(panel), 'Footer must not have "Change" text button');
  // Should have folder icon button with aria-label
  assert.ok(/<button[^>]*className="icon-btn[^"]*"[^>]*aria-label="Change samples location"/.test(panel), 'Footer must have a folder icon button (.icon-btn) with aria-label "Change samples location"');
  // The icon button should have title too
  assert.ok(/title=\"Change samples location\"/.test(panel), 'Folder icon button must have title "Change samples location"');
});

test('footer rule has no justify-content: space-between', () => {
  // Footer should not use space-between
  assert.ok(!/\.library-footer-root\s*\{[^}]*justify-content:\s*space-between/.test(css), 'Footer must not use justify-content: space-between');
  // Should be left-aligned (default flex-start)
});

test('Close sits in the same container and class as the clip editor Close', () => {
  // Both Close buttons should use close-editor-btn class and be in reader-head-slot
  assert.ok(/libraryOpen\s*&&\s*!editorOpen\s*\?\s*\(\s*<button[^>]*className=\"close-editor-btn\"/.test(app), 'Library Close must use close-editor-btn class');
  // Should be in the reader-head-slot area (margin-left: auto)
  assert.ok(/reader-head-slot/.test(app), 'Reader head slot must exist');
});