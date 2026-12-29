import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');
const card = readFileSync(new URL('../src/ProjectsCard.jsx', import.meta.url), 'utf8');

// Body of the first CSS rule whose selector text contains `selector`.
function ruleBody(selector) {
  const lines = css.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes(selector) || !lines[i].includes('{')) continue;
    let body = lines[i].slice(lines[i].indexOf('{') + 1);
    let j = i;
    while (!body.includes('}') && j + 1 < lines.length) body += '\n' + lines[++j];
    return body.slice(0, body.indexOf('}'));
  }
  assert.fail('no CSS rule for ' + selector);
}

test('library-open rule gives Text the rest and Reader 340px, with swapped-order variant and no phone override', () => {
  assert.ok(/\.columns:has\(\.reader-panel\.library-open(?:, \.reader-panel\.models-open, \.reader-panel\.settings-open)?\)\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+12px\s+336px/.test(css), 'library-open should give Text the rest (1fr) and Reader 336px');
  assert.ok(/\.columns:has\(\.reader-panel\.library-open\[style\*="grid-column: 1"\](?:, \.reader-panel\.models-open\[style\*="grid-column: 1"\], \.reader-panel\.settings-open\[style\*="grid-column: 1"\])?\)\s*\{[^}]*grid-template-columns:\s*336px\s+12px\s+minmax\(0,\s*1fr\)/.test(css), 'swapped-order variant for library-open');
  const phoneBlock = css.slice(css.indexOf('@media (max-width: 768px)'));
  assert.ok(!/\.library-open/.test(phoneBlock), 'Phone block must not have library-open width override');
});

test('Row A is one flex row: gender TabRow on the left, a capped voice select on the right, no fixed width', () => {
  const row = ruleBody('.library-toolbar-row1');
  assert.match(row, /display:\s*flex/, 'Row A must be a flex row');
  assert.match(row, /gap:\s*8px/, 'Row A uses the 8px gap');
  assert.match(row, /flex-wrap:\s*nowrap/, 'Row A stays on one line on desktop');
  assert.match(row, /justify-content:\s*space-between/, 'the select sits at the other side of the row');
  assert.match(row, /flex:\s*0\s+0\s+auto/, 'Row A never shrinks');

  const select = ruleBody('.library-voice-select');
  assert.match(select, /flex:\s*0\s+1\s+104px;/, 'the select is capped at 104px so it stays shorter than the row');
  assert.match(select, /max-width:\s*104px;/, 'voice select has a 104px max width');
  assert.match(select, /margin-left:\s*auto/, 'voice select is pushed to the right edge');
  assert.match(select, /min-width:\s*0/, 'voice select may shrink below its content');
  assert.match(select, /text-overflow:\s*ellipsis/, 'voice select ellipsizes');
  assert.ok(!/(^|[^-])width:/.test(select), 'voice select has no fixed width');
  assert.ok(!/min-width:\s*120px/.test(select), 'the old fixed min-width is gone');

  assert.match(ruleBody('.library-toolbar-row1 .library-tabs'), /flex:\s*0\s+0\s+auto/, 'the gender TabRow keeps its size');
  assert.match(panel, /<div className="library-toolbar-row1">[\s\S]*?<TabRow items=\{GENDER_TABS\}[\s\S]*?<select className="library-voice-select"/, 'Row A holds the gender TabRow then the select');
});

test('gender and category rows are both TabRow and reuse the slash tab styling exactly', () => {
  assert.match(panel, /function TabRow\(\{ items, value, onChange, label \}\)/, 'TabRow is one small shared component');
  assert.match(panel, /<TabRow items=\{GENDER_TABS\}/, 'gender row uses TabRow');
  assert.match(panel, /<TabRow items=\{CATEGORY_TABS\}/, 'category row uses TabRow');

  const slashTabRules = css.split('\n').filter((l) => l.startsWith('.slash-menu .slash-tabs'));
  assert.equal(slashTabRules.length, 3, 'the three slash tab rules exist');
  for (const line of slashTabRules) assert.ok(/\.library-tabs/.test(line.split('{')[0]), 'shared with .library-tabs: ' + line);

  const slashButtonRules = css.split('\n').filter((l) => l.startsWith('.slash-menu button'));
  assert.equal(slashButtonRules.length, 4, 'the four slash button rules exist');
  for (const line of slashButtonRules) assert.ok(/\.library-tabs button/.test(line.split('{')[0]), 'shared with .library-tabs button: ' + line);

  assert.match(panel, /className="slash-tabs library-tabs"/, 'the tab row carries the slash-tabs class');
  assert.ok(!/\.library-gender-picker/.test(css), 'no gender-only tab style');
  assert.ok(!/\.library-category-tabs/.test(css), 'no category-only tab style');
  assert.ok(!/\.library-tab(?!s)/.test(css), 'no .library-tab rule remains');
});

test('the tab change no longer uses the Settings segmented picker', () => {
  assert.ok(!/segmented-text/.test(panel), 'LibraryPanel.jsx must not contain "segmented-text"');
  assert.ok(!/segmented-text-button/.test(css.split('/* Tag library inline panel')[1].split('/* Phone layout')[0]), 'no segmented picker in the library CSS');
});

test('Row C is the find input at width 100%, directly above the list', () => {
  assert.match(ruleBody('.library-search'), /width:\s*100%/, 'search input is full width');
  assert.match(panel, /<input className="find-input library-search"/, 'search input reuses the Text panel find input class');
  const categoryAt = panel.indexOf('items={CATEGORY_TABS}');
  const searchAt = panel.indexOf('find-input library-search');
  const listAt = panel.indexOf('className="library-list"');
  assert.ok(categoryAt > 0 && searchAt > categoryAt && listAt > searchAt, 'order is category row, search, list');
  assert.equal(panel.slice(searchAt, listAt).includes('library-status'), false, 'nothing sits between the search input and the list');
});

test('the panel has no footer, no samples string, no root input and no folder icon', () => {
  assert.ok(!/library-footer/.test(panel), 'no footer markup');
  assert.ok(!/library-footer/.test(css), 'no footer CSS');
  assert.ok(!/Samples:/.test(panel), 'no "Samples:" string');
  assert.ok(!/rootInput|editingRoot|footerError/.test(panel), 'no root edit state or input');
  assert.ok(!/role="group" aria-label="Gender filter"[\s\S]{0,200}svg/.test(panel), 'no icon button in the tab rows');
});

test('library rules add no colour literal', () => {
  const shared = css.split('\n').filter((l) => l.startsWith('.slash-menu .slash-tabs') || l.startsWith('.slash-menu button'));
  for (const line of shared) {
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(line), 'shared tab rule adds no colour: ' + line);
  }
  for (const selector of ['.library-toolbar-row1', '.library-voice-select', '.library-search']) {
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(ruleBody(selector)), selector + ' adds no colour literal');
  }
});

test('Settings has the Tag library rows after Projects and before the sticky footer', () => {
  const cardAt = app.indexOf('className="settings-row tag-library-row"');
  const footerAt = app.indexOf('className="settings-footer"');
  const projectsEl = app.indexOf('<ProjectsCard');
  assert.ok(projectsEl > 0, 'ProjectsCard renders');
  assert.ok(cardAt > projectsEl, 'the Tag library comes after the Projects panel');
  assert.ok(footerAt > cardAt, 'the Tag library comes before the sticky footer');
  const tagLibraryCard = app.slice(cardAt, footerAt);
  assert.ok(tagLibraryCard.includes('aria-label="Samples location"'), 'the input is labelled Samples location');
  assert.ok(!tagLibraryCard.includes('library-root-value'), 'the read-only root row is gone');
  assert.equal((tagLibraryCard.match(/settings-row/g) || []).length, 1, 'the Tag library field row uses one settings row');
  assert.ok(tagLibraryCard.includes('>Save</button>'), 'card has Save');
  assert.ok(tagLibraryCard.includes('>Reset</button>'), 'card has Reset');
  assert.ok(tagLibraryCard.includes('Already default'), 'Reset carries the exact disabled title');
  assert.ok(tagLibraryCard.includes('onClick={handleLibraryRootSave}'), 'Save uses the root save handler');
  assert.ok(tagLibraryCard.includes('onClick={handleLibraryRootReset}'), 'Reset uses the root reset handler');
  assert.match(app, /withLibraryRoot\(storage\.getItem\('voice\.library'\)/, 'the handlers read-modify-write voice.library');
  assert.match(app, /libraryRoot\(\{ baseUrl: import\.meta\.env\.BASE_URL, origin: window\.location\.origin, override: libraryRootInput\.trim\(\) \}\)/, 'Save validates with libraryRoot');
  assert.ok(!/Applied with Save settings/.test(tagLibraryCard), 'immediate-save settings carry no deferred-save note');
});

test('App owns the override and passes it to the panel; the panel refetches on change', () => {
  assert.match(app, /const \[libraryRootOverride, setLibraryRootOverride\] = useState\(\(\) =>[\s\S]*?normalizeLibraryPrefs/, 'override state initialised from normalizeLibraryPrefs');
  assert.match(app, /<LibraryPanel[^>]*rootOverride=\{libraryRootOverride\}/, 'rootOverride prop is passed');
  assert.match(panel, /export default function LibraryPanel\(\{[^}]*rootOverride[^}]*\}\)/, 'panel accepts rootOverride');
  assert.match(panel, /computeRoot\(rootOverride\)/, 'panel resolves the root with the override');
  assert.match(panel, /\}, \[base, rootOverride\]\)/, 'the manifest effect reruns when the override changes');
});

test('row has onClick, role="button", tabIndex and Enter/Space handling', () => {
  assert.ok(/onClick=\{\s*\(\)\s*=>\s*playTag\(tag\)\s*\}/.test(panel) || /onClick=\{\s*\(\)\s*=>\s*\{[^}]*playTag\(tag\)[^}]*\}\s*\}/.test(panel), 'Row must have onClick that calls playTag');
  assert.ok(/role="button"/.test(panel), 'Row must have role="button"');
  assert.ok(/tabIndex=\{0\}/.test(panel) || /tabIndex=0/.test(panel), 'Row must have tabIndex=0');
  assert.ok(/onKeyDown=\{\s*\(e\)\s*=>\s*\{[\s\S]*?e\.key\s*===\s*['"]Enter['"][\s\S]*?e\.key\s*===\s*['"] ['"][\s\S]*?\}\s*\}/.test(panel) || /onKeyDown=\{\s*handleRowKeyDown\s*\}/.test(panel), 'Row must toggle on Enter and Space (spacebar)');
});

test('Insert calls stopPropagation', () => {
  assert.ok(/onClick=\{\s*\(e\)\s*=>\s*\{[^}]*e\.stopPropagation\(\)[^}]*insertTag\(tag\)[^}]*\}\s*\}/.test(panel) || /onClick=\{\s*\(e\)\s*=>\s*\{[^}]*insertTag\(tag\)[^}]*e\.stopPropagation\(\)[^}]*\}\s*\}/.test(panel), 'Insert button must call stopPropagation');
});

test('the row is the play target and the play icon is gone', () => {
  assert.equal(panel.includes('library-play-icon'), false, 'the play icon must be gone');
  assert.equal(css.includes('.library-play-icon'), false, 'the play icon CSS must be gone');
  assert.ok(/onClick=\{\(\) => \{ if \(rs\.playDisabled\) return; playTag\(tag\); \}\}/.test(panel), 'the row click must call playTag');
  assert.ok(/if \(playingId === tag\.id\) \{\s*stopSample\(\);\s*return;\s*\}/.test(panel), 'the same row click must stop the audio');
});

test('Close sits in the same container and class as the clip editor Close', () => {
  // Library Close button uses close-editor-btn class in the (libraryOpen || modelsOpen) && !editorOpen branch
  // The button may be on the next line after the ternary
  assert.ok(/\(libraryOpen\s*\|\|\s*modelsOpen\)\s*&&\s*!editorOpen\s*\?\s*\([\s\S]*?<button[^>]*className="close-editor-btn/.test(app), 'Library Close must use close-editor-btn class');
  assert.ok(/reader-head-slot/.test(app), 'Reader head slot must exist');
});
