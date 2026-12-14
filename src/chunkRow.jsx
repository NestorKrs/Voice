import { memo, useSyncExternalStore } from 'react';

// One reader chunk row. Fed by primitives and stable handlers so memo can skip
// every row but the active one while the player position ticks.
export const ChunkRow = memo(function ChunkRow({
  index,
  text,
  status,
  errorStatus,
  errorMessage,
  isActive,
  progress,
  showTransport,
  canPause,
  canResume,
  canCancel,
  pauseReason,
  resumeReason,
  cancelReason,
  note,
  pauseNote,
  onJump,
  onRetry,
  onResume,
  onPause,
  onCancel,
  onDownload,
}) {
  const width = status === 'queued' || status === 'generating' ? 0 : progress;
  return (
    <div
      className={`chunk-row ${status} ${isActive ? 'playing' : ''}`}
      aria-current={isActive ? 'true' : undefined}
      onClick={() => onJump(index)}
      style={{ cursor: 'pointer' }}
      title="Jump to this chunk"
    >
      <div className="chunk-bar">
        <div
          className={`chunk-bar-fill ${status === 'generating' ? 'generating' : ''}`}
          style={{
            width: width + '%',
            opacity: (status === 'ready' || status === 'played') ? 0.4 : 1,
            background: status === 'failed' ? 'var(--danger)' : undefined,
          }}
        />
      </div>
      <div className="chunk-head">
        <span className={`badge ${status}`}>{status}</span>
        <span className="chunk-num">#{index + 1}</span>
        <span className="chunk-actions">
          {status === 'failed' ? <button onClick={(event) => { event.stopPropagation(); onRetry(index); }}>Retry</button> : null}
          {isActive && showTransport ? (
            <>
              <button
                className="icon-btn chunk-download"
                disabled={!canPause && !canResume}
                title={canResume ? resumeReason : pauseReason}
                onClick={(event) => { event.stopPropagation(); if (canResume) onResume(); else onPause(); }}
                aria-label="Pause or resume reading"
              >
                {canResume ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 7l8 5-8 5z" /></svg> : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 7h3v10H8zM13 7h3v10h-3z" /></svg>}
              </button>
              <button
                className="icon-btn chunk-download"
                disabled={!canCancel}
                title={cancelReason}
                onClick={(event) => { event.stopPropagation(); onCancel(); }}
                aria-label="Cancel reading"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
              </button>
            </>
          ) : null}
          <button
            className="icon-btn chunk-download"
            disabled={status !== 'ready'}
            title={status === 'ready' ? 'Download this chunk' : `Chunk ${index + 1} is not ready yet: no audio in the cache.`}
            onClick={(event) => { event.stopPropagation(); onDownload(index); }}
            aria-label={`Download chunk ${index + 1}`}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v8M8.5 11.5L12 15l3.5-3.5" /></svg>
          </button>
        </span>
      </div>
      <div className="chunk-preview">{text.slice(0, 400)}</div>
      {note ? <div className="err">{note}</div> : null}
      {pauseNote ? <div className="err">{pauseNote}</div> : null}
      {errorMessage !== null ? <div className="err">{errorStatus !== null && errorStatus !== undefined ? 'HTTP ' + errorStatus + ': ' : ''}{errorMessage}</div> : null}
    </div>
  );
});

// Only the active chunk row gets a live progress value; it reads the store
// itself and forwards the other (primitive, stable) props to ChunkRow.
export const ActiveChunkRow = memo(function ActiveChunkRow({ store, status, isActive, ...rest }) {
  const live = useSyncExternalStore(store.subscribe, store.get, store.get);
  const progress = status === 'queued' || status === 'generating'
    ? 0
    : (status === 'playing' && isActive
      ? Math.min(100, Math.max(0, live.duration ? live.position / live.duration * 100 : 0))
      : 100);
  return <ChunkRow {...rest} status={status} isActive={isActive} progress={progress} />;
});