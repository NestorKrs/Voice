import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rowSource = readFileSync(new URL('../src/chunkRow.jsx', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('the chunk row is a memoized component fed by primitives and stable handlers', () => {
  assert.ok(rowSource.includes('export const ChunkRow = memo(function ChunkRow'), 'the row is memo-wrapped');
  assert.ok(appSource.includes("import { ChunkRow } from './chunkRow.jsx';"), 'App imports the row');
  assert.ok(appSource.includes('<ChunkRow'), 'App renders the row component');

  // Props are primitives, never the player or scheduler state objects.
  for (const prop of ['index', 'text', 'status', 'errorStatus', 'errorMessage', 'isActive', 'progress', 'showTransport', 'canPause', 'canResume', 'canCancel', 'pauseReason', 'resumeReason', 'cancelReason', 'note', 'pauseNote']) {
    assert.ok(appSource.includes(prop + '='), 'the row gets ' + prop);
  }
  assert.ok(appSource.includes('onJump={rowJump}'), 'the jump handler is the stable wrapper');
  assert.ok(appSource.includes('onDownload={rowDownload}'), 'the download handler is the stable wrapper');
  assert.ok(!appSource.includes('playerState={'), 'no playerState object prop');
  assert.ok(!appSource.includes('schedState={'), 'no schedState object prop');

  // Handlers: one ref of latest closures, six stable wrappers with empty deps.
  assert.ok(appSource.includes('const chunkActionsRef = useRef(null);'), 'the latest closures live in a ref');
  assert.ok(appSource.includes('chunkActionsRef.current = { jumpToChunk, handleRetry, handleResume, handlePause, handleCancel, handleDownloadChunk };'), 'the ref holds every row handler');
  for (const wrapper of ['rowJump', 'rowRetry', 'rowResume', 'rowPause', 'rowCancel', 'rowDownload']) {
    assert.ok(appSource.includes('const ' + wrapper + ' = useCallback('), 'there is a stable ' + wrapper);
  }
  assert.ok(appSource.includes('const rowJump = useCallback((index) => chunkActionsRef.current.jumpToChunk(index), []);'), 'the jump wrapper is stable');
  assert.ok(appSource.includes('const rowDownload = useCallback((index) => chunkActionsRef.current.handleDownloadChunk(index), []);'), 'the download wrapper is stable');

  // Only the active row gets a changing progress value; the rest pass a constant.
  assert.ok(appSource.includes('const progress = status === \'queued\' || status === \'generating\''), 'queued and generating bars are empty');
  assert.ok(appSource.includes("status === 'playing' && active"), 'the live progress belongs to the active row only');
  assert.ok(appSource.includes('playerState.position / playerState.duration * 100'), 'the active row shows the live fraction');
  assert.ok(appSource.includes(': 100);'), 'every other row passes a constant width');

  // The old inline row markup is gone from App.jsx.
  assert.ok(!appSource.includes('aria-current={i === activeRowIndex(playerState)'), 'the inline row div is gone');
  assert.ok(!appSource.includes('className={`chunk-row ${st}'), 'the inline row class string is gone');
});

test('the row keeps the same markup, classes, titles and labels', () => {
  for (const mark of [
    'className={`chunk-row ${status} ${isActive ? \'playing\' : \'\'}`}',
    'aria-current={isActive ? \'true\' : undefined}',
    'title="Jump to this chunk"',
    'className="chunk-bar"',
    'className={`chunk-bar-fill ${status === \'generating\' ? \'generating\' : \'\'}`}',
    'className="chunk-head"',
    'className={`badge ${status}`}',
    'className="chunk-num"',
    'className="chunk-actions"',
    'className="chunk-preview"',
    'className="err"',
    'className="icon-btn chunk-download"',
    'aria-label="Pause or resume reading"',
    'aria-label="Cancel reading"',
    'aria-label={`Download chunk ${index + 1}`}',
    'title={status === \'ready\' ? \'Download this chunk\' : `Chunk ${index + 1} is not ready yet: no audio in the cache.`}',
    'title={canResume ? resumeReason : pauseReason}',
    'title={cancelReason}',
    'text.slice(0, 400)',
  ]) {
    assert.ok(rowSource.includes(mark), 'the row keeps: ' + mark);
  }
  assert.ok(rowSource.includes("status === 'failed' ? <button onClick={(event) => { event.stopPropagation(); onRetry(index); }}>Retry</button>"), 'Retry keeps its position and click');
  assert.ok(rowSource.includes('disabled={status !== \'ready\'}'), 'the download button stays disabled unless the chunk is ready');
  assert.ok(rowSource.includes('disabled={!canPause && !canResume}'), 'the pause/resume button keeps its combined disabled state');
  assert.ok(rowSource.includes('disabled={!canCancel}'), 'the cancel button keeps its disabled state');
  assert.ok(rowSource.includes('opacity: (status === \'ready\' || status === \'played\') ? 0.4 : 1'), 'the bar opacity follows the status');
  assert.ok(rowSource.includes("background: status === 'failed' ? 'var(--danger)' : undefined"), 'a failed bar keeps the danger colour');
});