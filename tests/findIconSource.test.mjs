import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const headStart = app.indexOf('<div className="panel-head">');
const headEnd = app.indexOf('</div>\n          <textarea', headStart);
const head = headStart > -1 && headEnd > headStart ? app.slice(headStart, headEnd) : '';

test('the find icon button and its two titles exist', () => {
  assert.match(app, /className="icon-btn find-icon-btn text-head-find"/);
  assert.match(app, /aria-label="Find in text"/);
  assert.match(app, /title=\{text === '' \? 'Nothing to search\.' : 'Find in text'\}/);
  assert.match(app, /disabled=\{text === ''\}/);
});

test('findOpen state exists', () => {
  assert.match(app, /const \[findOpen, setFindOpen\] = useState\(false\)/);
  assert.match(app, /const toggleFind = \(\) => \{ if \(findOpen\) \{ closeFind\(\); return; \} setFindOpen\(true\); \};/);
  assert.match(app, /const closeFind = \(\) => \{ handleFindClear\(\); setFindOpen\(false\); \};/);
});

test('the old find row anchor is gone', () => {
  assert.equal(app.includes('<div className="find-row">'), false, 'the old find row must be removed');
  assert.equal(app.includes('className="find-row"'), false, 'no find-row class may remain in App.jsx');
});

test('the find input sits inside the head before the Tag library button', () => {
  assert.ok(headStart > -1 && headEnd > headStart, 'the panel head must exist');
  const groupAt = head.indexOf('<div className="text-find">');
  const inputAt = head.indexOf('ref={findInputRef}');
  const libraryAt = head.indexOf('className="icon-btn library-btn text-head-tags"');
  assert.ok(groupAt > -1, 'the text-find group must be in the head');
  assert.ok(inputAt > groupAt, 'the find input must be inside the group');
  assert.ok(libraryAt > groupAt, 'the Tag library button must come after the group');
  assert.ok(head.indexOf('placeholder="Find in text"') > groupAt, 'the placeholder input must be in the group');
});

test('the placeholder says Find in text and no longer mentions a slash', () => {
  assert.match(app, /placeholder="Find in text"/);
  assert.equal(app.includes('or type / to insert'), false, 'the placeholder must not mention a slash');
  assert.equal(app.includes('Find in text, or type'), false, 'the old placeholder must be gone');
});

test('no find-box slash code remains', () => {
  assert.equal(app.includes('const findSlash'), false, 'the find slash derivation must be gone');
  assert.equal(app.includes('findSlash.active'), false, 'the find slash key branch must be gone');
  assert.equal(app.includes('parseSlashInput(q, support).active'), false, 'the find change early return must be gone');
  assert.match(app, /const textSlash = editorSlash \? parseSlashInput\(editorSlash\.query, support\) : null;/);
});

test('the editor slash handlers still exist', () => {
  assert.match(app, /const handleEditorKeyDown = \(e\) => \{/);
  assert.match(app, /const syncEditorSlash = \(ta\) => \{/);
  assert.match(app, /const handleSlashEntry = \(item, fromText = false\) => \{/);
  assert.match(app, /slashFromText/);
  assert.match(app, /className="slash-menu"/);
});

test('the new find block has none of requestSpeech, speak( or counter', () => {
  const groupAt = head.indexOf('<div className="text-find">');
  const groupEnd = head.indexOf('</div>', groupAt);
  const block = head.slice(groupAt, groupEnd);
  assert.equal(block.includes('requestSpeech'), false, 'the find block must not call requestSpeech');
  assert.equal(block.includes('speak('), false, 'the find block must not call speak');
  assert.equal(block.includes('counter'), false, 'the find block must not touch the request counter');
});

test('the head hides the find group and icon in fullscreen, editor, Mixer and library mode', () => {
  for (const sel of ['.app.text-fullscreen-mode .text-panel .text-find', '.app.editor-mode .text-panel .text-find', '.app.mixer-mode .text-panel .text-find', '.app:has(.reader-panel.library-open) .text-panel .text-find']) {
    assert.ok(css.includes(sel), 'missing hide rule ' + sel);
  }
  assert.ok(css.includes('.app.text-fullscreen-mode .text-panel .find-icon-btn'));
  assert.ok(css.includes('.app.editor-mode .text-panel .find-icon-btn'));
  assert.ok(css.includes('.app.mixer-mode .text-panel .find-icon-btn'));
  assert.ok(css.includes('.app:has(.reader-panel.library-open) .text-panel .find-icon-btn'));
});

test('the slash menu is compact: 280px, 260px max-height, 28px rows', () => {
  const at = css.indexOf('.slash-menu {');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('width: 280px'), 'the menu must be 280px wide');
  assert.ok(rule.includes('max-height: 260px'), 'the menu must scroll at 260px');
  assert.ok(css.includes('min-height: 28px'), 'the rows must be 28px high');
});

test('the editor slash menu and its handlers are untouched', () => {
  assert.match(app, /const handleEditorKeyDown = \(e\) => \{/);
  assert.match(app, /if \(slashFromText\) \{/);
  assert.match(app, /setEditorSlash\(null\)/);
  assert.match(css, /\.slash-menu \{ position: absolute; top: 100%; left: 0; right: 0;/);
});