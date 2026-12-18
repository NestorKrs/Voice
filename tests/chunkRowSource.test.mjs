import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rowSource = readFileSync(new URL('../src/chunkRow.jsx', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const chunkList = readFileSync(new URL('../src/ChunkList.jsx', import.meta.url), 'utf8');

test('the chunk row is a memoized component fed by primitives and stable handlers', () => {
  assert.ok(rowSource.includes('export const ChunkRow = memo(function ChunkRow'), 'the row is memo-wrapped');
  assert.ok(chunkList.includes("import { ChunkRow, ActiveChunkRow } from './chunkRow.jsx';"), 'ChunkList imports the row');
  assert.ok(chunkList.includes('<ChunkRow'), 'ChunkList renders the row component');

  // Props are primitives, never the player or scheduler state objects.
  for (const prop of ['index', 'text', 'status', 'errorStatus', 'errorMessage', 'isActive', 'progress', 'showTransport', 'canPause', 'canResume', 'canCancel', 'pauseReason', 'resumeReason', 'cancelReason', 'note', 'pauseNote']) {
    assert.ok(chunkList.includes(prop + '='), 'the row gets ' + prop);
  }
  assert.ok(chunkList.includes('onJump={rowJump}'), 'the jump handler is the stable wrapper');
  assert.ok(chunkList.includes('onDownload={rowDownload}'), 'the download handler is the stable wrapper');
  assert.ok(!chunkList.includes('playerState={'), 'no playerState object prop');
  assert.ok(!chunkList.includes('schedState={'), 'no schedState object prop');

  // Handlers: one ref of latest closures, three stable wrappers for the strip,
  // and the Download/Retry handlers called directly by the strip actions.
  assert.ok(appSource.includes('const chunkActionsRef = useRef(null);'), 'the latest closures live in a ref');
  assert.ok(appSource.includes('chunkActionsRef.current = { jumpToChunk, handleResume, handlePause };'), 'the ref holds the strip handlers');
  for (const wrapper of ['rowJump', 'rowResume', 'rowPause']) {
    assert.ok(appSource.includes('const ' + wrapper + ' = useCallback('), 'there is a stable ' + wrapper);
  }
  assert.ok(appSource.includes('const rowJump = useCallback((index) => chunkActionsRef.current.jumpToChunk(index), []);'), 'the jump wrapper is stable');
  assert.ok(appSource.includes('const rowResume = useCallback(() => chunkActionsRef.current.handleResume(), []);'), 'the resume wrapper is stable');
  assert.ok(appSource.includes('const rowPause = useCallback(() => chunkActionsRef.current.handlePause(), []);'), 'the pause wrapper is stable');
  assert.ok(appSource.includes('onClick: () => handleDownloadChunk(currentPartIndex)'), 'Download calls the handler directly');
  assert.ok(appSource.includes('onClick: () => handleRetry(failedIndex)'), 'Retry calls the handler directly');
  assert.ok(!appSource.includes('const stripActions'), 'the strip actions object is gone');

  // Only the active row gets a changing progress value; the rest pass a constant.
  assert.ok(rowSource.includes('const progress = status === \'queued\' || status === \'generating\''), 'queued and generating bars are empty');
  assert.ok(rowSource.includes("status === 'playing' && isActive"), 'the live progress belongs to the active row only');
  assert.ok(rowSource.includes('live.position / live.duration * 100'), 'the active row shows the live fraction');
  assert.ok(rowSource.includes(': 100);'), 'every other row passes a constant width');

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
  assert.ok(rowSource.includes('onClick={(event) => { event.stopPropagation(); onRetry(index); }}'), 'Retry keeps its position and click');
  assert.ok(rowSource.includes('disabled={status !== \'ready\'}'), 'the download button stays disabled unless the chunk is ready');
  assert.ok(rowSource.includes('disabled={!canPause && !canResume}'), 'the pause/resume button keeps its combined disabled state');
  assert.ok(rowSource.includes('disabled={!canCancel}'), 'the cancel button keeps its disabled state');
  assert.ok(rowSource.includes('opacity: (status === \'ready\' || status === \'played\') ? 0.4 : 1'), 'the bar opacity follows the status');
  assert.ok(rowSource.includes("background: status === 'failed' ? 'var(--danger)' : undefined"), 'a failed bar keeps the danger colour');
});

test('the restored row keeps the pointer cursor, the HTTP error prefix and the note styling', () => {
  assert.ok(rowSource.includes("style={{ cursor: 'pointer' }}"), 'the row is clickable with a pointer cursor');
  assert.ok(rowSource.includes("'HTTP ' + errorStatus + ': '"), 'a failed chunk shows the HTTP status');
  assert.ok(rowSource.includes('errorMessage !== null ?'), 'any chunk with an error message shows it');
  assert.ok(rowSource.includes('{note ? <div className="err">{note}</div> : null}'), 'a note uses the err style');
  assert.ok(rowSource.includes('{pauseNote ? <div className="err">{pauseNote}</div> : null}'), 'a pause note uses the err style');
  assert.ok(rowSource.includes('<span className="chunk-num">#{index + 1}</span>'), 'the row number keeps its # prefix');
});