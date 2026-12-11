import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const widths = readFileSync(new URL('../src/panelWidths.js', import.meta.url), 'utf8');

const phone = css.slice(css.indexOf('@media (max-width: 768px)'));

test('the Text toggle sits in the left zone with both titles and aria-pressed', () => {
  const left = app.indexOf('className="studio-head-left"');
  const titles = app.indexOf('className="reader-head-titles"');
  const toggle = app.indexOf('className="studio-text-toggle"');
  assert.ok(left !== -1 && titles !== -1 && toggle !== -1, 'left zone, titles or toggle not found');
  assert.ok(left < titles && titles < toggle, 'the toggle must be in the left zone after the title block');
  const topbarAt = app.indexOf('className="topbar"');
  assert.ok(topbarAt < app.indexOf('className="studio-tabs"'), 'the tab switch must be in the top bar after the left-zone toggle');
  assert.ok(app.includes('aria-pressed={studioTextOpen}'), 'toggle missing aria-pressed');
  assert.ok(app.includes("title={studioTextOpen ? 'Hide the Text panel' : 'Show the Text panel'}"), 'toggle titles missing');
  assert.ok(app.includes('>Text</button>'), 'toggle label missing');
});

test('studioTextOpen is declared once and set only by the two tab branches and the toggle', () => {
  assert.equal((app.match(/const \[studioTextOpen, setStudioTextOpen\] = useState\(/g) || []).length, 1, 'state must be declared once');
  assert.equal((app.match(/setStudioTextOpen\(/g) || []).length, 3, 'expected two tab resets and one toggle, found a different count');
  assert.ok(app.includes('setStudioTextOpen(true); closeMixer(); openClipEditor();'), 'Mix-to-Clips branch does not reset to on');
  assert.ok(app.includes('setStudioTextOpen(false); closeClipEditor(); openMixer(true);'), 'Clips-to-Mix branch does not reset to off');
  assert.ok(app.includes('onClick={() => setStudioTextOpen((v) => !v)}'), 'toggle handler missing');
});

test('the app root carries the drawer class only in the Clip editor with the drawer open', () => {
  assert.ok(app.includes('editorOpen && studioTextOpen ? "text-drawer-open"'), 'root class condition missing');
});

test('the drawer width uses a scoped :has rule with a swapped-order variant', () => {
  const rule = (sel) => css.split('\n').find((l) => l.startsWith(sel + ' {')) || '';
  assert.ok(css.includes(':has(.app.text-drawer-open)'), 'missing scoped :has rule for the drawer');
  const drawer = rule('.columns:has(.app.text-drawer-open)');
  assert.ok(drawer.includes('minmax(0, 33.33fr)') && drawer.includes('minmax(0, 66.67fr)'), drawer);
  const swapped = rule('.columns:has(.app.text-drawer-open .reader-panel[style*="grid-column: 1"])');
  assert.ok(swapped.includes('minmax(0, 66.67fr) 12px minmax(0, 33.33fr)'), swapped);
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