// The Mixer video reference rail: the picture and its load/replace action,
// beside the lanes instead of above the timeline. The <video> playback, seek
// and strip logic stays in MixerVideo; this component owns the rail shell, the
// collapsed tab, the drop zone, the audio offer and drag/drop.
import { useRef, useState } from 'react';
import { MixerVideo } from './MixerVideo.jsx';
import { videoRailWidth, VIDEO_EXTENSIONS, isVideoName, videoRejection } from './mixVideo.js';
import { MUSIC_EXTENSIONS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';

const isFileDrag = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');
const isAudioName = (name) => MUSIC_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext));
const offsetText = (seconds) => {
  if (!Number.isFinite(seconds)) return '0.00 s';
  return (seconds > 0 ? '+' : '') + seconds.toFixed(2) + ' s';
};

export function VideoRail({
  url, name, durationSec, offsetSec, positionSec, playing, visible,
  caption, audioRemoved, stripActive, error, aspect, expanded, onExpandedChange, maxHeight,
  onMetadata, onPlayError, onReplace, onLoadMusic,
  onExportSrt, canExportSrt,
  onStripPointerDown, onStripPointerMove, onStripPointerUp, onStripPointerCancel, onStripDoubleClick,
}) {
  const fileInputRef = useRef(null);
  const [offer, setOffer] = useState(null);
  const [localError, setLocalError] = useState('');

  const hasVideo = Boolean(url);
  const allowMusicOffer = !hasVideo;
  const railWidth = hasVideo ? videoRailWidth(aspect) : 280;
  const accept = hasVideo
    ? VIDEO_EXTENSIONS.join(',')
    : [...VIDEO_EXTENSIONS, ...MUSIC_EXTENSIONS].join(',');

  const handleFiles = async (files, allowOffer) => {
    const list = Array.from(files || []);
    if (list.length !== 1) {
      setOffer(null);
      setLocalError('Drop one video file at a time.');
      return;
    }
    const file = list[0];
    if (isVideoName(file.name)) {
      setOffer(null);
      setLocalError('');
      await onReplace(file);
      return;
    }
    if (allowOffer && isAudioName(file.name)) {
      setOffer(file);
      setLocalError('');
      return;
    }
    setOffer(null);
    setLocalError(videoRejection(file.name, file.size));
  };

  const openPicker = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const onFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    handleFiles(files, allowMusicOffer);
  };

  const dragHandlers = {
    onDragEnter: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onDragOver: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'copy';
    },
    onDragLeave: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onDrop: async (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      await handleFiles(event.dataTransfer.files, allowMusicOffer);
    },
  };

  if (!hasVideo && !expanded) {
    return (
      <button
        type="button"
        className="video-rail video-rail-collapsed"
        onClick={() => onExpandedChange(true)}
        aria-label="Show the video reference"
        title="Show the video reference"
        {...dragHandlers}
      >
        <svg className="video-rail-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="2" />
          <path d="M10 9l5 3-5 3V9z" />
        </svg>
        <span>Video</span>
      </button>
    );
  }

  return (
    <div
      className={'video-rail ' + (hasVideo ? 'is-loaded' : 'is-empty')}
      style={{ '--video-rail-width': railWidth + 'px', maxHeight: maxHeight ? maxHeight + 'px' : undefined }}
    >
      <div
        className={'video-rail-panel' + (hasVideo ? ' is-loaded' : ' is-empty')}
        {...dragHandlers}
      >
        {hasVideo ? (
          <>
            <div className="video-rail-head">
              <div className="video-rail-name" title={name}>{name}</div>
              <div className="video-rail-facts">
                <span>Offset {offsetText(offsetSec)}</span>
                <span>Duration {formatTime(durationSec, 1)}</span>
              </div>
              <button type="button" className="video-rail-action" onClick={openPicker} title="Replace the video reference">Replace video</button>
              <button type="button" className="video-rail-action" disabled={!canExportSrt} title={canExportSrt ? 'Export the voice captions as an SRT file' : 'Load a video first.'} onClick={onExportSrt}>Export SRT</button>
            </div>
            <div className="video-rail-scroll">
              <MixerVideo
                url={url}
                name={name}
                durationSec={durationSec}
                offsetSec={offsetSec}
                positionSec={positionSec}
                playing={playing}
                visible={visible}
                caption={caption}
                audioRemoved={audioRemoved}
                stripActive={stripActive}
                error={error}
                onMetadata={onMetadata}
                onPlayError={onPlayError}
                onStripPointerDown={onStripPointerDown}
                onStripPointerMove={onStripPointerMove}
                onStripPointerUp={onStripPointerUp}
                onStripPointerCancel={onStripPointerCancel}
                onStripDoubleClick={onStripDoubleClick}
              />
            </div>
          </>
        ) : (
          <div className="video-rail-drop">
            <div className="video-rail-drop-title">Drop video here</div>
            <button type="button" className="video-rail-action" onClick={openPicker}>Load video</button>
            {offer ? (
              <div className="video-rail-offer" role="status">
                <span>This is audio — load as music?</span>
                <button type="button" onClick={() => { const file = offer; setOffer(null); onLoadMusic(file); }}>Load as music</button>
                <button type="button" onClick={() => setOffer(null)}>Cancel</button>
              </div>
            ) : null}
          </div>
        )}
        {localError ? <div className="video-rail-error" role="alert">{localError}</div> : null}
        <input ref={fileInputRef} type="file" accept={accept} style={{ display: 'none' }} onChange={onFileChange} />
      </div>
    </div>
  );
}