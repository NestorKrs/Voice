import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const card = readFileSync(new URL('../src/ProjectsCard.jsx', import.meta.url), 'utf8');

test('the tab row is the Models tab row with the four sections', () => {
  assert.ok(app.includes('className="settings-tabs slash-tabs library-tabs" role="tablist"'));
  assert.ok(app.includes("label: 'Reading'") && app.includes("label: 'Audio'") && app.includes("label: 'Projects'") && app.includes("label: 'Setup'"));
  assert.ok(app.includes("const [settingsTab, setSettingsTab] = useState('reading')"), 'opens on Reading');
  assert.ok(!app.includes("sessionStorage.setItem('voice.settingsTab'"), 'the tab is not persisted');
});

test('each tab carries its own controls and nothing else is mounted visible', () => {
  const panels = app.split('className="settings-tab-panel"');
  const reading = panels[1], audio = panels[2], projects = panels[3], setup = panels[4];
  assert.ok(reading.includes('Font weight') && reading.includes('Font leading') && reading.includes('Highlight') && reading.includes('Spell check'));
  assert.ok(audio.includes('<ChunkSizeCard') && audio.includes('<DownloadFormatCard'));
  assert.ok(projects.includes('<ProjectsCard'));
  assert.ok(setup.includes('<ApiKeyCard') && setup.includes('Daily limit') && setup.includes('Tag library'));
  assert.ok(!reading.includes('<ChunkSizeCard'), 'Reading does not show Audio controls');
  assert.ok(!audio.includes('API key'), 'Audio does not show Setup controls');
  assert.ok(!projects.includes('API key'), 'Projects does not show Setup controls');
});

test('the footer exists only for Audio and Setup and calls the unchanged handler', () => {
  const footer = app.slice(app.indexOf('settingsTab === \'audio\' || settingsTab === \'setup\''));
  assert.ok(footer.includes('className="settings-footer"'));
  assert.ok(footer.includes('className="btn-primary footer-save"'));
  assert.ok(footer.includes('handleSaveSettings(); setDrawerOpen(false); focusIfConnected(drawerOpenerRef.current)'));
  assert.ok(app.includes("settingsTab === 'audio' || settingsTab === 'setup' ? ("), 'the footer is conditional');
});

test('settings group setup sections into cards on the Tag library row background', () => {
  assert.equal(app.includes('settings-card'), true, 'App.jsx groups setup sections in settings cards');
  assert.equal(card.includes('settings-card'), false, 'ProjectsCard has no settings card left');
  assert.ok(app.includes('className="library-row settings-row"'), 'rows use the library row class');
  assert.ok(css.includes('.drawer .settings-row { cursor: default; }'));
  assert.ok(css.includes('.drawer .settings-row.stack > .pill-slider'), 'sliders in stack rows are full width');
  assert.ok(css.includes('.drawer .settings-row.stack > input'), 'text inputs in stack rows are full width');
});

test('highlight, download format and daily limit share the segmented tab style', () => {
  const pickers = app.match(/className="segmented-text-picker"/g) || [];
  assert.equal(pickers.length, 2, 'Highlight and Daily limit pickers live in App.jsx');
  assert.equal((readFileSync(new URL('../src/DownloadFormatCard.jsx', import.meta.url), 'utf8').match(/className="segmented-text-picker"/g) || []).length, 1, 'Download format adds the third');
  assert.ok(css.includes('.drawer .segmented-text-button.active'));
  assert.ok(css.includes('.drawer .segmented-text-button:hover:not(:disabled)'));
});

test('project rows look like Tag library rows with one meta line, Recall and a trash icon', () => {
  assert.ok(card.includes('className="library-row settings-row project-row"'));
  assert.ok(card.includes('className="library-tag-name project-title"'));
  assert.ok(card.includes('className="helper project-meta"'));
  assert.ok(card.includes('audio cached ${cached.hit}/${cached.total}'));
  assert.ok(card.includes('className="library-row-button"'), 'Recall is the quiet row button');
  assert.ok(card.includes('aria-label="Forget project"'), 'the trash button has its accessible name');
  assert.ok(card.includes('onClick={() => forgetProject(record)}'), 'Forget is one press');
  assert.ok(card.includes('onClick={() => recallProject(record)}'), 'Recall is one press');
  assert.ok(card.includes('project-confirm') && card.includes('Forget all ') && card.includes('Keep'), 'Forget all keeps its confirm');
});

test('only the area under the tabs scrolls and the footer is outside it', () => {
  assert.ok(css.includes('.drawer .settings-body { flex: 1 1 auto; min-height: 0; overflow: auto;'));
  assert.ok(css.includes('.drawer .settings-footer { flex: 0 0 auto; position: static;'));
  assert.ok(/\.drawer\s*\{[^}]*overflow:\s*hidden/.test(css), 'the drawer clips so only the body scrolls');
  assert.ok(app.includes('className="settings-body"'));
});

test('the phone layout gives Settings the width and keeps 44px targets', () => {
  assert.ok(css.includes('.app:not(.editor-mode):not(.mixer-mode) .drawer { position: fixed; left: 0; right: 0;'));
  assert.ok(css.includes('.drawer .settings-row.stack > input'));
  assert.ok(css.includes('.drawer .segmented-text-button { min-height: 44px;'));
  assert.ok(css.includes('.drawer .project-foot-row button { min-height: 44px;'));
});