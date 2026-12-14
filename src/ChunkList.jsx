import { ChunkRow, ActiveChunkRow } from './chunkRow.jsx';

export default function ChunkList({
  chunks,
  schedState,
  playerState,
  activeRowIndex,
  chunkNotes,
  pauseNotes,
  canPause,
  canResume,
  canCancel,
  pauseReason,
  resumeReason,
  cancelReason,
  rowJump,
  rowRetry,
  rowResume,
  rowPause,
  rowCancel,
  rowDownload,
  reading,
  progressStoreRef,
}) {
  return (
    <div className="chunk-list">
      {chunks.map((c, i) => {
        const entry = schedState.chunks[i];
        const status = entry ? entry.status : 'queued';
        const entryError = entry ? entry.error : null;
        const active = i === activeRowIndex(playerState);
        const progress = status === 'queued' || status === 'generating'
          ? 0
          : 100;
        return active ? (
          <ActiveChunkRow
            key={i}
            store={progressStoreRef.current}
            index={i}
            text={c}
            status={status}
            errorStatus={entryError && typeof entryError.status === 'number' ? entryError.status : null}
            errorMessage={entryError ? entryError.message : null}
            isActive={active}
            showTransport={active && (reading || schedState.state === 'generating' || schedState.state === 'paused')}
            canPause={canPause}
            canResume={canResume}
            canCancel={canCancel}
            pauseReason={pauseReason}
            resumeReason={resumeReason}
            cancelReason={cancelReason}
            note={chunkNotes[i]}
            pauseNote={pauseNotes[i]}
            onJump={rowJump}
            onRetry={rowRetry}
            onResume={rowResume}
            onPause={rowPause}
            onCancel={rowCancel}
            onDownload={rowDownload}
          />
        ) : (
          <ChunkRow
            key={i}
            index={i}
            text={c}
            status={status}
            errorStatus={entryError && typeof entryError.status === 'number' ? entryError.status : null}
            errorMessage={entryError ? entryError.message : null}
            isActive={active}
            progress={progress}
            showTransport={active && (reading || schedState.state === 'generating' || schedState.state === 'paused')}
            canPause={canPause}
            canResume={canResume}
            canCancel={canCancel}
            pauseReason={pauseReason}
            resumeReason={resumeReason}
            cancelReason={cancelReason}
            note={chunkNotes[i]}
            pauseNote={pauseNotes[i]}
            onJump={rowJump}
            onRetry={rowRetry}
            onResume={rowResume}
            onPause={rowPause}
            onCancel={rowCancel}
            onDownload={rowDownload}
          />
        );
      })}
    </div>
  );
}
