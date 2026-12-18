import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('App.jsx imports and mounts the strip before the stats row', () => {
  assert.ok(app.includes("import ChunkStrip from './ChunkStrip.jsx';"), 'imports the component');
  assert.ok(app.includes("import { buildStrip } from './chunkStrip.js';"), 'imports the model');
  assert.ok(app.includes('const [stripSel, setStripSel] = useState(-1);'), 'selection state');
  const stripAt = app.indexOf('<ChunkStrip');
  const statsAt = app.indexOf('<TextIconRow');
  assert.ok(stripAt > -1 && statsAt > -1 && stripAt < statsAt, 'the strip renders before the icon/stats row');
  const element = app.slice(stripAt, app.indexOf('/>', stripAt) + 2);
  assert.ok(element.includes('onSelect={(index) => { setStripSel(index); rowJump(index); }}'), 'onSelect selects then jumps');
  assert.ok(element.includes('segments={stripSegments}'), 'passes segments');
  assert.ok(element.includes('total={chunks.length}'), 'passes the total');
});

test('the strip actions reuse the row handlers with the row disabled/title rules', () => {
  assert.ok(app.includes('onClick: () => handleDownloadChunk(selectedIndex)'), 'Download uses handleDownloadChunk');
  assert.ok(app.includes('onClick: () => handleRetry(selectedIndex)'), 'Retry uses handleRetry');
  assert.ok(app.includes('disabled: !canPause && !canResume'), 'Play keeps the row disabled rule');
  assert.ok(app.includes('title: canResume ? resumeReason : pauseReason'), 'Play keeps the row title rule');
  assert.ok(app.includes("disabled: selectedStatus !== 'ready'"), 'Download keeps the row disabled rule');
  assert.ok(app.includes('is not ready yet: no audio in the cache.'), 'Download keeps the row title rule');
});

test('resetForNewText clears the strip selection', () => {
  const at = app.indexOf('const resetForNewText');
  assert.ok(at > -1, 'resetForNewText exists');
  const end = app.indexOf('\n  };', at);
  const body = app.slice(at, end);
  assert.ok(body.includes('setStripSel(-1);'), 'reset clears the selection');
});

test('the new strip code makes no speech, request or counter call', () => {
  const constStart = app.indexOf('const stripStatuses');
  const constEnd = app.indexOf('const noteState', constStart);
  const stripStart = app.indexOf('<ChunkStrip');
  const stripEnd = app.indexOf('/>', stripStart) + 2;
  const region = app.slice(constStart, constEnd) + app.slice(stripStart, stripEnd);
  for (const token of ['requestSpeech', 'speak(', 'counter']) {
    assert.ok(!region.includes(token), 'no ' + token);
  }
});