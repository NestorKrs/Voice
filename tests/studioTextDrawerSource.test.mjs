import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const widths = readFileSync(new URL('../src/panelWidths.js', import.meta.url), 'utf8');

const phone = css.slice(css.indexOf('@media (max-width: 768px)'));

test('the Text panel chevron collapses from its own panel and replaces the header toggle', () => {
  const panel = app.indexOf('className="text-panel-collapse"');
  const title = app.indexOf('<span className="panel-title" aria-label="Script">Script</span>');
  assert.ok(panel !== -1 && title !== -1, 'Text panel chevron or title not found');
  assert.ok(panel < title, 'the chevron must appear before the Text panel title');
  assert.ok(app.includes("aria-label={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'}"), 'chevron labels missing');
  assert.ok(app.includes('aria-expanded={studioTextOpen}'), 'chevron state missing');
  assert.equal(app.includes('className="studio-text-toggle"'), false, 'the non-working header toggle must be removed');
});

test('both text surfaces scale smoothly with Ctrl+wheel delta instead of fixed jumps', () => {
  const view = readFileSync(new URL('../src/TextReadView.jsx', import.meta.url), 'utf8');
  const text = app + '\n' + view;
  assert.equal((text.match(/e\.deltaY \* 0\.05/g) || []).length, 2, 'both text surfaces must use wheel delta scaling');
  assert.equal(text.includes('e.deltaY < 0 ? 10 : -10'), false, 'fixed ten-point jumps must be gone');
});

test('studioTextOpen is declared once and set only by the two tab branches and the toggle', () => {
  assert.equal((app.match(/const \[studioTextOpen, setStudioTextOpen\] = useState\(/g) || []).length, 1, 'state must be declared once');
  assert.equal((app.match(/setStudioTextOpen\(/g) || []).length, 4, 'expected two tab resets, one toggle and one Script reset');
  const switchStudio = app.slice(app.indexOf('const switchStudio ='), app.indexOf('return (', app.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('setStudioTextOpen(true);') && switchStudio.includes('closeMixer()') && switchStudio.includes('openClipEditor()'), 'Mix-to-Clips branch does not reset to on');
  assert.ok(switchStudio.includes('setStudioTextOpen(false);') && switchStudio.includes('closeClipEditor()') && switchStudio.includes('openMixer(true)'), 'Clips-to-Mix branch does not reset to off');
  assert.ok(switchStudio.includes('if (mixerOpen) closeMixer();') && switchStudio.includes('if (editorOpen) closeClipEditor();') && switchStudio.includes('setStudioTextOpen(true);'), 'Script branch closes both and resets to on');
  assert.ok(app.includes('setTextLayout('), 'chevron handler missing the text layout update');
  assert.ok(app.includes('setTextLayout({ open })'), 'chevron handler must set only the open flag');
  assert.equal(app.includes("'36px 12px minmax(0, 1fr)'"), false, 'the old collapsed columns value is gone');
  assert.ok(app.includes('setStudioTextOpen(open)'), 'chevron handler missing the open flag update');
});

test('the app root carries the drawer class only in the Clip editor with the drawer open', () => {
  assert.ok(app.includes('editorOpen && studioTextOpen ? "text-drawer-open"'), 'root class condition missing');
});

test('the clip editor drawer width uses .app.editor-mode .columns with --script-w and a swapped-order variant', () => {
  const rule = (sel) => css.split('\n').find((l) => l.startsWith(sel + ' {')) || '';
  assert.ok(css.includes('.app.editor-mode .columns {'), 'missing the clip editor template');
  const drawer = rule('.app.editor-mode .columns');
  assert.ok(drawer.includes('var(--script-w)') && drawer.includes('minmax(0, 1fr)'), drawer);
  const swapped = rule('.app.editor-mode .columns:has(.reader-panel[style*="grid-column: 1"])');
  assert.ok(swapped.includes('minmax(0, 1fr) 12px var(--script-w)'), swapped);
  assert.ok(css.includes('.columns:has(.app.text-drawer-open) > .text-panel { display: flex; }'), 'missing the rule that brings the Text panel back');
});

test('the phone block does not name the drawer class', () => {
  assert.ok(phone.includes('@media (max-width: 768px)'), 'phone block not found');
  assert.ok(!phone.includes('text-drawer-open'), 'the phone block names the new class');
});

test('the drawer state is not persisted and the widths key is unchanged', () => {
  assert.ok(!/setItem\([^)]*'([^']*(text|drawer)[^']*)'/i.test(app), 'the drawer state is written to storage');
  assert.ok(!/getItem\([^)]*'([^']*(text|drawer)[^']*)'/i.test(app), 'the drawer state is read from storage');
  assert.ok(widths.includes("export const WIDTHS_KEY = 'voice.panelWidths';"), 'the widths key changed');
});