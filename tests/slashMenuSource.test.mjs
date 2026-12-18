import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('App imports the slash menu, directives and directiveSupport', () => {
  assert.match(src, /from '\.\/slashMenu\.js'/);
  assert.match(src, /from '\.\/directives\.js'/);
  assert.match(src, /directiveSupport/);
});

test('App uses parseSlashInput, insertAt( and lastSelRef', () => {
  assert.match(src, /parseSlashInput/);
  assert.match(src, /insertAt\(/);
  assert.match(src, /lastSelRef/);
});

test('App shows the stop-playback reason and the new find placeholder', () => {
  assert.match(src, /Stop playback to edit the text\./);
  assert.match(src, /placeholder="Find in text"/);
  assert.equal(src.includes('or type / to insert'), false, 'the find placeholder no longer mentions a slash');
});

test('App renders the slash-menu', () => {
  assert.match(src, /slash-menu/);
});

test('App never logs the document text', () => {
  assert.equal(/logEvent\(text\)/.test(src), false);
});

test('slash menu sits inside the panel head it is positioned against', () => {
  const headStart = src.indexOf('<div className="panel-head">');
  const menuStart = src.indexOf('<div className="slash-menu"');
  const headEnd = src.indexOf('</div>\n          <textarea', headStart);
  assert.ok(headStart !== -1 && menuStart !== -1 && headEnd !== -1);
  assert.ok(menuStart > headStart && menuStart < headEnd);
});

test('slash menu shows category tabs and tag buttons in a grid', () => {
  assert.match(src, /className="slash-tabs"/);
  assert.match(src, /className="slash-grid"/);
  assert.match(src, /slashCategory/);
  assert.match(src, /handleSlashEntry/);
  assert.equal(src.includes('slash-group'), false);
  assert.match(css, /\.slash-menu \.slash-tabs, \.slash-tabs\.library-tabs \{/);
  assert.match(css, /\.slash-menu \.slash-grid \{/);
});

test('insertion scrolls to the caret and flashes the tag text in teal', () => {
  assert.match(src, /scrollTextareaToIndex\(ta, caret\)/);
  assert.match(src, /slashContext\(ta\.value, ta\.selectionStart\)/);
  assert.match(src, /onKeyDown=\{handleEditorKeyDown\}/);
  assert.match(src, /setFlashTag/);
  assert.match(src, /clearFlashTag/);
  assert.match(src, /tag-flash/);
  assert.match(css, /textarea\.tag-flash::selection/);
  assert.match(css, /background: transparent; color: var\(--accent\)/);
});

test('slash menu stays visible in fullscreen and on phones with text-sized buttons', () => {
  assert.match(css, /\.app\.text-fullscreen-mode \.text-panel \.text-find/);
  assert.match(css, /\.app\.text-fullscreen-mode \.text-panel \.find-icon-btn/);
  assert.equal(css.includes('.app.text-fullscreen-mode .text-panel .find-row,'), false);
  assert.equal(css.includes('  .find-row { display: none; }'), false);
  assert.match(css, /\.slash-menu \.slash-grid \{ display: flex; flex-wrap: wrap;/);
  assert.match(css, /\.slash-menu \.slash-grid button \{ width: auto; white-space: nowrap; \}/);
  assert.equal(css.includes('minmax(104px'), false);
});