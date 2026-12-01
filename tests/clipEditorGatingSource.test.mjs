import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const lines = app.split('\n');
const editLine = lines.find((line) => line.includes('onClick={openClipEditor}'));
const zeroReason = 'No chunk is ready yet. The editor opens as soon as the first chunk has audio.';
const partialNote = 'Generation continues. Cuts on a partial scope are saved for that scope only.';

test('Edit clips is disabled by the pure ready-scope list', () => {
  assert.ok(editLine, 'the Edit clips button is present');
  assert.match(editLine, /disabled=\{[^}]*editorScopeOptions\(readyFlags\(schedState\.chunks\), editorChunkLabel\)\.length === 0/, 'the disabled expression calls editorScopeOptions');
  assert.equal(editLine.includes('!allChunksReady'), false, 'the old all-chunks gate is gone');
  assert.ok(editLine.includes('zipRunning || joinedRunning'), 'download reasons stay');
  assert.ok(editLine.includes("window.matchMedia('(max-width: 768px)').matches"), 'the phone reason stays');
});

test('the zero-ready reason is exact and used once', () => {
  assert.equal(app.split(zeroReason).length - 1, 1, 'the exact reason appears once');
  assert.ok(app.includes("const noReadyReason = '" + zeroReason + "';"), 'the title reads from that reason');
  assert.ok(editLine.includes('editorScopes.length === 0 ? noReadyReason'), 'the title uses it when no scope is ready');
});

test('the load handler joins the leading ready chunks for the ready scope', () => {
  const handler = app.slice(app.indexOf('const loadEditor = async (scope) => {'), app.indexOf('const openClipEditor = () => {'));
  assert.ok(handler.includes("scope === 'ready'"), 'ready is handled');
  assert.ok(handler.includes('readyRun(readyFlags(schedState.chunks))'), 'the leading run is recomputed at load time');
  assert.ok(handler.includes('.slice(0,'), 'the indexes are limited to the leading run');
  assert.ok(handler.includes('audioKeyFrom(keysUsed)'), 'the audio key path is unchanged');
});

test('the stale-close effect does not depend on chunk statuses', () => {
  const at = lines.findIndex((line) => line.includes('if (editorOpen) closeClipEditor();'));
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

test('Edit clips has its own Editor card below the Download card, which holds only the two downloads', () => {
  const card = app.indexOf('<div className="reader-card">');
  const editCard = app.indexOf('<div className="reader-card reader-card-edit">');
  assert.ok(card !== -1, 'the Download card exists');
  assert.ok(editCard !== -1, 'the Editor card exists');
  assert.ok(card < editCard, 'the Editor card is below the Download card');
  const cardSlice = app.slice(card, editCard);
  assert.ok(cardSlice.includes('<div className="card-label">Download</div>'), 'the card is labelled Download');
  assert.ok(cardSlice.includes('>All chunks</button>'), 'the card holds All chunks');
  assert.ok(cardSlice.includes('>All joined</button>'), 'the card holds All joined');
  assert.equal(cardSlice.includes('Edit clips'), false, 'Edit clips is not inside the Download card');
  const editSlice = app.slice(editCard, app.indexOf('</section>', editCard));
  assert.ok(editSlice.includes('<div className="card-label">Editor</div>'), 'the card is labelled Editor');
  assert.ok(editSlice.includes('>Edit clips</button>'), 'Edit clips is in its own card');
  assert.ok(editSlice.includes('onClick={openClipEditor}'), 'Edit clips keeps its handler');
  assert.ok(editSlice.includes('editorScopeOptions(readyFlags(schedState.chunks), editorChunkLabel).length === 0'), 'Edit clips keeps its disabled expression');
  assert.ok(editSlice.includes("'Open the clip editor to cut the audio into separate clips'"), 'Edit clips keeps its title');
});
