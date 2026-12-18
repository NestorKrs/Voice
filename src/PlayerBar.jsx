import { PlayerSeekBar } from './PlayerSeekBar.jsx';
import { eventLevel } from './eventLevel.js';

export default function PlayerBar({
  handleStart,
  canStart,
  startReason,
  stopSelectionAudio,
  playerEngineRef,
  playerState,
  playerControls,
  handleSeekChange,
  volumeControl,
  RATES,
  handleSpeedChange,
  mixerFullscreenError,
  notice,
  progressStoreRef,
  mixerOpen,
  editorOpen,
  panelTransport,
}) {
  return (
    <footer className="playerbar">
      <button onClick={handleStart} disabled={!canStart} className="start-btn start-bar-btn" style={{ minWidth: '150px' }} title={startReason || 'Narrate'}><svg className="start-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span className="start-label">Narrate</span></button>
      <button onClick={() => { stopSelectionAudio(); playerEngineRef.current?.prev(); }} disabled={editorOpen || mixerOpen || !playerState.total || playerState.index === 0} title={mixerOpen ? 'Not used in the Mixer.' : editorOpen ? 'Not used in the clip editor.' : ''}><svg viewBox='0 0 24 24' width='20' height='20' fill='currentColor'><path d='M6 6h2v12H6zM9.5 12l8.5 6V6z'/></svg></button>
      {playerControls}
      <button onClick={() => { stopSelectionAudio(); playerEngineRef.current?.next(); }} disabled={editorOpen || mixerOpen || !playerState.total || playerState.index >= playerState.total - 1} title={mixerOpen ? 'Not used in the Mixer.' : editorOpen ? 'Not used in the clip editor.' : ''}><svg viewBox='0 0 24 24' width='20' height='20' fill='currentColor'><path d='M6 6l8.5 6L6 18zM16 6h2v12h-2z'/></svg></button>
      <PlayerSeekBar store={progressStoreRef.current} panelActive={mixerOpen || editorOpen} panelPosition={panelTransport.position} panelDuration={panelTransport.total} onSeek={handleSeekChange} />
      {volumeControl}
      {(mixerOpen || editorOpen) ? null : (
        <div className="slider pill-slider slider-speed" style={{ '--val': RATES.length > 1 ? Math.max(0, RATES.indexOf(playerState.rate)) / (RATES.length - 1) : 0 }}>
          <input type="range" min="0" max={RATES.length - 1} step="1" value={Math.max(0, RATES.indexOf(playerState.rate))} onChange={(e) => handleSpeedChange(RATES[Number(e.target.value)])} disabled={!playerState.total} aria-label="Playback speed" />
          <span className="slider-bubble">{playerState.rate}x</span>
        </div>
      )}
      {mixerFullscreenError ? <span className="notice" role="alert">{mixerFullscreenError}</span> : null}
      {eventLevel(notice) === 'error' ? <span style={{flex:1,textAlign:'center'}}>{notice}</span> : null}
    </footer>
  );
}
