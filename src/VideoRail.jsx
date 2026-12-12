// The Mixer video reference rail: the load/replace action beside the lanes,
// while the picture itself sits in the full-width row above the timeline.
// The <video> playback, seek and strip logic stays in MixerVideo; this
// component owns the rail shell, the collapsed tab, the drop zone, the audio
// offer and drag/drop.
import { useRef, useState } from 'react';
import { videoRailWidth, VIDEO_EXTENSIONS, isVideoName, videoRejection } from './mixVideo.js';
import { MUSIC_EXTENSIONS } from './mixLoad.js';

const isFileDrag = (event) => {
  const types = Array.from(event.dataTransfer?.types || []);
  return types.includes('Files') || types.includes('application/x-voice-browser');
};
const isAudioName = (name) => MUSIC_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext));

export function VideoRail({ url, aspect, expanded, onExpandedChange, maxHeight, onReplace, onLoadMusic, dragRef }) {
  const fileInputRef = useRef(null);
  const [offer, setOffer] = useState(null);
  const [localError, setLocalError] = useState('');
  const [dropActive, setDropActive] = useState(false);
  const dragDepthRef = useRef(0);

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
      dragDepthRef.current += 1;
      setDropActive(true);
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
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDropActive(false);
    },
    onDrop: async (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = 0;
      setDropActive(false);
      const browserDrop = Array.from(event.dataTransfer.types || []).includes('application/x-voice-browser');
      if (!browserDrop) {
        await handleFiles(event.dataTransfer.files, allowMusicOffer);
        return;
      }
      const handles = dragRef?.current?.handles || [];
      const files = [];
      for (const handle of handles) {
        try {
          files.push(await handle.getFile());
        } catch (error) {
          setLocalError(error && error.message ? error.message : 'Could not read the dropped browser file.');
          return;
        }
      }
      await handleFiles(files, allowMusicOffer);
    },
  };

  if (!hasVideo && !expanded) {
    return (
      <button
        type="button"
        className={'video-rail video-rail-collapsed' + (dropActive ? ' video-rail-drop-active' : '')}
        onClick={() => onExpandedChange(true)}
        aria-label="Show the video reference"
        title="Show the video reference"
        {...dragHandlers}
      >
        <svg className="video-rail-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="2" />
          <path d="M10 9l5 3-5 3V9z" />
        </svg>
        <span>{dropActive ? 'Drop video' : 'Video'}</span>
      </button>
    );
  }

  return (
    <div
      className={'video-rail ' + (hasVideo ? 'is-loaded' : 'is-empty') + (dropActive ? ' video-rail-drop-active' : '')}
      style={{ '--video-rail-width': railWidth + 'px', maxHeight: maxHeight ? maxHeight + 'px' : undefined }}
    >
      <div
        className={'video-rail-panel' + (hasVideo ? ' is-loaded' : ' is-empty')}
        {...dragHandlers}
      >
        {hasVideo ? (
          <>
            <div className="video-rail-head">
              <div className="video-rail-actions">
                <button type="button" className="video-rail-action" onClick={openPicker} title="Replace the video reference">Replace video</button>
              </div>
            </div>
            <div className="video-rail-drop video-rail-drop-replace">Drop video here to replace</div>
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