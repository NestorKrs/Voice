import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('App.jsx imports and mounts the part row before the stats row', () => {
  assert.ok(app.includes("import ChunkStrip from './ChunkStrip.jsx';"), 'imports the component');
  assert.ok(app.includes("import { partOptions") && app.includes("preferredPart } from './scopeParts.js';"), 'imports the state function and the picker');
  assert.ok(!app.includes('const [stripSel, setStripSel] = useState(-1);'), 'no strip selection state');
  const stripAt = app.indexOf('<ChunkStrip');
  const statsAt = app.indexOf('<TextIconRow');
  assert.ok(stripAt > -1 && statsAt > -1 && stripAt < statsAt, 'the strip renders before the icon row');
  const element = app.slice(stripAt, app.indexOf('/>', stripAt) + 2);
  assert.ok(element.includes('onSelect={(value) => rowJump(Number(value.slice(6)))}'), 'onSelect jumps only');
  assert.ok(element.includes('options={stripOptions}'), 'passes options');
  assert.ok(!element.includes('total='), 'the component takes the total from the options');
});

test('the download menu reuses the row handlers with the disabled and title rules', () => {
  assert.ok(app.includes('onClick: () => handleDownloadChunk(currentPartIndex)'), 'Download uses handleDownloadChunk');
  assert.ok(app.includes('onClick: () => handleRetry(failedIndex)'), 'Retry uses handleRetry');
  assert.ok(app.includes("disabled: !hasCurrentPart || currentPartStatus !== 'ready'"), 'the current part keeps the ready rule');
  assert.ok(app.includes('Chunk ${currentPartIndex + 1} is not ready yet: no audio in the cache.'), 'the current part keeps the title rule');
  assert.ok(app.includes('disabled: zipRunning || joinedRunning || readyCount === 0'), 'All parts keeps the ready rule');
  assert.ok(app.includes('disabled: zipRunning || joinedRunning || !allChunksReady'), 'All joined keeps the ready rule');
});

test('resetForNewText clears the job and the notes, not the strip selection', () => {
  const at = app.indexOf('const resetForNewText');
  assert.ok(at > -1, 'resetForNewText exists');
  const end = app.indexOf('\n  };', at);
  const body = app.slice(at, end);
  assert.ok(body.includes("setJobError('')"), 'reset clears the job error');
  assert.ok(body.includes('setChunkNotes({})'), 'reset clears the chunk notes');
  assert.ok(!body.includes('setStripSel'), 'there is no strip selection to clear');
});

test('the new strip code makes no speech, request or counter call', () => {
  const constStart = app.indexOf('const stripOptions');
  const constEnd = app.indexOf('const noteState', constStart);
  const stripStart = app.indexOf('<ChunkStrip');
  const stripEnd = app.indexOf('/>', stripStart) + 2;
  const region = app.slice(constStart, constEnd) + app.slice(stripStart, stripEnd);
  for (const token of ['requestSpeech', 'speak(', 'counter']) {
    assert.ok(!region.includes(token), 'no ' + token);
  }
});