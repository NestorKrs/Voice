import { memo, useSyncExternalStore } from 'react';

function formatClock(seconds) {
  const secs = Math.max(0, Math.floor(seconds || 0));
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
}

// The seek bar and its elapsed label subscribe to the progress store so a
// position tick re-renders this small component, not all of App. While the
// Mixer or clip editor is open the panel transport supplies the position.
export const PlayerSeekBar = memo(function PlayerSeekBar({ store, panelActive, panelPosition, panelDuration, onSeek }) {
  const snapshot = useSyncExternalStore(store.subscribe, store.get, store.get);
  const seekPosition = panelActive ? panelPosition : snapshot.position;
  const seekDuration = panelActive ? panelDuration : snapshot.duration;
  const seekDisabled = panelActive ? panelDuration === 0 : !snapshot.duration;
  return (
    <div className="slider pill-slider slider-seek" style={{ '--val': seekDuration ? Math.min(1, Math.max(0, seekPosition / seekDuration)) : 0 }}>
      <input className="seek" type="range" min="0" max={seekDuration || 0} step="any" value={Math.min(seekPosition, seekDuration || 0)} onChange={(e) => onSeek(Number(e.target.value))} disabled={seekDisabled} aria-label="Seek" />
      <span className="slider-bubble">{formatClock(seekPosition)}</span>
    </div>
  );
});