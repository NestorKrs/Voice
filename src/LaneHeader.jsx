// One voice-lane header for the Clip editor and the Mixer: label, mute, volume
// slider with its percent, an optional tool row and an optional length. Pure
// presentational; the parent owns the value and the handlers.

export default function LaneHeader({
  label,
  length = null,
  muted = false,
  onToggleMute,
  muteLabel = 'Mute',
  unmuteLabel = 'Unmute',
  muteIcon = null,
  unmuteIcon = null,
  volume = 0,
  onVolumeChange = null,
  volumeMin = 0,
  volumeMax = 1,
  volumeDisabled = false,
  volumeAriaLabel = 'Volume',
  volumePercent = null,
  tools = null,
}) {
  return (
    <div className={'edit-lane-head lane-header' + (muted ? ' lane-header-muted' : '')}>
      <span className="mixer-track-head-name">{label}</span>
      <div className="mixer-head-row">
        <button
          type="button"
          className={'icon-btn edit-tool' + (muted ? ' play-active' : '')}
          aria-label={muted ? unmuteLabel : muteLabel}
          aria-pressed={muted}
          title={muted ? unmuteLabel : muteLabel}
          onClick={onToggleMute}
        >{muted ? muteIcon : unmuteIcon}</button>
        <div className={'pill-slider mixer-volume' + (muted ? ' mixer-volume-muted' : '')} style={{ '--val': (volumeMax || 1) ? volume / volumeMax : 0 }}>
          <input
            type="range"
            min={volumeMin}
            max={volumeMax}
            step="0.01"
            value={volume}
            disabled={volumeDisabled}
            onChange={(event) => onVolumeChange && onVolumeChange(Number(event.target.value))}
            aria-label={volumeAriaLabel}
          />
          <span className="slider-bubble">{volumePercent ? volumePercent(volume) : ''}</span>
        </div>
      </div>
      {tools ? <div className="lane-header-buttons">{tools}</div> : null}
      {length ? <span className="mixer-voice-length" title="Voice length">{length}</span> : null}
    </div>
  );
}