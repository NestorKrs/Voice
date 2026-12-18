import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const lines = app.split('\n');
const editLine = lines.find((line) => line.includes('editorScopeOptions(readyFlags(schedState.chunks), editorChunkLabel).length === 0'));
const editTitleLine = lines.find((line) => line.includes("'Open the clip editor to cut the audio into separate clips'") && line.includes('title={'));
const zeroReason = 'No chunk is ready yet. The editor opens as soon as the first chunk has audio.';
const partialNote = 'Generation continues. Cuts on a partial scope are saved for that scope only.';

test('the Clip editor switch half is never disabled and still uses the pure ready-scope list', () => {
  const topbar = app.slice(app.indexOf('className="studio-tabs"'), app.indexOf('</header>'));
  assert.equal(/disabled=\{/.test(topbar), false, 'no switcher tab is disabled');
  assert.ok(app.includes('const editorScopes = editorScopeOptions(chunkReady, editorChunkLabel);'), 'the pure ready-scope list still builds the editor options');
  assert.ok(app.includes('editorScopes.length === 0 ? noReadyReason'), 'the title still reads the no-ready reason');
  assert.ok(!app.includes('editorScopeOptions(readyFlags(schedState.chunks), editorChunkLabel).length === 0'), 'the old disabled expression is gone');
  assert.equal(topbar.includes('!allChunksReady'), false, 'the switcher has no all-chunks gate');
});

test('the zero-ready reason is exact and used once', () => {
  assert.equal(app.split(zeroReason).length - 1, 1, 'the exact reason appears once');
  assert.ok(app.includes("const noReadyReason = '" + zeroReason + "';"), 'the title reads from that reason');
  assert.ok(editTitleLine.includes('editorScopes.length === 0 ? noReadyReason'), 'the title uses it when no scope is ready');
});

test('the load handler joins the leading ready chunks for the ready scope', () => {
  const handler = app.slice(app.indexOf('const loadEditor = async (scope) => {'), app.indexOf('const openClipEditor = () => {'));
  assert.ok(handler.includes("scope === 'ready'"), 'ready is handled');
  assert.ok(handler.includes('readyRun(readyFlags(schedState.chunks))'), 'the leading run is recomputed at load time');
  assert.ok(handler.includes('.slice(0,'), 'the indexes are limited to the leading run');
  assert.ok(handler.includes('audioKeyFrom(keysUsed)'), 'the audio key path is unchanged');
});

test('the stale-close effect does not depend on chunk statuses', () => {
  const at = lines.findIndex((line) => line.includes('if (editorOpenRef.current) closeClipEditor();'));
  assert.ok(at > 0, 'the stale-close effect is present');
  const deps = lines[at + 1];
  assert.equal(deps, '  }, [provider.id, settings.voice, settings.chunkSize, text]);', 'only input identity fields close the editor');
  assert.equal(deps.includes('schedState'), false, 'chunk statuses do not close the editor');
});

test('editorScopeOptions is imported from the new module', () => {
  assert.ok(app.includes("import { readyRun, editorScopeOptions } from './editorScopes.js';"), 'the import is exact');
  assert.ok(app.includes('const editorScopes = editorScopeOptions(chunkReady, editorChunkLabel);'), 'the options come from the pure module');
  assert.ok(app.includes('scopeOptions={scopeOptions}'), 'the editor receives those options');
  assert.ok(app.includes('editorScopes.some((o) => o.value === editorScope)'), 'an open scope that disappears stays offered');
});

test('the partial-scope note is shown only while generating', () => {
  assert.equal(app.split(partialNote).length - 1, 1, 'the note text appears once');
  const noteLine = lines.find((line) => line.includes(partialNote));
  assert.ok(noteLine.includes("schedState.state === 'generating'"), 'it needs a running job');
  assert.ok(noteLine.includes("editorScope === 'ready'"), 'the joined ready scope shows it');
  assert.ok(noteLine.includes("editorScope.startsWith('chunk-')"), 'a single chunk shows it');
});

test('the download controls are one footer menu with All chunks and All joined, and the Editor card is gone', () => {
  assert.ok(app.includes('<DownloadMenu items={downloadItems} />'), 'the footer menu is the download control');
  assert.ok(app.includes("label: 'All joined'"), 'the menu holds All joined');
  assert.ok(app.includes("label: 'All parts'"), 'the menu holds All parts');
  assert.ok(app.includes("label: 'Current part'"), 'the menu holds the current part');
  assert.equal(app.includes('<div className="reader-card">'), false, 'the reader Download card is gone');
  assert.equal(css.includes('reader-card-edit'), false, 'no reader-card-edit CSS remains');
  assert.equal(app.includes('>Edit clips</button>'), false, 'the Edit clips button is gone');
  assert.equal(app.includes('<div className="card-label">Editor</div>'), false, 'the Editor card label is gone');
});
