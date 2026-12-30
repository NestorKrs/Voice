import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { preferredPart } from './scopeParts.js';
import { sfxRowLayout } from './mixSfxRows.js';
import { loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';
import { buildPeaks } from './waveformPeaks.js';
import { snapToQuiet } from './clipSnap.js';
import { fullView, clampView, zoomAt, wheelFactor, panByPixels, ensureVisible, MIN_SPAN, isFullView } from './clipView.js';
import { DEFAULT_PARAMS, normalizeParams } from './mixPlan.js';
import { duckEnvelope, combineDuck, alignDuckToMix, resampleMono, gainAtSample } from './mixDuck.js';
import { videoWidthPx as computeVideoWidthPx } from './mixVideoWidth.js';
import { createMixEngine } from './mixEngine.js';
import { clampTrim, MIN_TRIM_SECONDS } from './mixTrim.js';
import { createHistory, push, redo, undo } from './mixHistory.js';
import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from './mixDrag.js';
import { clipLayout } from './mixLayout.js';
import { drawVoiceLane, drawRuler, drawSfxLane } from './mixerDraw.js';
import { renderMix } from './mixExport.js';
import { markerOverlay } from './markerOverlay.js';
import { mixSeconds, clipEndSec } from './mixTimeline.js';
import { MAX_TOTAL_SECONDS, addClip, updateClip, removeClips, moveClips, duplicateClips, validatePlacement, pruneSources, effectiveTracks, mixEnd, clipLength } from './mixClips.js';
import { placeClip } from './mixer/placeClip.js';
import { prepareBatch } from './mixer/prepareBatch.js';
import { edgeCropMove } from './mixEdgeCrop.js';
import { encodeWav } from './chunkDownload.js';
import PushButton from './blender/PushButton.jsx';
import BlenderIcon from './blender/BlenderIcon.jsx';
import { pushStems } from './blender/pushStems.js';
import { encodeMp3, floatToInt16 } from './mp3Encoder.js';
import { uniqueNames } from './clipSlices.js';
import { normalizeRange, setIn, setOut, clearRange, loopTarget, startPosition, sliceRange, rangeSuffix } from './mixRange.js';
import { AudioLibrary } from './AudioLibrary.jsx';
import ChunkStrip from './ChunkStrip.jsx';
import { MixerVideo, VideoAudioLane } from './MixerVideo.jsx';
import { VideoPanelBoundary } from './VideoPanelBoundary.jsx';
import { VideoStrip } from './VideoRail.jsx';
import { isVideoName, videoRejection, videoSplitRejection, MAX_VIDEO_SPLIT_SECONDS, VIDEO_EXTENSIONS } from './mixVideo.js';
import { isPortraitVideo, portraitFillWidthPx, VIDEO_PANEL_MIN_WIDTH_PX } from './videoSizing.js';
import { createClipTextMapper } from './clipText.js';
import { findSilences } from './silenceMap.js';
import { charWeights, sentenceRanges } from './highlight.js';
import { alignTimeMap } from './alignMap.js';
import { buildMixerCues, buildMixerSrt, srtUnavailableReason } from './srt.js';
import { EDITOR_COLORS } from './editorColors.js';
import { timeFromX } from './mixerTime.js';
import { createPlayheadDrag } from './mixerGestures.js';
import { normalizeBox, boxExceeded, hitItems, mergeSelection, isInteractiveTarget, boxStyle } from './mixBoxSelect.js';
import { readMixerPosition, restoreMixerPosition, writeMixerPosition } from './mixPositionStore.js';
import { arrangeClips, arrangedSeconds, defaultLayout, MAX_ARRANGED_SECONDS } from './mixArrange.js';
import MixerBlocks from './MixerBlocks.jsx';
import { readSnapshot, takeSnapshot } from './mixSession.js';
import { createMixStore } from './mixStore.js';
import { fromSavedMix, toSavedMix } from './mixSaveModel.js';
import { buildV2Record, prepareSave, restoreV2 } from './mixSaveV2.js';

const DRAG_THRESHOLD_PX = 4;
const POSITION_COMMIT_MS = 250;

const signedOffsetText = (seconds) => {
  if (!Number.isFinite(seconds)) return '';
  return (seconds > 0 ? '+' : '') + seconds.toFixed(2) + ' s';
};

// SFX lane layout constants are gone: every effect is a clip on track 2 or 3
// and its row is track - 2.
const round3 = (value) => Math.round(value * 1000) / 1000;

const MUTE_ICON = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M23 9l-6 6M17 9l6 6" /></svg>
);
const UNMUTE_ICON = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.54 8.46a5 5 0 010 7.07" /></svg>
);

// One lane header for the Mixer: label, a 24px mute button, the volume slider
// and its percent, all on one line. The parent owns the value and the handlers;
// pure presentational.
function MixerHead({ label, muted = false, volume = 1, onToggleMute, onVolumeChange, volumeDisabled = false, volumeAriaLabel = 'Volume', muteLabel = 'Mute', unmuteLabel = 'Unmute', tools = null }) {
  return (
    <div className={'edit-lane-head mixer-lane-head-line'}>
      {label ? <span className="mixer-track-head-name">{label}</span> : null}
      <div className="mixer-head-row">
        <button
          type="button"
          className={'icon-btn edit-tool mixer-head-mute' + (muted ? ' play-active' : '')}
          aria-label={muted ? unmuteLabel : muteLabel}
          aria-pressed={muted}
          title={muted ? unmuteLabel : muteLabel}
          onClick={onToggleMute}
        >{muted ? MUTE_ICON : UNMUTE_ICON}</button>
        {tools}
        <div className={'pill-slider mixer-volume' + (muted ? ' mixer-volume-muted' : '')} style={{ '--val': volume / 1.5 }}>
          <input type="range" min="0" max="1.5" step="0.01" value={volume} disabled={volumeDisabled} onChange={(event) => onVolumeChange && onVolumeChange(Number(event.target.value))} aria-label={volumeAriaLabel} />
        </div>
      </div>
    </div>
  );
}

export default function MixerPanel({ scopeOptions, loadVoice, logEvent, controlRef, onTransport, volume = 1, headSlot = null, saveFile = null, downloadFormat = 'mp3', sessionRef = null, chunkTexts = null, pushedClips = [], pushedClipsRate = null, projectId = null, pushedClipsScope = null, mixerFullscreenError = '', onToggleMixerFullscreen = null, onVideoAvailabilityChange = null, cutMarkers = { samples: [], rate: 1 }, scopeValue = null, onScopeChange = null }) {
  // A snapshot written by the previous mount's unmount cleanup is the initial
  // state, never an effect. It is read once and the ref cleared so a later
  // mount cannot inherit it twice.
  const restoredRef = useRef(undefined);
  if (restoredRef.current === undefined) {
    restoredRef.current = sessionRef && sessionRef.current ? readSnapshot(sessionRef.current) : null;
    if (sessionRef) sessionRef.current = null;
  }
  const restoredSnapshot = restoredRef.current;
  const restoredVoice = restoredSnapshot && restoredSnapshot.voice
    ? {
      samples: restoredSnapshot.voice.samples,
      rate: restoredSnapshot.voice.rate,
      offsets: restoredSnapshot.voice.offsets || null,
      indexes: restoredSnapshot.voice.indexes || null,
    }
    : null;
  const [localScope, setLocalScope] = useState(null);
  const scope = scopeValue ?? localScope ?? (restoredSnapshot && restoredSnapshot.scope !== 'all' && restoredSnapshot.scope !== 'ready' ? restoredSnapshot.scope : preferredPart(scopeOptions));
  const applyScope = (value) => { setLocalScope(value); if (onScopeChange) onScopeChange(value); };
  const [, setVoiceText] = useState(restoredSnapshot && restoredSnapshot.voiceInfo ? formatTime(restoredSnapshot.voiceInfo.total, restoredSnapshot.voiceInfo.rate) : '');
  const [blockOffsets, setBlockOffsets] = useState([]);
  const blockOffsetsRef = useRef([]);
  const clipsSourceRef = useRef(null);
  const clipsDefaultRef = useRef([]);
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [stemsPushing, setStemsPushing] = useState(false);
  const [voiceInfo, setVoiceInfo] = useState(restoredSnapshot ? restoredSnapshot.voiceInfo : null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [redraw, setRedraw] = useState(0);
  const [stageRowWidth, setStageRowWidth] = useState(0);
  const [params, setParams] = useState(() => normalizeParams(restoredSnapshot ? restoredSnapshot.params : DEFAULT_PARAMS));
  const [playing, setPlaying] = useState(false);
  const [range, setRange] = useState(restoredSnapshot ? restoredSnapshot.range : null);
  const [loopPlay, setLoopPlay] = useState(restoredSnapshot ? restoredSnapshot.loopPlay : false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const audioLibraryRef = useRef(null);
  const libraryHostRef = useRef(null);
  const [libraryHeight, setLibraryHeight] = useState(0);
  useEffect(() => {
    const el = libraryHostRef.current;
    if (!el) return undefined;
    const measure = () => setLibraryHeight(el.offsetHeight);
    measure();
    if (!libraryOpen) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [libraryOpen]);
  const [position, setPosition] = useState(restoredSnapshot ? restoredSnapshot.position : 0);
  const [scrubShowsPlayhead, setScrubShowingPlayhead] = useState(false);
  const [, setDropActive] = useState(false);
  const [clips, setClips] = useState(restoredSnapshot && Array.isArray(restoredSnapshot.clips) ? restoredSnapshot.clips : []);
  const [tracks, setTracks] = useState(() => {
    const restored = restoredSnapshot && Array.isArray(restoredSnapshot.tracks) ? restoredSnapshot.tracks : null;
    // A saved mix can still carry lanes 5-6; the saved list keeps them, and the
    // lanes that render are 1-4 plus any of 5-6 with a clip on them.
    if (restored) return restored.filter((entry) => entry && Number.isInteger(entry.track) && entry.track >= 1 && entry.track <= 6).slice(0, 6);
    return Array.from({ length: 4 }, (_, index) => ({ track: index + 1, volume: 1, mute: false, loop: false, duck: false }));
  });
  const visibleTracks = effectiveTracks(tracks, clips);
  const visibleTrackNumbers = new Set(visibleTracks.map((track) => track.track));
  const [clipSelectedIds, setClipSelectedIds] = useState([]);
  const plainClickRef = useRef(false);
  const [musicSelected, setMusicSelected] = useState(false);
  const hasSelectionRef = useRef(false);
  useEffect(() => { hasSelectionRef.current = clipSelectedIds.length > 0 || musicSelected; }, [clipSelectedIds, musicSelected]);
  const [libraryRendered, setLibraryRendered] = useState(true);
  // True only when the bar or its chevron opened the panel; F opens it without
  // moving focus into the filter, so the next F closes it instead of typing.
  const libraryFocusViaBarRef = useRef(false);
  useEffect(() => {
    if (libraryOpen) {
      if (libraryFocusViaBarRef.current && audioLibraryRef.current && typeof audioLibraryRef.current.focusFilter === 'function') {
        audioLibraryRef.current.focusFilter();
      }
    } else {
      audioLibraryRef.current?.focusBar?.();
    }
  }, [libraryOpen, libraryRendered]);
  useEffect(() => {
    if (libraryOpen) setLibraryRendered(true);
  }, [libraryOpen]);
  useEffect(() => {
    const onLibraryKeyDown = (event) => {
      const isF = event.key === 'f' || event.key === 'F';
      if (!isF || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      const inLibrary = target instanceof HTMLElement && Boolean(target.closest('.audio-library'));
      const tag = target?.tagName;
      if (!inLibrary && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable)) return;
      libraryFocusViaBarRef.current = false;
      event.preventDefault();
      event.stopPropagation();
      setLibraryOpen((value) => !value);
    };
    const onLibraryClick = (event) => {
      const target = event.target;
      libraryFocusViaBarRef.current = target instanceof Element && Boolean(target.closest('.lib-bar-main, .lib-chevron'));
    };
    document.addEventListener('keydown', onLibraryKeyDown, true);
    document.addEventListener('click', onLibraryClick, true);
    return () => {
      document.removeEventListener('keydown', onLibraryKeyDown, true);
      document.removeEventListener('click', onLibraryClick, true);
    };
  }, []);
  const [rangeArea, setRangeArea] = useState(null);
  const [videoStripBox, setVideoStripBox] = useState(null);
  const [dockOffset, setDockOffset] = useState(0);
  const [dockHeight, setDockHeight] = useState(0);
  const [portraitPanelWidth, setPortraitPanelWidth] = useState(null);
  const [playheadBottom, setPlayheadBottom] = useState(null);
  const [boxRect, setBoxRect] = useState(null);
  const [trackDropActive, setTrackDropActive] = useState([]);
  // The track a single clip is being dragged onto while the pointer is down;
  // null when the pointer is over the clip's own track or outside a lane.
  const [dragOverTrack, setDragOverTrack] = useState(null);
  const [sfxPreview, setSfxPreview] = useState(null);
  const [voiceOffsets, setVoiceOffsets] = useState(restoredSnapshot && restoredSnapshot.voice ? restoredSnapshot.voice.offsets || null : null);
  const [voiceIndexes, setVoiceIndexes] = useState(restoredSnapshot && restoredSnapshot.voice ? restoredSnapshot.voice.indexes || null : null);
  const [videoUrl, setVideoUrl] = useState(() => restoredSnapshot && restoredSnapshot.videoFile ? URL.createObjectURL(restoredSnapshot.videoFile) : null);
  const [videoName, setVideoName] = useState(restoredSnapshot ? restoredSnapshot.videoName || '' : '');
  const [videoDuration, setVideoDuration] = useState(restoredSnapshot ? restoredSnapshot.videoDuration || 0 : 0);
  const [videoWidthPx, setVideoWidthPx] = useState(0);
  const [videoHeightPx, setVideoHeightPx] = useState(0);
  const [videoOffset, setVideoOffset] = useState(restoredSnapshot ? restoredSnapshot.videoOffset || 0 : 0);
  const [videoMuted, setVideoMuted] = useState(restoredSnapshot ? Boolean(restoredSnapshot.videoMuted) : false);
  const [videoVolume, setVideoVolume] = useState(restoredSnapshot ? restoredSnapshot.videoVolume ?? 1 : 1);
  const [videoAudioRemoved, setVideoAudioRemoved] = useState(restoredSnapshot ? Boolean(restoredSnapshot.videoAudioRemoved) : false);
  const [videoAudioInfo, setVideoAudioInfo] = useState(null);
  const [videoAudioError, setVideoAudioError] = useState('');
  const [videoDockWidth, setVideoDockWidth] = useState(420);
  const [videoFullscreen, setVideoFullscreen] = useState(false);
  const [videoLoop, setVideoLoop] = useState(false);
  const [dockDragOver, setDockDragOver] = useState(false);
  // The split waits for the metadata duration, so the duration lives in a ref
  // next to the state. The request token ignores a split that started before
  // a replace or remove.
  const videoDurationRef = useRef(restoredSnapshot ? restoredSnapshot.videoDuration || 0 : 0);
  const videoStageRef = useRef(null);
  const stageRowWidthRef = useRef(0);
  const stageRowRef = useRef(null);
  const videoSplitStartedRef = useRef(false);
  const videoSplitRequestRef = useRef(0);
  // The panel owns the video object URL: replace and remove revoke the old
  // URL, and a real unmount revokes the current one. MixerVideo must not
  // revoke on unmount: the rail remounts this element without a new URL, and
  // a revoke there would kill a blob the panel is still serving.
  const videoUrlRef = useRef(videoUrl);
  const panelMountedRef = useRef(false);
  useEffect(() => { videoUrlRef.current = videoUrl; }, [videoUrl]);
  useEffect(() => {
    panelMountedRef.current = true;
    return () => {
      panelMountedRef.current = false;
      setTimeout(() => {
        if (panelMountedRef.current || !videoUrlRef.current) return;
        URL.revokeObjectURL(videoUrlRef.current);
      }, 0);
    };
  }, []);
  const voiceLastGainRef = useRef(params.voiceGain || 1);
  const boxGestureRef = useRef(null);
  const boxCancelRef = useRef(null);
  const suppressBlockClickRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const clickHandlerRef = useRef(null);
  const boxLogCountRef = useRef(0);
  const dragDepthRef = useRef(0);
  const buffersRef = useRef(restoredSnapshot && restoredSnapshot.buffers ? new Map(restoredSnapshot.buffers) : new Map());
  const clipSeqRef = useRef(0);
  const sourceSeqRef = useRef(0);
  // The music is a track-1 clip like every other clip; its decoded buffer is
  // keyed by the clip sourceId, and the trim/offset/fades/loop/duck live on
  // the clip so history, save and restore all see one object.
  const musicClip = clips.find((clip) => clip.id === 'music' && clip.track === 1) || null;
  const musicEntry = musicClip ? buffersRef.current.get('music') : null;
  const musicInfo = musicClip && musicEntry
    ? { name: musicEntry.name, peaks: musicEntry.peaks, samples: musicEntry.channels[0], total: musicEntry.seconds, rate: musicEntry.rate }
    : null;
  const musicTrim = musicClip ? { startSec: musicClip.trimStartSec, endSec: musicClip.trimEndSec } : null;
  const sfxLaneRef = useRef(null);
  const sfxFileRef = useRef(null);
  const sfxDragRef = useRef(null);
  const trackLaneRefs = useRef(new Map());
  const trackFileRefs = useRef(new Map());
  const sfxCanvasRefs = useRef(new Map());
  const voiceRef = useRef(restoredVoice);
  const duckEnvRef = useRef(null);
  const duckEnvVersionRef = useRef(0);
  // The video element's own audio graph (created once per element, independent
  // of the mix engine so a music reload does not recreate it). The video
  // duck gain and volume gain live here and are updated from the engine clock.
  const videoCtxRef = useRef(null);
  const videoSourceRef = useRef(null);
  const videoDuckGainRef = useRef(null);
  const videoVolumeGainRef = useRef(null);
  const [videoNode, setVideoNode] = useState(null);
  const videoAudioRef = useRef(null);
  const videoAudioVersionRef = useRef(0);
  const videoDuckEnvRef = useRef(null);
  const videoMixAudioRef = useRef(null);
  const combinedDuckRef = useRef(null);
  const historyRef = useRef(restoredSnapshot && restoredSnapshot.history ? restoredSnapshot.history : createHistory(null));
  const fileRef = useRef(null);
  const rootRef = useRef(null);
  const voiceCanvasRef = useRef(null);
  const rulerCanvasRef = useRef(null);
  const timelineRef = useRef(null);
  const dockRef = useRef(null);
  const portraitAppliedRef = useRef('');
  const lanesRef = useRef(null);
  const voiceRequestRef = useRef(0);
  const musicRequestRef = useRef(0);
  const lastGoodScopeRef = useRef('');
  const pendingSeekRef = useRef(restoredSnapshot ? restoredSnapshot.position : 0);
  const pendingMixerViewRef = useRef(restoredSnapshot && restoredSnapshot.mixView ? { view: restoredSnapshot.mixView, positionSec: restoredSnapshot.position, rate: restoredSnapshot.voice ? restoredSnapshot.voice.rate : 0 } : null);
  const restoreMixerViewRef = useRef(Boolean(restoredSnapshot && restoredSnapshot.mixView));
  const skipMixerSaveRef = useRef(Boolean(restoredSnapshot));
  const mixStoreRef = useRef(null);
  const mixSaveTimerRef = useRef(null);
  const restoreProjectRef = useRef(null);
  const initialProjectRef = useRef(projectId);
  const pendingSavedRef = useRef(null);
  const lastSavedContentRef = useRef('');
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  const voiceInfoRef = useRef(voiceInfo);
  voiceInfoRef.current = voiceInfo;
  const engineRef = useRef(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const rangeRef = useRef(null);
  rangeRef.current = range;
  const loopPlayRef = useRef(false);
  loopPlayRef.current = loopPlay;
  const mixSecRef = useRef(0);
  const rangeDragRef = useRef(null);
  const rangeHandleDragRef = useRef(null);
  const onTransportRef = useRef(onTransport);
  onTransportRef.current = onTransport;
  const lastSentRef = useRef(0);
  const dragRef = useRef(null);
  const panRef = useRef(null);
  const midPanRef = useRef(null);
  const playheadDragRef = useRef(null);
  const playheadRef = useRef(null);
  const playheadHandleRef = useRef(null);
  const readoutRef = useRef(null);
  const lanesWrapRef = useRef(null);
  const zoomInRef = useRef(null);
  const zoomOutRef = useRef(null);
  // The range tint and its zoom button stop at the bottom edge of the last lane
  // (VIDEO when a video exists, otherwise the last track lane), not under
  // its controls row. Measured against the lanes wrap so a taller warning row
  // or a resized panel cannot push the range lower.
  useLayoutEffect(() => {
    const measure = () => {
      const wrap = lanesWrapRef.current;
      const lanes = lanesRef.current;
      const laneTrack = videoUrl ? lanes.lastElementChild : null;
      const laneEl = videoUrl ? (laneTrack && laneTrack.children[1]) : (lanes.lastElementChild && lanes.lastElementChild.lastElementChild && lanes.lastElementChild.lastElementChild.children[1]);
      if (!wrap || !lanes || !laneEl) return;
      const wrapRect = wrap.getBoundingClientRect();
      const lanesRect = lanes.getBoundingClientRect();
      const laneRect = laneEl.getBoundingClientRect();
      const rangeLaneRect = videoUrl && laneTrack ? laneTrack.getBoundingClientRect() : laneRect;
      const top = lanesRect.top - wrapRect.top;
      const bottom = wrapRect.bottom - laneRect.bottom;
      const rangeBottom = wrapRect.bottom - rangeLaneRect.bottom;
      setRangeArea((prev) => (prev && prev.top === top && prev.bottom === rangeBottom ? prev : { top, bottom: rangeBottom }));
      setPlayheadBottom((prev) => (prev === bottom ? prev : bottom));
      const voiceTrack = lanes.firstElementChild;
      const voiceLane = voiceTrack && voiceTrack.children[1];
      if (!voiceLane) return;
      const voiceRect = voiceLane.getBoundingClientRect();
      const timeline = timelineRef.current;
      setDockOffset(timeline ? Math.max(0, Math.round(voiceRect.top - timeline.getBoundingClientRect().top)) : 0);
      if (!videoUrl) {
        setDockHeight(0);
        const lastLaneEl = lanes.lastElementChild && lanes.lastElementChild.lastElementChild && lanes.lastElementChild.lastElementChild.children[1];
        if (timeline && lastLaneEl) {
          const timelineRect = timeline.getBoundingClientRect();
          const lastRect = lastLaneEl.getBoundingClientRect();
          const stripTop = voiceRect.top - timelineRect.top;
          const stripHeight = lastRect.bottom - voiceRect.top;
          setVideoStripBox((prev) => (prev && prev.top === stripTop && prev.height === stripHeight ? prev : { top: stripTop, height: stripHeight }));
        }
        setPortraitPanelWidth((prev) => (prev === null ? prev : null));
        return;
      }
      if (!isPortraitVideo(videoWidthPx, videoHeightPx)) {
        const dockEl = dockRef.current;
        setDockHeight(dockEl ? lanesRect.height : 0);
        setPortraitPanelWidth((prev) => (prev === null ? prev : null));
        return;
      }
      const dock = dockRef.current;
      setDockHeight(dock ? lanesRect.height : 0);
      const lastTrack = lanes.lastElementChild;
      const lastLane = lastTrack && lastTrack.children[1];
      if (!dock || !lastLane) return;
      const lastRect = lastLane.getBoundingClientRect();
      const styles = getComputedStyle(dock);
      const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
      const padY = (parseFloat(styles.paddingTop) || 0) + (parseFloat(styles.paddingBottom) || 0);
      const gap = parseFloat(styles.rowGap) || 0;
      let chrome = padY;
      for (const child of dock.children) {
        if (!child.classList.contains('mixer-video-stage')) chrome += child.getBoundingClientRect().height;
      }
      chrome += gap * Math.max(0, dock.children.length - 1);
      const captionEl = dock.querySelector('.mixer-video-caption');
      if (captionEl) chrome += captionEl.getBoundingClientRect().height + (parseFloat(getComputedStyle(captionEl).marginTop) || 0);
      const frameErrEl = dock.querySelector('.mixer-video-error');
      if (frameErrEl) chrome += frameErrEl.getBoundingClientRect().height;
      const frameWidth = portraitFillWidthPx({ videoWidth: videoWidthPx, videoHeight: videoHeightPx, availableHeightPx: (lastRect.bottom - voiceRect.top) - chrome });
      if (frameWidth === null) return;
      const panelWidth = Math.max(VIDEO_PANEL_MIN_WIDTH_PX, frameWidth + padX);
      setPortraitPanelWidth((prev) => (prev === panelWidth ? prev : panelWidth));
      const key = [videoUrl, videoWidthPx, videoHeightPx].join('|');
      if (portraitAppliedRef.current !== key) {
        portraitAppliedRef.current = key;
        setVideoDockWidth(100);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [redraw, videoUrl, voiceInfo, musicInfo, videoWidthPx, videoHeightPx]);

  // The app needs to know whether the Mixer has a video so its global
  // Ctrl+Shift+Space can stay on the text fullscreen when there is none.
  useEffect(() => {
    if (onVideoAvailabilityChange) onVideoAvailabilityChange(Boolean(videoUrl));
  }, [videoUrl, onVideoAvailabilityChange]);

  // Ctrl+Shift+Space toggles the video full screen while a video is loaded.
  // The app's window listener skips the text toggle in that case, so only
  // the Mixer acts. With no video this effect does nothing and the text
  // fullscreen behaviour is unchanged.
  useEffect(() => {
    if (!videoUrl) return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault();
        if (onToggleMixerFullscreen) onToggleMixerFullscreen();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [videoUrl, onToggleMixerFullscreen]);

  const suppressSeekRef = useRef(false);

  const statusTimerRef = useRef(null);
  const clearSelection = () => { setClipSelectedIds([]); setMusicSelected(false); };

  // Box-select: client-pixel box on the lanes, fresh DOM rects per move.
  const boxItems = () => {
    const root = rootRef.current;
    if (!root) return [];
    const items = [];
    for (const element of root.querySelectorAll('.mixer-sfx-block')) {
      const id = element.dataset.id;
      const rect = id ? element.getBoundingClientRect() : null;
      if (!id || !rect || rect.width <= 0 || rect.height <= 0) continue;
      items.push({ id, kind: 'sfx', rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } });
    }
    return items;
  };

  const applyBoxHits = (hits, additive) => {
    if (additive) {
      setClipSelectedIds((current) => mergeSelection(current, hits, true));
    } else {
      setClipSelectedIds(hits);
    }
  };

  const isIgnoredTarget = (target) => {
    if (!(target instanceof Element)) return true;
    if (target.closest('[data-no-box]')) return true;
    if (target.closest('.statusbar, .drawer, .playerbar')) return true;
    if (target.closest('[draggable="true"]')) return true;
    if (target.closest('.mixer-sfx-block, .mixer-trim-handle, .mixer-fade-handle, .mixer-fade-strip, .mixer-ruler, .mixer-volume')) return true;
    return isInteractiveTarget(target.tagName, target.getAttribute('role'), {
      contentEditable: target.isContentEditable,
      noBox: Boolean(target.closest('[data-no-box]')),
    });
  };

  const isNativeScrollbar = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return false;
    if (target !== document.documentElement && target !== document.body) return false;
    return event.clientX >= window.innerWidth - 12 || event.clientY >= window.innerHeight - 12;
  };

  const suppressNextClick = () => {
    if (suppressNextClickRef.current && clickHandlerRef.current) return;
    suppressNextClickRef.current = true;
    const onClick = (event) => {
      if (!suppressNextClickRef.current) return;
      suppressNextClickRef.current = false;
      document.removeEventListener('click', onClick, true);
      clickHandlerRef.current = null;
      event.stopPropagation();
    };
    clickHandlerRef.current = onClick;
    document.addEventListener('click', onClick, true);
    setTimeout(() => {
      if (clickHandlerRef.current === onClick) {
        document.removeEventListener('click', onClick, true);
        clickHandlerRef.current = null;
      }
      suppressNextClickRef.current = false;
    }, 0);
  };

  const boxLog = (message) => {
    if (boxLogCountRef.current >= 40) return;
    boxLogCountRef.current += 1;
    logEvent(message);
  };

  const boxIgnoreReason = (target, event) => {
    if (event.button !== 0) return 'button';
    if (!event.isPrimary) return 'primary';
    if (boxGestureRef.current || dragRef.current || sfxDragRef.current || panRef.current || midPanRef.current || rangeDragRef.current || rangeHandleDragRef.current) return 'active-drag';
    if (event.shiftKey && target instanceof Element && target.closest('.mixer-lane') && !target.closest('.mixer-ruler')) return 'shift-scrub';
    if (!(target instanceof Element)) return 'other';
    if (target.closest('.mixer-sfx-block')) return 'block';
    if (!target.closest('.mixer-lane')) return 'not-sfx';
    if (target.closest('.mixer-trim-handle, .mixer-fade-handle')) return 'handle';
    if (target.closest('.mixer-ruler')) return 'ruler';
    if (target.closest('.mixer-fade-strip, .mixer-volume, .statusbar, .drawer, .playerbar')) return 'panel';
    if (target.closest('[data-no-box]') || target.closest('[draggable="true"]')) return 'other';
    if (isInteractiveTarget(target.tagName, target.getAttribute('role'), {
      contentEditable: target.isContentEditable,
      noBox: Boolean(target.closest('[data-no-box]')),
    })) return 'interactive';
    if (isNativeScrollbar(event)) return 'other';
    return null;
  };

  useEffect(() => {
    const onDocumentPointerDown = (event) => {
      if (event.target instanceof HTMLElement && !event.target.closest('input[type="range"]')) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.tagName === 'INPUT' && (active.getAttribute('type') || 'text').toLowerCase() === 'range') active.blur();
      }
      boxLogCountRef.current = 0;
      plainClickRef.current = false;
      const target = event.target;
      boxLog(`box: down button=${event.button} primary=${event.isPrimary} target=${target instanceof Element ? target.tagName + '.' + (target.classList[0] || '') : String(target)}`);
      const reason = boxIgnoreReason(target, event);
      if (reason) {
        boxLog(`box: ignored: ${reason}`);
        return;
      }
      boxGestureRef.current = {
        pointerId: event.pointerId,
        target: event.target,
        startX: event.clientX,
        startY: event.clientY,
        additive: event.shiftKey || event.ctrlKey || event.metaKey,
        moved: false,
      };
      plainClickRef.current = false;
      window.addEventListener('pointermove', onWindowPointerMove, true);
      window.addEventListener('pointerup', onWindowPointerUp, true);
      window.addEventListener('pointercancel', onWindowPointerCancel, true);
    };

    // Clamp the box to the lanes: the press was checked there, but the
    // pointer can leave a lane while the box grows, and a box must never
    // paint or hit outside the lane rows.
    const clampBoxToLanes = (box) => {
      const lane = lanesRef.current;
      if (!lane || !box) return box;
      const rect = lane.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return box;
      const left = Math.max(rect.left, box.left);
      const top = Math.max(rect.top, box.top);
      const right = Math.min(rect.right, box.right);
      const bottom = Math.min(rect.bottom, box.bottom);
      return right > left && bottom > top ? normalizeBox({ x0: left, y0: top, x1: right, y1: bottom }) : null;
    };

    const onWindowPointerMove = (event) => {
      const gesture = boxGestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (!gesture.moved && !boxExceeded(gesture.startX, gesture.startY, event.clientX, event.clientY, 4)) return;
      if (!gesture.moved) {
        gesture.moved = true;
        plainClickRef.current = false;
        document.body.classList.add('mixer-box-dragging');
        event.preventDefault();
        window.getSelection()?.removeAllRanges();
        boxLog('box: start');
      }
      const box = clampBoxToLanes(normalizeBox({ x0: gesture.startX, y0: gesture.startY, x1: event.clientX, y1: event.clientX }));
      if (!box) return;
      setBoxRect(box);
      applyBoxHits(hitItems(box, boxItems()), gesture.additive);
    };

    const endBoxGesture = (event, commit, logEnd = false) => {
      const gesture = boxGestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      boxGestureRef.current = null;
      window.removeEventListener('pointermove', onWindowPointerMove, true);
      window.removeEventListener('pointerup', onWindowPointerUp, true);
      window.removeEventListener('pointercancel', onWindowPointerCancel, true);
      document.body.classList.remove('mixer-box-dragging');
      if (gesture.moved) {
        if (commit) {
          const box = clampBoxToLanes(normalizeBox({ x0: gesture.startX, y0: gesture.startY, x1: event.clientX, y1: event.clientY }));
          const hits = box ? hitItems(box, boxItems()) : [];
          if (box) applyBoxHits(hits, gesture.additive);
          if (logEnd) {
            boxLog(`box: end hits=${hits.length} clips=${hits.length}`);
          }
        }
        suppressNextClick();
      } else {
        const target = gesture.target;
        if (target && !isIgnoredTarget(target) && hasSelectionRef.current) {
          clearSelection();
          if (target.closest && target.closest('.mixer-lane')) plainClickRef.current = true;
        }
        if (logEnd) boxLog('box: end hits=0 clips=0');
      }
      setBoxRect(null);
    };

    const onWindowPointerUp = (event) => endBoxGesture(event, true, true);
    const onWindowPointerCancel = (event) => endBoxGesture(event, false);

    const onDocumentMouseDown = (event) => {
      if (event.button !== 0) return;
      if (isIgnoredTarget(event.target)) return;
      event.preventDefault();
    };

    const onDocumentSelectStart = (event) => {
      if (document.body.classList.contains('mixer-box-dragging')) event.preventDefault();
    };

    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    document.addEventListener('mousedown', onDocumentMouseDown, true);
    document.addEventListener('selectstart', onDocumentSelectStart, true);
    const cancelBox = () => {
      setBoxRect(null);
      if (!boxGestureRef.current) return;
      window.removeEventListener('pointermove', onWindowPointerMove, true);
      window.removeEventListener('pointerup', onWindowPointerUp, true);
      window.removeEventListener('pointercancel', onWindowPointerCancel, true);
      boxGestureRef.current = null;
      document.body.classList.remove('mixer-box-dragging');
    };
    boxCancelRef.current = cancelBox;
    logEvent('box: listener on');
    return () => {
      document.removeEventListener('pointerdown', onDocumentPointerDown, true);
      document.removeEventListener('mousedown', onDocumentMouseDown, true);
      document.removeEventListener('selectstart', onDocumentSelectStart, true);
      window.removeEventListener('pointermove', onWindowPointerMove, true);
      window.removeEventListener('pointerup', onWindowPointerUp, true);
      window.removeEventListener('pointercancel', onWindowPointerCancel, true);
      logEvent('box: listener off');
      if (clickHandlerRef.current) {
        document.removeEventListener('click', clickHandlerRef.current, true);
        clickHandlerRef.current = null;
      }
      suppressNextClickRef.current = false;
      document.body.classList.remove('mixer-box-dragging');
      boxCancelRef.current = null;
      boxGestureRef.current = null;
      setBoxRect(null);
    };
  }, []);

  // Selection follows the data: drop ids whose clips are gone, drop music when it is gone, and clear everything when the voice scope changes.
  const lastScopeRef = useRef(scope);
  useEffect(() => {
    setClipSelectedIds((current) => {
      if (current.length === 0) return current;
      const kept = current.filter((id) => clips.some((clip) => clip.id === id));
      return kept.length === current.length ? current : kept;
    });
    setMusicSelected((current) => (current && musicInfo ? current : false));
    if (lastScopeRef.current !== scope) {
      lastScopeRef.current = scope;
      setClipSelectedIds([]);
      setMusicSelected(false);
    }
  }, [clips, musicInfo, scope]);

  const showStatus = (message, isError) => {
    setStatus(message);
    setStatusError(isError);
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = null;
    if (message && isError) {
      statusTimerRef.current = setTimeout(() => { setStatus(''); setStatusError(false); }, 6000);
    }
  };

  // The music is one track-1 clip. Its buffer is the full decoded file; the
  // clip carries offset, trim, fades, loop and duck, so history, save and
  // restore all see the same object as every other clip.
  const durationSec = voiceInfo ? voiceInfo.total / voiceInfo.rate : 0;
  const musicClipNow = () => clips.find((clip) => clip.id === 'music' && clip.track === 1) || null;

  // The history present is just the clips and tracks; the music has no
  // separate numbers any more. Every history write goes through here so
  // loading/removing music keeps the other clips.
  const mixerPresent = (items = clips, trackList = tracks, rangeValue = rangeRef.current) => ({
    items,
    tracks: trackList,
    range: rangeValue ? { inSec: rangeValue.inSec, outSec: rangeValue.outSec } : null,
  });

  // Every id in the current and undoable clips keeps its decoded buffer, so
  // undo/redo never loses audio; the oldest unused source goes first only
  // past the 900 s decoded budget.
  const liveClipIds = () => {
    const ids = new Set(clips.map((clip) => clip.sourceId || clip.id));
    const history = historyRef.current;
    if (history) {
      for (const snapshot of [history.present, ...history.past, ...history.future]) {
        if (snapshot && Array.isArray(snapshot.items)) snapshot.items.forEach((clip) => ids.add(clip.sourceId || clip.id));
      }
    }
    return ids;
  };

  const pruneBuffers = () => {
    const retained = Array.from(buffersRef.current.entries()).map(([sourceId, entry]) => ({ id: sourceId, seconds: entry.seconds }));
    const dropIds = pruneSources(retained, liveClipIds(), MAX_TOTAL_SECONDS);
    for (const id of dropIds) buffersRef.current.delete(id);
  };

  // Undo/redo replace both the clips and the tracks from the present.
  const applyPresent = (present) => {
    if (!present) return;
    if (Array.isArray(present.items)) setClips(present.items.map((clip) => ({ ...clip })));
    if (Array.isArray(present.tracks)) setTracks(present.tracks.map((entry) => ({ ...entry })));
  };

  // Range edits join the same history: the new present is the current
  // history present with only the range replaced, so music/effects state
  // is never recomputed from possibly stale closures.
  const presentWithRange = (nextRange) => {
    const base = historyRef.current.present && typeof historyRef.current.present === 'object'
      ? historyRef.current.present
      : mixerPresent(undefined, undefined, nextRange);
    return { ...base, range: nextRange ? { inSec: nextRange.inSec, outSec: nextRange.outSec } : null };
  };

  const commitRange = (nextRange) => {
    const current = rangeRef.current;
    const same = (!current && !nextRange) || (current && nextRange && current.inSec === nextRange.inSec && current.outSec === nextRange.outSec);
    if (same) return;
    historyRef.current = push(historyRef.current, presentWithRange(nextRange));
    setHistoryVersion((n) => n + 1);
    setRange(nextRange);
  };

  const pushRangeHistory = () => {
    historyRef.current = push(historyRef.current, presentWithRange(rangeRef.current));
    setHistoryVersion((n) => n + 1);
  };

  const applyRangeFromPresent = (present) => {
    if (present && typeof present === 'object' && 'range' in present) {
      setRange(present.range ? normalizeRange({ inSec: present.range.inSec, outSec: present.range.outSec }, mixSecRef.current) : null);
    }
  };

  const onMixerUndo = () => {
    const next = undo(historyRef.current);
    if (next === historyRef.current) return;
    historyRef.current = next;
    if (next.present) applyPresent(next.present);
    applyRangeFromPresent(next.present);
  };

  const onMixerRedo = () => {
    const next = redo(historyRef.current);
    if (next === historyRef.current) return;
    historyRef.current = next;
    if (next.present) applyPresent(next.present);
    applyRangeFromPresent(next.present);
  };

  // The voice duck envelope, cached with the voice samples/rate. It is the
  // envelope the music combines with the video envelope (see
  // getCombinedDuckEnv) and the one the live and exported video duck uses.
  const getVoiceDuckEnv = () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo) return null;
    const cached = duckEnvRef.current;
    if (cached && cached.samples === voice.samples && cached.rate === voiceInfo.rate) return cached.env;
    const env = duckEnvelope(voice.samples, voiceInfo.rate);
    duckEnvRef.current = { samples: voice.samples, rate: voiceInfo.rate, env };
    duckEnvVersionRef.current += 1;
    return env;
  };

  // The video duck envelope for the current video, voice rate and offset. The
  // video audio is decoded once by splitVideoAudio; this resamples it, computes
  // the envelope and pads it to the mix length (1 outside the video). Cached by
  // input identity so param changes do not resample the video again.
  const getVideoDuckEnv = () => {
    const audio = videoAudioRef.current;
    const voice = voiceRef.current;
    if (!audio || !voice || !voice.samples || !voiceInfo || videoAudioRemoved) return null;
    const key = [videoAudioVersionRef.current, audio.sampleRate, videoOffset, voiceInfo.rate, voice.samples.length].join('|');
    const cached = videoDuckEnvRef.current;
    if (cached && cached.key === key) return cached.env;
    const env = alignDuckToMix(audio.channels, audio.sampleRate, videoOffset, voiceInfo.rate, voice.samples.length);
    videoDuckEnvRef.current = { key, env };
    return env;
  };

  // The video PCM resampled/downmixed to the voice rate for the export mix.
  // The Duck envelope above uses the raw audio; this is the decoded PCM the
  // mixer actually adds. Cached by audio version and rate.
  const getVideoMixAudio = () => {
    const audio = videoAudioRef.current;
    if (!audio || videoAudioRemoved) return null;
    const rate = voiceInfo ? voiceInfo.rate : 0;
    if (!(rate > 0)) return null;
    const key = [videoAudioVersionRef.current, audio.sampleRate, rate].join('|');
    const cached = videoMixAudioRef.current;
    if (cached && cached.key === key) return cached.channels;
    const channels = resampleMono(audio.channels, audio.sampleRate, rate);
    if (channels.length === 0) return null;
    videoMixAudioRef.current = { key, channels };
    return channels;
  };

  // The envelope the plan and export use: the voice envelope when Duck is on,
  // the video envelope when video Duck is on, or the element-wise minimum of
  // both. Cached by every input identity so unrelated edits keep the same
  // object and the engine does not reschedule the music.
  const getCombinedDuckEnv = () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo) return null;
    const voiceDuck = clips.some((clip) => clip.duck) || tracks.some((track) => track.duck);
    const key = [
      duckEnvVersionRef.current,
      videoAudioVersionRef.current,
      videoOffset,
      voiceInfo.rate,
      voice.samples.length,
      videoAudioRemoved ? 1 : 0,
      voiceDuck ? 1 : 0,
      params.videoDuck ? 1 : 0,
    ].join('|');
    const cached = combinedDuckRef.current;
    if (cached && cached.key === key) return cached.env;
    const voiceEnv = voiceDuck ? getVoiceDuckEnv() : null;
    const videoEnv = params.videoDuck ? getVideoDuckEnv() : null;
    if (!voiceDuck && !params.videoDuck) return null;
    const env = combineDuck(voiceEnv, videoEnv);
    combinedDuckRef.current = { key, env };
    return env;
  };

  // The engine and the offline render consume clips with their decoded
  // buffers attached. The clip data stays plain (id/sourceId/track/offset/
  // trim/fades/loop/duck); this is the only place the buffer map is joined
  // in, and it never synthesizes a music entry.
  const engineItems = () => {
    if (!voiceInfo) return [];
    const combinedDuck = getCombinedDuckEnv();
    return clips.map((clip) => {
      const entry = buffersRef.current.get(clip.sourceId || clip.id);
      if (!entry) return null;
      const trackDuck = tracks.some((track) => track.track === clip.track && track.duck);
      return {
        id: clip.id, name: clip.name, sourceId: clip.sourceId || clip.id,
        track: clip.track,
        offsetSec: clip.offsetSec,
        fullSec: entry.seconds,
        trimStartSec: clip.trimStartSec, trimEndSec: clip.trimEndSec,
        gain: clip.gain,
        fadeInSec: clip.fadeInSec, fadeOutSec: clip.fadeOutSec,
        loop: clip.loop, duck: clip.duck,
        channels: entry.channels, rate: entry.rate,
        duckEnv: clip.duck || trackDuck ? combinedDuck : null,
      };
    }).filter(Boolean);
  };

  const engineTracks = () => visibleTracks;

  // The video element's audio is routed through its own context so the video
  // duck can follow the engine clock without recreating the graph on music
  // reloads. The element's own volume/mute are neutralized here; the volume
  // gain below carries the user's video volume/mute.
  useEffect(() => {
    const element = videoNode;
    if (!element) {
      if (videoCtxRef.current) {
        videoCtxRef.current.close().catch(() => {});
        videoCtxRef.current = null;
        videoSourceRef.current = null;
        videoDuckGainRef.current = null;
        videoVolumeGainRef.current = null;
      }
      return undefined;
    }
    if (videoCtxRef.current) return undefined;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return undefined;
    const ctx = new Ctx();
    const source = ctx.createMediaElementSource(element);
    const duckGain = ctx.createGain();
    duckGain.gain.value = 1;
    const volumeGain = ctx.createGain();
    volumeGain.gain.value = videoMuted || videoAudioRemoved ? 0 : videoVolume;
    source.connect(duckGain);
    duckGain.connect(volumeGain);
    volumeGain.connect(ctx.destination);
    videoCtxRef.current = ctx;
    videoSourceRef.current = source;
    videoDuckGainRef.current = duckGain;
    videoVolumeGainRef.current = volumeGain;
    element.muted = false;
    element.volume = 1;
    return undefined;
  }, [videoNode]);

  useEffect(() => {
    const gain = videoVolumeGainRef.current;
    const ctx = videoCtxRef.current;
    if (!gain || !ctx) return;
    gain.gain.setValueAtTime((videoMuted || videoAudioRemoved) ? 0 : videoVolume, ctx.currentTime);
  }, [videoVolume, videoMuted, videoAudioRemoved, videoNode]);

  // Follow the engine clock so the duck envelope stays sample-aligned with the
  // voice and the playhead. The loop is cheap: it only writes the gain when
  // the envelope frame changes.
  useEffect(() => {
    if (!videoNode) return undefined;
    let raf = 0;
    const tick = () => {
      const duckGain = videoDuckGainRef.current;
      const ctx = videoCtxRef.current;
      if (duckGain && ctx) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const engine = engineRef.current;
        const at = engine ? engine.getPosition() : position;
        const voice = voiceRef.current;
        const env = params.videoDuck && voice && voice.samples && voiceInfo ? getVoiceDuckEnv() : null;
        const value = env ? gainAtSample(env, Math.max(0, Math.min(voice.samples.length, at * voiceInfo.rate))) : 1;
        if (Math.abs(duckGain.gain.value - value) > 0.001) duckGain.gain.setValueAtTime(value, ctx.currentTime);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [videoNode, params.videoDuck, voiceInfo, position]);

  const mixFormat = downloadFormat === 'wav' ? 'wav' : 'mp3';
  const mixExportDisabledReason = !voiceInfo
    ? 'No voice audio to mix.'
    : (exporting ? 'Mixing...' : '');

  const mixVideoInput = () => {
    const channels = getVideoMixAudio();
    const audio = videoAudioRef.current;
    return channels && audio ? { channels, offsetSec: videoOffset, loop: videoLoop, seconds: audio.seconds, gain: videoMuted ? 0 : Math.min(1.5, videoVolume) } : undefined;
  };
  const renderMixAudio = ({ format, voice, items, tracks, rate, params, duckEnv, videoDuckEnv, video, totalSec, range: activeRange, voiceSec }) => {
    const rendered = renderMix({ voice, items, tracks, rate, params, duckEnv, videoDuckEnv, video, totalSec });
    if (activeRange) {
      const sliced = sliceRange(rendered.left, rendered.right, rendered.rate, activeRange);
      return { bytes: format === 'wav' ? encodeWav([sliced.left, sliced.right], rendered.rate) : encodeMp3([floatToInt16(sliced.left), floatToInt16(sliced.right)], rendered.rate, 128), seconds: sliced.left.length / rendered.rate, sliced: true };
    }
    return { bytes: format === 'wav' ? encodeWav([rendered.left, rendered.right], rendered.rate) : encodeMp3([floatToInt16(rendered.left), floatToInt16(rendered.right)], rendered.rate, 128), seconds: voiceSec, sliced: false };
  };

  const onDownloadMix = () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo) return;
    if (!saveFile) {
      showStatus('Export is not available.', true);
      logEvent('Export is not available.');
      return;
    }
    const format = mixFormat;
    const mime = format === 'wav' ? 'audio/wav' : 'audio/mpeg';
    const musicClip = clips.find((clip) => clip.id === 'music' && clip.track === 1) || null;
    const musicBase = musicClip ? String(musicClip.name || '').replace(/\.[^.]*$/, '') : 'voice';
    const activeRange = range ? normalizeRange(range, mixSec) : null;
    const fileName = uniqueNames([musicBase])[0] + '-mix' + rangeSuffix(activeRange) + '.' + format;
    const voiceSec = voice.samples.length / voiceInfo.rate;
    let exportSeconds = voiceSec;
    let exportSliced = false;
    const saved = saveFile(fileName, mime, async () => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 0));
        const duckEnv = getCombinedDuckEnv();
        const mixVideo = mixVideoInput();
        const totalSec = activeRange ? Math.max(voiceSec, activeRange.outSec) : voiceSec;
        const out = renderMixAudio({ format, voice: voice.samples, items: engineItems(), tracks: engineTracks(), rate: voiceInfo.rate, params, duckEnv, videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null, video: mixVideo, totalSec, range: activeRange, voiceSec });
        exportSeconds = out.seconds;
        exportSliced = out.sliced;
        return out.bytes;
      } catch (e) {
        const msg = e && e.message ? e.message : 'error';
        showStatus(msg, true);
        throw e;
      }
    });
    setExporting(true);
    saved.then((ok) => {
      setExporting(false);
      if (ok === true) logEvent('Mixer export saved: ' + format + ', ' + exportSeconds.toFixed(1) + ' s' + (exportSliced ? ' (range)' : ''));
      // ok === null: the save helper already logged 'Save cancelled'; show nothing.
      // ok === false: the helper already logged and showed the exact reason.
    }).catch((e) => {
      setExporting(false);
      const msg = e && e.message ? e.message : 'error';
      showStatus(msg, true);
      logEvent(msg);
    });
  };

  const getMixWav = async () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo) throw new Error('No voice audio to mix.');
    const voiceSec = voice.samples.length / voiceInfo.rate;
    const activeRange = range ? normalizeRange(range, mixSec) : null;
    const out = renderMixAudio({ format: 'wav', voice: voice.samples, items: engineItems(), tracks: engineTracks(), rate: voiceInfo.rate, params, duckEnv: getCombinedDuckEnv(), videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null, video: mixVideoInput(), totalSec: activeRange ? Math.max(voiceSec, activeRange.outSec) : voiceSec, range: activeRange, voiceSec });
    return { wav: out.bytes, name: 'mix' };
  };

  const getMixStems = async () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo) throw new Error('No voice audio to mix.');
    const voiceSec = voice.samples.length / voiceInfo.rate;
    const activeRange = range ? normalizeRange(range, mixSec) : null;
    const totalSec = activeRange ? Math.max(voiceSec, activeRange.outSec) : voiceSec;
    const items = engineItems();
    // One render per lane: only that lane is audible, so music on any lane is sent.
    const render = (name, voiceAudio, laneItems, laneTracks, voiceGain) => {
      const out = renderMixAudio({
        format: 'wav', voice: voiceAudio, items: laneItems, tracks: laneTracks,
        rate: voiceInfo.rate, params: { ...params, voiceGain },
        duckEnv: getCombinedDuckEnv(), videoDuckEnv: null,
        totalSec, range: activeRange, voiceSec,
      });
      return { wav: out.bytes, name };
    };
    const stems = params.voiceGain === 0 ? [] : [render('mix-voice', voice.samples, [], visibleTracks.map((entry) => ({ ...entry, volume: 0, mute: true })), params.voiceGain)];
    for (const track of [...visibleTracks].sort((a, b) => a.track - b.track)) {
      if (track.mute) continue;
      const laneItems = items.filter((item) => item.track === track.track);
      if (laneItems.length === 0) continue;
      stems.push(render('mix-track-' + track.track, new Float32Array(voice.samples.length), laneItems, [track], 0));
    }
    return stems;
  };

  const onPushTracks = async () => {
    setStemsPushing(true);
    try {
      await pushStems({ stems: await getMixStems(), onLog: logEvent });
    } catch (e) {
      logEvent(`Push tracks failed: ${e && e.message ? e.message : 'unknown error'}`);
    } finally {
      setStemsPushing(false);
    }
  };

  // Called for every new music buffer: loaded, replaced, re-decoded or removed.
  // The music is the track-1 clip; this stores its buffer and resets the clip
  // to the new full length, keeping the old offset/fades/loop/duck when there
  // was a music clip before.
  const resetMusicTrim = (music, file) => {
    if (!music) {
      const result = removeClips(clips, ['music']);
      if (result.list.length !== clips.length) {
        buffersRef.current.delete('music');
        commitClips(result.list);
      }
      return;
    }
    const existing = musicClipNow();
    const base = existing || {
      id: 'music', name: music.name, sourceId: 'music', track: 1,
      offsetSec: 0, fullSec: music.seconds, trimStartSec: 0, trimEndSec: music.seconds,
      gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false,
    };
    const clip = {
      ...base,
      id: 'music', name: music.name, sourceId: 'music', track: 1,
      offsetSec: base.offsetSec || 0,
      fullSec: music.seconds,
      trimStartSec: 0, trimEndSec: music.seconds,
      fadeInSec: base.fadeInSec || 0, fadeOutSec: base.fadeOutSec || 0,
      loop: Boolean(base.loop), duck: Boolean(base.duck),
    };
    buffersRef.current.set('music', {
      name: music.name, file,
      channels: music.channels, rate: music.sampleRate,
      seconds: music.seconds, peaks: buildPeaks(music.channels[0]),
    });
    const result = existing ? updateClip(clips, 'music', clip, durationSec) : addClip(clips, clip, durationSec, file ? file.size : 0);
    if (result.error) {
      showStatus(result.error, true);
      logEvent('Mixer music rejected: ' + result.error);
      return;
    }
    commitClips(result.list);
  };

  // Rebuilds the engine with the current slice, pausing first when playing.
  const reloadMusicEngine = () => {
    const engine = engineRef.current;
    if (!engine || !voiceInfo) return;
    const resumeAt = playingRef.current ? engine.getPosition() : 0;
    if (playingRef.current) engine.pause();
    setPlaying(false);
    pendingSeekRef.current = resumeAt;
    setRedraw((n) => n + 1);
  };

  const loadVoiceInto = async (scopeId) => {
    const request = ++voiceRequestRef.current;
    setBusy(true);
    setVoiceText('Loading voice...');
    showStatus('Loading voice...', false);
    try {
      const v = await loadVoice(scopeId);
      if (request !== voiceRequestRef.current) return;
      const previousRate = voiceRef.current ? voiceRef.current.rate : null;
      voiceRef.current = v;
      lastGoodScopeRef.current = scopeId;
      setVoiceOffsets(v.offsets || null);
      setVoiceIndexes(v.indexes || null);
      if (previousRate !== null && previousRate !== v.rate && clips.length > 0) {
        const failures = [];
        const kept = [];
        for (const clip of clips) {
          const entry = buffersRef.current.get(clip.sourceId || clip.id);
          if (!entry || !entry.file) { kept.push(clip); continue; }
          try {
            const loaded = await loadMusicFile({
              name: entry.name,
              size: entry.file.size,
              readBytes: async () => entry.file.arrayBuffer(),
              decode: decodeAudio,
              rate: v.rate,
            });
            if (request !== voiceRequestRef.current) return;
            buffersRef.current.set(clip.sourceId || clip.id, { name: loaded.name, file: entry.file, channels: loaded.channels, rate: loaded.sampleRate, seconds: loaded.seconds, peaks: buildPeaks(loaded.channels[0]) });
            kept.push(clip);
          } catch (e) {
            if (request !== voiceRequestRef.current) return;
            const reason = 'Clip "' + clip.name + '" could not be decoded at the new sample rate: ' + e.message;
            failures.push(reason);
            logEvent('Mixer effect failed: ' + reason);
          }
        }
        if (failures.length > 0) {
          setClips(kept);
          showStatus(failures.join('\n'), true);
        }
      }
      const savedMixerPosition = readMixerPosition(() => window.localStorage);
      pendingSeekRef.current = savedMixerPosition?.positionSec || 0;
      pendingMixerViewRef.current = savedMixerPosition;
      restoreMixerViewRef.current = true;
      skipMixerSaveRef.current = true;
      setPosition(pendingSeekRef.current);
      setVoiceText(formatTime(v.samples.length, v.rate));
      setVoiceInfo({ peaks: buildPeaks(v.samples), samples: v.samples, total: v.samples.length, rate: v.rate });
      showStatus('', false);
    } catch (e) {
      if (request !== voiceRequestRef.current) return;
      applyScope(lastGoodScopeRef.current);
      showStatus(e.message, true);
      logEvent('Mixer voice failed: ' + e.message);
    } finally {
      if (request === voiceRequestRef.current) setBusy(false);
    }
  };

  const handleScopeChange = (value) => {
      applyScope(value);
      if (value === 'clips') { loadClipsVoice(); return; }
      loadVoiceInto(value);
    };

  const applyMusicFile = async (file) => {
    if (!file) return;
    if (!voiceRef.current) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      showStatus(wait, true);
      logEvent('Mixer music rejected: ' + wait);
      return;
    }
    const reason = musicFileRejection(file.name, file.size);
    if (reason) {
      showStatus(reason, true);
      logEvent('Mixer music rejected: ' + reason);
      return;
    }
    const request = ++musicRequestRef.current;
    const wasPlaying = playing;
    if (wasPlaying && engineRef.current) engineRef.current.pause();
    setPlaying(false);
    setBusy(true);
    showStatus('Loading music...', false);
    try {
      const bytes = await file.arrayBuffer();
      const music = await loadMusicFile({
        name: file.name,
        size: file.size,
        readBytes: async () => bytes,
        decode: decodeAudio,
        rate: voiceRef.current.rate,
      });
      if (request !== musicRequestRef.current) return;
      resetMusicTrim(music, file);
      pendingSeekRef.current = wasPlaying ? position : 0;
      showStatus('', false);
      logEvent('Mixer music loaded: ' + music.name);
    } catch (e) {
      if (request !== musicRequestRef.current) return;
      showStatus(e.message, true);
      logEvent('Mixer music failed: ' + e.message);
    } finally {
      if (request === musicRequestRef.current) setBusy(false);
    }
  };

  const onMusicChosen = (file) => {
    applyMusicFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  // The video reference: one video at a time. The picture loads even when the
  // audio cannot be decoded; the exact decode reason is shown under it.
  // The picture is the object URL only: applyVideoFile never reads the file
  // itself. The audio split is started by an effect once the metadata has
  // given the duration, so the 660 s limit is checked before the file is
  // read. A replace or remove bumps the split request and ignores stale work.
  // One line per load/split step: step name, size, duration and result. No
  // speech or subtitle text is logged; an unknown duration says so.
  const logVideoStep = (step, size, duration, result) => {
    const sizeText = Number.isFinite(size) ? size + ' B' : 'size unknown';
    const durationText = Number.isFinite(duration) && duration > 0 ? duration.toFixed(2) + ' s' : 'duration unknown';
    logEvent('Mixer video ' + step + ': size ' + sizeText + ', duration ' + durationText + ', result ' + result);
  };

  const applyVideoFile = (file) => {
    if (!file) return;
    const reason = videoRejection(file.name, file.size);
    if (reason) {
      setVideoAudioError(reason);
      showStatus(reason, true);
      logVideoStep('file rejected', file.size, videoDurationRef.current, 'not accepted: ' + reason);
      return;
    }
    const url = URL.createObjectURL(file);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoFileRef.current = file;
    videoSplitStartedRef.current = false;
    videoSplitRequestRef.current += 1;
    setVideoUrl(url);
    setVideoName(file.name);
    setVideoDuration(0);
    setVideoWidthPx(0);
    setVideoHeightPx(0);
    videoDurationRef.current = 0;
    setVideoAudioError('');
    setVideoAudioRemoved(false);
    setVideoMuted(false);
    setVideoVolume(1);
    setVideoOffset(0);
    setVideoAudioInfo(null);
    // The old decoded audio must not be used for the new video: the split has
    // not run yet, and a failed split must not leave the old duck envelope in
    // place. Bumping the version also invalidates the video PCM and envelope
    // caches, so the plan rebuilds from the new audio when the split finishes.
    videoAudioRef.current = null;
    videoAudioVersionRef.current += 1;
    logVideoStep('file chosen', file.size, videoDurationRef.current, 'accepted');
    logVideoStep('object URL created', file.size, videoDurationRef.current, 'created');
  };

  const handleVideoReject = (reason) => {
    showStatus(reason, true);
    logEvent('Mixer video rejected: ' + reason);
  };

  const failVideoAudio = (reason) => {
    setVideoAudioError(reason);
    setVideoAudioRemoved(false);
    showStatus(reason, true);
    logEvent('Mixer video audio: ' + reason);
  };

  // Split the video audio into peaks for the lane. The size gate runs before
  // the file is read; the duration gate ran before this call, in the effect
  // below. A failed split keeps the picture and shows its exact error.
  const splitVideoAudio = async (file, request) => {
    const duration = videoDurationRef.current;
    logVideoStep('split check', file.size, duration, 'started');
    const reason = videoSplitRejection(file.size, duration);
    if (reason) {
      failVideoAudio(reason);
      logVideoStep('split check', file.size, duration, 'not split: ' + reason);
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      const decoded = await decodeAudio(bytes);
      if (request !== videoSplitRequestRef.current) {
        logVideoStep('audio split', file.size, duration, 'superseded');
        return;
      }
      const channels = decoded.channels || [];
      if (channels.length === 0 || channels[0].length === 0) {
        const noAudio = 'The video has no audio track, so there is no waveform.';
        failVideoAudio(noAudio);
        logVideoStep('audio split', file.size, duration, 'not split: no audio track');
        return;
      }
      const seconds = channels[0].length / decoded.sampleRate;
      if (seconds > MAX_VIDEO_SPLIT_SECONDS) {
        const late = 'Audio was not split: the video is longer than 660 s.';
        failVideoAudio(late);
        logVideoStep('audio split', file.size, seconds, 'not split: ' + late);
        return;
      }
      videoAudioRef.current = { channels, sampleRate: decoded.sampleRate, seconds };
      videoAudioVersionRef.current += 1;
      setVideoAudioInfo({ peaks: buildPeaks(channels[0]), seconds, rate: decoded.sampleRate });
      setVideoAudioRemoved(false);
      logVideoStep('audio split', file.size, seconds, 'split');
    } catch (e) {
      if (request !== videoSplitRequestRef.current) {
        logVideoStep('audio split', file.size, duration, 'superseded');
        return;
      }
      const message = 'Could not split the video audio: ' + (e && e.message ? e.message : 'unknown error');
      failVideoAudio(message);
      logVideoStep('audio split failed', file.size, duration, 'failed: ' + message);
    }
  };

  // Start the split once the metadata gives a finite duration, so an over-long
  // file is never decoded. The token ignores a replace/remove that landed
  // while the file was being read.
  useEffect(() => {
    if (!videoUrl || !videoFileRef.current || videoSplitStartedRef.current || videoAudioRemoved) return;
    if (!(videoDurationRef.current > 0)) return;
    const request = ++videoSplitRequestRef.current;
    videoSplitStartedRef.current = true;
    splitVideoAudio(videoFileRef.current, request);
  }, [videoUrl, videoDuration, videoAudioRemoved]);

  const removeVideo = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoFileRef.current = null;
    setVideoUrl(null);
    setVideoName('');
    setVideoDuration(0);
    setVideoWidthPx(0);
    setVideoHeightPx(0);
    setVideoOffset(0);
    setVideoMuted(false);
    setVideoVolume(1);
    setVideoAudioRemoved(false);
    setVideoAudioInfo(null);
    setVideoAudioError('');
    videoAudioRef.current = null;
    videoAudioVersionRef.current += 1;
    videoDurationRef.current = 0;
    videoSplitStartedRef.current = false;
    videoSplitRequestRef.current += 1;
    logEvent('Mixer video removed');
  };

  // Removing from the lane also collapses the rail back to its empty tab.
  const handleRemoveVideo = () => {
    removeVideo();
  };

  // The video full screen button requests the Fullscreen API on the video
  // stage (the element that holds the picture and the captions), not the app.
  const onToggleVideoFullscreen = async () => {
    const stage = videoStageRef.current;
    if (!stage) return;
    if (document.fullscreenElement === stage) {
      try {
        await document.exitFullscreen();
      } catch (e) {
        const message = 'Could not leave full screen: ' + (e && e.message ? e.message : 'unknown error');
        showStatus(message, true);
        logEvent('Mixer video full screen exit failed: ' + message);
      }
      return;
    }
    try {
      await stage.requestFullscreen();
    } catch (e) {
      const message = 'Full screen was refused by the browser: ' + (e && e.message ? e.message : 'unknown error');
      showStatus(message, true);
      logEvent('Mixer video full screen refused: ' + message);
    }
  };

  // Track the stage full screen so the button swaps its icon and label.
  useEffect(() => {
    const update = () => setVideoFullscreen(document.fullscreenElement === videoStageRef.current);
    document.addEventListener('fullscreenchange', update);
    update();
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  // Escape leaves full screen through the browser and must not close the Mixer.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && document.fullscreenElement === videoStageRef.current) event.stopPropagation();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, []);

  const toggleVideoMute = () => setVideoMuted((value) => !value);
  const setVideoAudioVolume = (value) => setVideoVolume(Math.min(1.5, Math.max(0, value)));

  // Remove the split audio (the decoded peaks behind the VIDEO lane) while
  // keeping the picture and its URL. Remove video clears both together.
  // currently not in use: the lane X button was removed by owner request;
  // the function stays for a possible future control.
  // eslint-disable-next-line no-unused-vars -- retained for a future control (owner request)
  const handleSplitAudioRemove = () => {
    if (!videoAudioInfo) return;
    setVideoAudioInfo(null);
    setVideoAudioRemoved(true);
    setVideoAudioError('');
    videoAudioVersionRef.current += 1;
    logEvent('Mixer video audio removed');
  };

  const videoLaneRef = useRef(null);
  const videoDragRef = useRef(null);
  const videoFileRef = useRef(restoredSnapshot ? restoredSnapshot.videoFile : null);
  const videoDockFileRef = useRef(null);
  const dockDragDepthRef = useRef(0);
  const beginVideoDrag = (event) => {
    if (event.button !== 0 || !videoUrl) return;
    event.preventDefault();
    event.stopPropagation();
    videoDragRef.current = { pointerId: event.pointerId, startX: event.clientX, offsetSec: videoOffset, moved: false };
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveVideoDrag = (event) => {
    const drag = videoDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const pps = videoPxPerSec();
    if (pps <= 0) return;
    setVideoOffset(drag.offsetSec + dx / pps);
  };
  const endVideoDrag = (event) => {
    const drag = videoDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    videoDragRef.current = null;
    if (event.currentTarget.releasePointerCapture) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const resetVideoOffset = () => setVideoOffset(0);

  const isFileDrag = (event) => Array.from(event.dataTransfer.types || []).includes('Files');

  // The dock is the replace target: one video file replaces the video through
  const openVideoDockPicker = () => {
    if (videoDockFileRef.current) videoDockFileRef.current.click();
  };
  const onVideoDockFileChosen = (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (file) applyVideoFile(file);
  };
  const onDockDragEnter = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dockDragDepthRef.current += 1;
    setDockDragOver(true);
  };
  const onDockDragOver = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
  };
  const onDockDragLeave = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dockDragDepthRef.current = Math.max(0, dockDragDepthRef.current - 1);
    if (dockDragDepthRef.current === 0) setDockDragOver(false);
  };
  const onDockDrop = async (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dockDragDepthRef.current = 0;
    setDockDragOver(false);
    const files = event.dataTransfer.files;
    if (files.length !== 1) {
      const warning = 'Drop one video file at a time.';
      setVideoAudioError(warning);
      showStatus(warning, true);
      logEvent('Mixer video rejected: ' + warning);
      return;
    }
    if (files[0]) await applyVideoFile(files[0]);
  };

  const resetPanelDrop = () => {
    dragDepthRef.current = 0;
    setDropActive(false);
  };

  const onDragEnter = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDropActive(true);
  };

  const onDragOver = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = (event) => {
    if (!isFileDrag(event)) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDropActive(false);
  };

  const onDrop = async (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    resetPanelDrop();
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      const warning = 'Drop one music file at a time.';
      showStatus(warning, true);
      logEvent('Mixer music rejected: ' + warning);
      return;
    }
    if (files.length === 1) {
      if (isVideoName(files[0].name)) await applyVideoFile(files[0]);
      else applyMusicFile(files[0]);
    }
  };

  // Add any audio file to one track at one offset. This is the only place
  // new clips are created from a drop/library, so every placement rule and
  // limit is the clip module's.
  // A decoded file keeps its source id, so reuse counts one audio and decodes once.
  const cachedBuffer = (file) => {
    for (const [sourceId, entry] of buffersRef.current) {
      if (sourceId !== 'music' && entry.file && entry.file.name === file.name && entry.file.size === file.size && entry.file.lastModified === file.lastModified) return { sourceId, ...entry };
    }
    return null;
  };
  const placeInMix = (list, atSec, length, preferredTrack) => {
    const limit = mixEnd(list, durationSec);
    const lanes = [[], [], [], []];
    for (const clip of list) if (clip.track >= 1 && clip.track <= 4) lanes[clip.track - 1].push({ start: clip.offsetSec, end: clip.loop ? limit : clip.offsetSec + clipLength(clip) });
    const pool = preferredTrack >= 1 && preferredTrack <= 4 ? [lanes[preferredTrack - 1]] : lanes;
    const placed = placeClip({ lanes: pool, playhead: atSec, length, limit });
    if (!placed && pool !== lanes) return placeClip({ lanes, playhead: atSec, length, limit });
    return placed ? { lane: pool === lanes ? placed.lane : preferredTrack - 1, start: placed.start } : null;
  };
  const addFilesToTrack = async (track, files, atSec = position) => {
    const fileList = files || [];
    if (fileList.length === 0) return;
    if (!voiceRef.current) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      showStatus(wait, true);
      logEvent('Mixer clip rejected: ' + wait);
      return;
    }
    const { items: incoming, failures: batchFailures } = await prepareBatch(fileList, {
      load: (file) => loadMusicFile({
        name: file.name,
        size: file.size,
        readBytes: async () => file.arrayBuffer(),
        decode: decodeAudio,
        rate: voiceRef.current.rate,
      }),
      cached: (file) => cachedBuffer(file),
      nextSourceId: () => { sourceSeqRef.current += 1; return sourceSeqRef.current; },
      reject: (file) => musicFileRejection(file.name, file.size),
    });
    const failures = batchFailures;
    if (incoming.length === 0) {
      if (failures.length > 0) showStatus(failures.join('\n'), true);
      return;
    }
    let list = clips;
    let last = null;
    for (const item of incoming) {
      clipSeqRef.current += 1;
      const placed = placeInMix(list, atSec, item.seconds, track);
      if (!placed) { failures.push('All 4 tracks are full to the end of the voice.'); continue; }
      const result = addClip(list, {
        id: '', name: item.name, sourceId: item.sourceId,
        track: placed.lane + 1, offsetSec: placed.start, fullSec: item.seconds,
        trimStartSec: 0, trimEndSec: item.seconds,
        gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false,
      }, durationSec, item.file.size);
      if (result.error) { failures.push(result.error); continue; }
      list = result.list;
      last = result.list[result.list.length - 1];
      if (!item.reused) buffersRef.current.set(last.sourceId, {
        name: item.name, file: item.file, channels: item.channels,
        rate: item.rate, seconds: item.seconds, peaks: buildPeaks(item.channels[0]),
      });
    }
    if (!last) {
      if (failures.length > 0) showStatus(failures.join('\n'), true);
      return;
    }
    setClips(list);
    setClipSelectedIds([last.id]);
    setMusicSelected(false);
    historyRef.current = push(historyRef.current, mixerPresent(list, tracks, rangeRef.current));
    setHistoryVersion((n) => n + 1);
    pruneBuffers();
    if (failures.length > 0) showStatus(failures.join('\n'), true);
  };

  const applyEffectFiles = (files) => addFilesToTrack(2, files, position);

  const onTrackDrop = (track, event) => {
    event.preventDefault();
    event.stopPropagation();
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length > 0) addFilesToTrack(track, files, position);
  };

  const onTrackDragEnter = (event) => {
    event.preventDefault();
    setTrackDropActive((current) => current.includes(event.currentTarget.dataset.track) ? current : [...current, Number(event.currentTarget.dataset.track)]);
  };

  const onTrackDragLeave = (event) => {
    setTrackDropActive((current) => current.filter((n) => n !== Number(event.currentTarget.dataset.track)));
  };

  const openPickerForTrack = (track) => {
    if (!voiceInfo) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      showStatus(wait, true);
      return;
    }
    trackFileRefs.current.get(track)?.click();
  };

  const removeSfxByIds = (ids) => {
    if (!ids || ids.length === 0) return;
    const result = removeClips(clips, ids);
    if (result.list.length === clips.length) return;
    setClips(result.list);
    setClipSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    historyRef.current = push(historyRef.current, mixerPresent(result.list, tracks, rangeRef.current));
    setHistoryVersion((n) => n + 1);
    pruneBuffers();
  };

  // Per-clip editing. Drags live in sfxPreview (never in sfxClips, so the
  // engine effect cannot fire mid-drag) and commit once on pointerup.
  const sfxRecordNow = (clip) => (sfxPreview && sfxPreview.id === clip.id ? { ...clip, ...sfxPreview } : clip);

  const commitClips = (nextClips) => {
    setClips(nextClips);
    historyRef.current = push(historyRef.current, mixerPresent(nextClips, tracks, rangeRef.current));
    setHistoryVersion((n) => n + 1);
  };

  const commitClipRecord = (id, patch) => {
    const result = updateClip(clips, id, patch, durationSec);
    if (result.error) {
      showStatus(result.error, true);
      logEvent('Mixer clip rejected: ' + result.error);
      return false;
    }
    commitClips(result.list);
    pruneBuffers();
    return true;
  };

  const sfxLanePxPerSec = () => {
    const lane = sfxLaneRef.current;
    if (!lane) return 0;
    const rect = lane.getBoundingClientRect();
    return rect.width > 0 ? pxPerSec(rect.width) : 0;
  };

  // The SFX lane height comes from the shared grid variable; two rows split it
  // exactly. Measure the rendered lane so the blocks and the drag preview use
  // the same pixels the browser laid out.
  const [, setSfxRow] = useState(() => sfxRowLayout(0));
  useLayoutEffect(() => {
    const lane = sfxLaneRef.current;
    if (!lane) return undefined;
    const measure = () => setSfxRow(sfxRowLayout(lane.clientHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(lane);
    return () => observer.disconnect();
  }, []);

  const groupDelta = (ids, deltaSec) => {
    const offsets = ids.map((id) => { const found = clips.find((clip) => clip.id === id); return found ? found.offsetSec : 0; });
    if (offsets.length === 0) return 0;
    return round3(Math.max(deltaSec, -Math.min(...offsets)));
  };

  const candidateIsValid = (candidate, ids) => ids.every((id) => {
    const clip = candidate.find((entry) => entry.id === id);
    return Boolean(clip) && validatePlacement(candidate, clip, durationSec).ok;
  });

  const lanePxPerSec = (lane) => (lane ? lane.clientWidth / viewSec().spanSec : sfxLanePxPerSec());

  const onSfxBlockDown = (event, clip, lane) => {
    if (event.button !== 0) return;
    if (sfxDragRef.current) return;
    const lanePps = lanePxPerSec(lane);
    if (lanePps <= 0) return;
    const inSelection = clipSelectedIds.includes(clip.id);
    if (event.altKey) {
      if (!inSelection) setClipSelectedIds([clip.id]);
      event.currentTarget.setPointerCapture(event.pointerId);
      sfxDragRef.current = {
        kind: 'dup', id: clip.id, pointerId: event.pointerId, startX: event.clientX,
        pxPerSec0: lanePps, offsetSec0: clip.offsetSec,
        ids: inSelection ? clipSelectedIds : [clip.id], altKey: true, moved: false, lane,
      };
      return;
    }
    if (inSelection && clipSelectedIds.length > 1) {
      const offsets = Object.fromEntries(clipSelectedIds.map((id) => {
        const found = clips.find((clip) => clip.id === id);
        return [id, found ? found.offsetSec : 0];
      }));
      event.currentTarget.setPointerCapture(event.pointerId);
      sfxDragRef.current = {
        kind: 'block', id: clip.id, pointerId: event.pointerId, startX: event.clientX,
        pxPerSec0: lanePps, offsetSec0: clip.offsetSec,
        ids: clipSelectedIds, offsets, moved: false, lane,
      };
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    sfxDragRef.current = { kind: 'block', id: clip.id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, offsetSec0: clip.offsetSec, clipSec: Math.max(clip.trimEndSec - clip.trimStartSec, 0), moved: false, lane, targetTrack: clip.track };
  };

  const onSfxBlockMove = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const raw = drag.offsetSec0 + pxToSec(dx, drag.pxPerSec0);
    if (!Number.isFinite(raw)) return;
    if (drag.kind === 'dup') {
      setSfxPreview({ kind: 'dup', id: drag.id, offsetSec: Math.max(0, raw) });
      return;
    }
    if (drag.kind !== 'block') return;
    // Read the lane under the pointer by its own rectangle: the dragged block
    // follows the pointer, so elementFromPoint would keep returning the source
    // lane and the drop would never leave it.
    const laneEl = Array.from(document.querySelectorAll('.mixer-track-row[data-track] .mixer-lane')).find((el) => {
      const rect = el.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    }) || null;
    const target = laneEl ? Number(laneEl.closest('[data-track]').dataset.track) : null;
    let dragOver = null;
    if (Number.isInteger(target) && target >= 1 && target <= 6) {
      drag.targetTrack = target;
      dragOver = target;
    }
    if (drag.ids && drag.ids.length > 1) {
      const delta = groupDelta(drag.ids, raw - drag.offsetSec0);
      const deltas = {};
      for (const id of drag.ids) deltas[id] = delta * drag.pxPerSec0;
      const candidate = clips.map((clip) => drag.ids.includes(clip.id)
        ? { ...clip, offsetSec: Math.max(0, round3((drag.offsets[clip.id] ?? clip.offsetSec) + delta)) }
        : clip);
      setSfxPreview({ kind: 'block', deltas, danger: !candidateIsValid(candidate, drag.ids) });
      return;
    }
    // Use edgeCropMove for drag-out crop (left edge). The placement check runs
    // against the target track so the danger flag matches where the clip lands.
    const record = clips.find((clip) => clip.id === drag.id);
    setDragOverTrack(dragOver === record.track ? null : dragOver);
    const crop = edgeCropMove({ offset0: drag.offsetSec0, trimStart0: record?.trimStartSec || 0, trimEnd0: record?.trimEndSec || 0, dSec: raw - drag.offsetSec0, minTrim: MIN_TRIM_SECONDS });
    const placed = { ...record, offsetSec: crop.offsetSec, trimStartSec: crop.trimStartSec, track: drag.targetTrack };
    const candidate = clips.map((clip) => clip.id === drag.id ? placed : clip);
    const check = validatePlacement(candidate, placed, mixSec);
    setSfxPreview({
      id: drag.id,
      offsetSec: check.ok ? crop.offsetSec : drag.offsetSec0,
      trimStartSec: check.ok ? crop.trimStartSec : record?.trimStartSec,
      danger: !check.ok,
    });
  };

  const onSfxBlockUp = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    setDragOverTrack(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (drag.moved) suppressBlockClickRef.current = true;
    if (!drag.moved) return;
    if (drag.kind === 'dup') {
      const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
      if (!Number.isFinite(raw)) return;
      const delta = Math.max(0, round3(raw - drag.offsetSec0));
      const result = duplicateClips(clips, drag.ids, delta, durationSec);
      if (result.error) {
        showStatus(result.error, true);
        logEvent('Mixer duplicate rejected: ' + result.error);
        return;
      }
      const added = result.list.filter((clip) => !clips.some((old) => old.id === clip.id));
      setClips(result.list);
      setClipSelectedIds(added.map((clip) => clip.id));
      setMusicSelected(false);
      historyRef.current = push(historyRef.current, mixerPresent(result.list, tracks, rangeRef.current));
      setHistoryVersion((n) => n + 1);
      pruneBuffers();
      return;
    }
    if (drag.kind !== 'block') return;
    if (drag.ids && drag.ids.length > 1) {
      const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
      if (!Number.isFinite(raw)) return;
      const delta = groupDelta(drag.ids, raw - drag.offsetSec0);
      const result = moveClips(clips, drag.ids, delta, durationSec);
      if (result.error) {
        showStatus(result.error, true);
        logEvent('Mixer move rejected: ' + result.error);
        return;
      }
      setClips(result.list);
      historyRef.current = push(historyRef.current, mixerPresent(result.list, tracks, rangeRef.current));
      setHistoryVersion((n) => n + 1);
      pruneBuffers();
      return;
    }
    const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
    if (!Number.isFinite(raw)) return;
    const record = clips.find((clip) => clip.id === drag.id);
    const crop = edgeCropMove({ offset0: drag.offsetSec0, trimStart0: record?.trimStartSec || 0, trimEnd0: record?.trimEndSec || 0, dSec: raw - drag.offsetSec0, minTrim: MIN_TRIM_SECONDS });
    const candidate = clips.map((clip) => clip.id === drag.id
      ? { ...clip, offsetSec: crop.offsetSec, trimStartSec: crop.trimStartSec, track: drag.targetTrack || record?.track }
      : clip);
    const check = validatePlacement(candidate, candidate.find((clip) => clip.id === drag.id), mixSec);
    if (!check.ok) {
      showStatus(check.reason, true);
      logEvent('Mixer move rejected: ' + check.reason);
      return;
    }
    commitClipRecord(drag.id, { offsetSec: crop.offsetSec, trimStartSec: crop.trimStartSec, track: drag.targetTrack || record?.track });
  };

  const onSfxBlockCancel = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'block' && drag.kind !== 'dup') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    setDragOverTrack(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onSfxTrimDown = (side, id, lane) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const record = clips.find((clip) => clip.id === id);
    if (!record) return;
    const lanePps = lanePxPerSec(lane);
    if (lanePps <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const entry = buffersRef.current.get(record.sourceId);
    sfxDragRef.current = { kind: side === 'left' ? 'trim-start' : 'trim-end', side, id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, lane, startSec0: record.trimStartSec, endSec0: record.trimEndSec, offsetSec0: record.offsetSec, fullSec: entry ? entry.seconds : record.trimEndSec, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0), moved: false };
  };

  const sfxTrimPreviewFor = (drag, dSec) => (drag.side === 'left'
    ? trimDragLeft({ startSec0: drag.startSec0, endSec0: drag.endSec0, offsetSec0: drag.offsetSec0, dSec, offsetMin: -drag.clipSec, offsetMax: durationSec })
    : trimDragRight({ startSec0: drag.startSec0, endSec0: drag.endSec0, offsetSec0: drag.offsetSec0, dSec, totalSec: drag.fullSec }));

  const onSfxTrimMove = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'trim-start' && drag.kind !== 'trim-end') || drag.pointerId !== event.pointerId) return;
    const dSec = pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    const preview = sfxTrimPreviewFor(drag, dSec);
    setSfxPreview({ id: drag.id, trimStartSec: preview.startSec, trimEndSec: preview.endSec, offsetSec: preview.offsetSec });
  };

  const onSfxTrimUp = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'trim-start' && drag.kind !== 'trim-end') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (drag.moved) suppressBlockClickRef.current = true;
    if (!drag.moved) return;
    const preview = sfxTrimPreviewFor(drag, pxToSec(event.clientX - drag.startX, drag.pxPerSec0));
    const nextTrim = clampTrim({ startSec: preview.startSec, endSec: preview.endSec, totalSec: drag.fullSec });
    const record = clips.find((clip) => clip.id === drag.id);
    if (!record) return;
    if (nextTrim.startSec === record.trimStartSec && nextTrim.endSec === record.trimEndSec && preview.offsetSec === record.offsetSec) return;
    commitClipRecord(drag.id, drag.side === 'left'
      ? { trimStartSec: nextTrim.startSec, trimEndSec: nextTrim.endSec, offsetSec: preview.offsetSec }
      : { trimStartSec: nextTrim.startSec, trimEndSec: nextTrim.endSec });
  };

  const onSfxTrimCancel = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'trim-start' && drag.kind !== 'trim-end') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onSfxTrimDoubleClick = (side, id) => (event) => {
    event.stopPropagation();
    event.preventDefault();
    const record = clips.find((clip) => clip.id === id);
    if (!record) return;
    const entry = buffersRef.current.get(record.sourceId);
    const fullSec = entry ? entry.seconds : record.trimEndSec;
    const next = side === 'left'
      ? clampTrim({ startSec: 0, endSec: record.trimEndSec, totalSec: fullSec })
      : clampTrim({ startSec: record.trimStartSec, endSec: fullSec, totalSec: fullSec });
    if (next.startSec === record.trimStartSec && next.endSec === record.trimEndSec) return;
    commitClipRecord(id, { trimStartSec: next.startSec, trimEndSec: next.endSec });
  };

  const onSfxFadeDown = (side, id, lane) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const record = clips.find((clip) => clip.id === id);
    if (!record) return;
    const lanePps = lanePxPerSec(lane);
    if (lanePps <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    sfxDragRef.current = { kind: side === 'in' ? 'fade-in' : 'fade-out', edge: side, id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, lane, fadeSec0: side === 'in' ? record.fadeInSec : record.fadeOutSec, otherFadeSec: side === 'in' ? record.fadeOutSec : record.fadeInSec, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0), moved: false };
  };

  const onSfxFadeMove = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'fade-in' && drag.kind !== 'fade-out') || drag.pointerId !== event.pointerId) return;
    const dSec = pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    const value = fadeDrag({ edge: drag.edge, fadeSec0: drag.fadeSec0, dSec, clipSec: drag.clipSec, otherFadeSec: drag.otherFadeSec });
    setSfxPreview(drag.edge === 'in' ? { id: drag.id, fadeInSec: value } : { id: drag.id, fadeOutSec: value });
  };

  const onSfxFadeUp = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'fade-in' && drag.kind !== 'fade-out') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (drag.moved) suppressBlockClickRef.current = true;
    if (!drag.moved) return;
    const value = fadeDrag({ edge: drag.edge, fadeSec0: drag.fadeSec0, dSec: pxToSec(event.clientX - drag.startX, drag.pxPerSec0), clipSec: drag.clipSec, otherFadeSec: drag.otherFadeSec });
    const record = clips.find((clip) => clip.id === drag.id);
    if (!record) return;
    if (drag.edge === 'in' && value !== record.fadeInSec) commitClipRecord(drag.id, { fadeInSec: value });
    if (drag.edge === 'out' && value !== record.fadeOutSec) commitClipRecord(drag.id, { fadeOutSec: value });
  };

  const onSfxFadeCancel = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'fade-in' && drag.kind !== 'fade-out') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onSfxFadeDoubleClick = (side, id) => (event) => {
    event.stopPropagation();
    event.preventDefault();
    const record = clips.find((clip) => clip.id === id);
    if (!record) return;
    if (side === 'in' && record.fadeInSec !== 0) commitClipRecord(id, { fadeInSec: 0 });
    if (side === 'out' && record.fadeOutSec !== 0) commitClipRecord(id, { fadeOutSec: 0 });
  };

  // Ctrl held while pressing I/O or dragging a range handle snaps the edge
  // to the quietest spot nearby in the voice samples (same helper as the
  // clip editor snap, 80 ms radius).
  const snapEdgeSec = (sec) => {
    if (!voiceInfo || !voiceInfo.samples) return sec;
    return snapToQuiet(voiceInfo.samples, voiceInfo.rate, Math.round(sec * voiceInfo.rate)) / voiceInfo.rate;
  };

  // Remove the selected effect(s) with the keyboard. Same typing guard as the
  // App-level Mixer keys; this panel is mounted only while the Mixer is open.
  useEffect(() => {
    const onMixerKeyDown = (event) => {
      if (event.metaKey) return;
      if (event.ctrlKey && event.key !== 'i' && event.key !== 'I' && event.key !== 'o' && event.key !== 'O' && event.key !== 'f' && event.key !== 'F') return;
      if (event.repeat || event.isComposing) return;
      if (event.ctrlKey && (event.key === 'f' || event.key === 'F')) {
        event.preventDefault();
        requestAnimationFrame(() => {
          const target = document.querySelector('input.library-search') || document.querySelector('.library-btn');
          target?.focus();
        });
        return;
      }
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
        if (target.closest('.slash-menu')) return;
      }
      if (event.altKey) {
        if (event.key === 'x' || event.key === 'X') {
          event.preventDefault();
          commitRange(clearRange());
        }
        return;
      }
      if (event.key === 'i' || event.key === 'I') {
        event.preventDefault();
        const raw = engineRef.current ? engineRef.current.getPosition() : 0;
        commitRange(setIn(rangeRef.current, event.ctrlKey ? snapEdgeSec(raw) : raw, mixSecRef.current));
        return;
      }
      if (event.key === 'o' || event.key === 'O') {
        event.preventDefault();
        const raw = engineRef.current ? engineRef.current.getPosition() : 0;
        commitRange(setOut(rangeRef.current, event.ctrlKey ? snapEdgeSec(raw) : raw, mixSecRef.current));
        return;
      }
      // Delete / Backspace / X: every selected effect in one push, then the music through the existing Remove music handler (which resets history).
      if (event.key !== 'Delete' && event.key !== 'Backspace' && event.key !== 'x' && event.key !== 'X') return;
      event.preventDefault();
      if (clipSelectedIds.length > 0) {
        removeSfxByIds(clipSelectedIds);
        logEvent('Mixer ' + clipSelectedIds.length + ' clip(s) removed');
      }
    };
    window.addEventListener('keydown', onMixerKeyDown);
    return () => window.removeEventListener('keydown', onMixerKeyDown);
  }, [clips, clipSelectedIds, musicSelected, voiceInfo]);

  // Open: select the first ready scope and load it. The latch remembers the
  // ready set it last tried, not a permanent flag: when the voice is not ready
  // yet (or a restored snapshot has no voice) the load retries as soon as that
  // set changes, instead of staying silent for the rest of the session.
  const readySig = scopeOptions
    .filter((option) => option.state === 'ready' || option.value === 'clips')
    .map((option) => option.value)
    .join('|');
  const attemptedScopeRef = useRef(null);
  useEffect(() => {
    if (restoredSnapshot && restoredSnapshot.voiceInfo) return undefined;
    if (!readySig) return undefined;
    if (attemptedScopeRef.current === readySig) return undefined;
    const onScope = scopeOptions.find((option) => option.value === scope && (option.state === 'ready' || option.value === 'clips'));
    const first = onScope ? scope : preferredPart(scopeOptions);
    if (!first) return undefined;
    attemptedScopeRef.current = readySig;
    if (scope !== first) applyScope(first);
    loadVoiceInto(first);
    return undefined;
  }, [readySig, scope, scopeOptions, restoredSnapshot, voiceInfo]);

  // If the selected scope disappears from scopeOptions, unload the voice.
  useEffect(() => {
    if (!scope) return undefined;
    const stillExists = scopeOptions.some((o) => o.value === scope);
    if (!stillExists) {
      voiceRef.current = null;
      setVoiceText('');
      setVoiceInfo(null);
      resetMusicTrim(null);
      showStatus('Voice source is no longer available.', true);
      logEvent('Mixer voice source unavailable: ' + scope);
    }
    return undefined;
  }, [scope, scopeOptions]);

  // Redraws are triggered by a resize tick on the shared timeline box.
  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return undefined;
    const observer = new ResizeObserver(() => {
      setRedraw((n) => n + 1);
    });
    observer.observe(timeline);
    return () => observer.disconnect();
  }, []);

  // Stage-row width feeds the video column width; stored in a ref so the
  // effect does not re-subscribe on every width change.
  useEffect(() => {
    const stage = stageRowRef.current;
    if (!stage) return undefined;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        if (w !== stageRowWidthRef.current) {
          stageRowWidthRef.current = w;
          setStageRowWidth(w);
        }
      }
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // When only the lanes block changes width (no timeline resize), the lane
  // canvases do not redraw: bump the redraw tick at most once per frame.
  useEffect(() => {
    const lanes = lanesWrapRef.current;
    if (!lanes) return undefined;
    let raf = 0;
    const observer = new ResizeObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setRedraw((n) => n + 1);
      });
    });
    observer.observe(lanes);
    return () => { if (raf) cancelAnimationFrame(raf); observer.disconnect(); };
  }, []);

  // Create the engine only when a voice is loaded; close it when the voice
  // goes away or the panel unmounts. It now depends on voiceInfo and musicInfo
  // only: redraw is a canvas draw trigger, so depending on it closed and
  // reloaded the engine on every timeline resize, resetting the playhead and
  // stopping it.
  useEffect(() => {
    if (!voiceInfo) {
      if (engineRef.current) {
        engineRef.current.close();
        engineRef.current = null;
      }
      setPlaying(false);
      setPosition(0);
      return undefined;
    }
    let engine = engineRef.current;
    if (!engine) {
      try {
        engine = createMixEngine({
          createContext: () => new (window.AudioContext || window.webkitAudioContext)(),
        });
      } catch (e) {
        showStatus(e.message, true);
        logEvent('Mixer engine failed: ' + e.message);
        return undefined;
      }
      engineRef.current = engine;
      const created = engine;
      engine.setOnEnd(() => {
        if (loopPlayRef.current) {
          const startAt = rangeRef.current ? rangeRef.current.inSec : 0;
          try {
            created.seek(startAt);
            if (created.play()) {
              setPlaying(true);
              setPosition(startAt);
              return;
            }
          } catch (e) {
            showStatus(e.message, true);
            logEvent('Mixer loop failed: ' + e.message);
          }
        }
        setPlaying(false);
        setPosition(created.getPosition());
      });
    }
    try {
      engine.load({
        voice: voiceRef.current ? voiceRef.current.samples : new Float32Array(0),
        rate: voiceInfo.rate,
      });
      const resumeAt = Math.min(mixSecRef.current || 0, pendingSeekRef.current);
      pendingSeekRef.current = 0;
      if (resumeAt > 0) engine.seek(resumeAt);
      setPosition(resumeAt);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer load failed: ' + e.message);
    }
    setPlaying(false);
    return () => {
      if (engineRef.current) {
        engineRef.current.close();
        engineRef.current = null;
      }
    };
  }, [voiceInfo, musicInfo]);

  // The preview engine's source feeds its own voice gain, so the VOICE lane
  // mute and volume have to reach it or the button changed the UI only.
  useEffect(() => {
    const engine = engineRef.current;
    if (engine && typeof engine.setVoiceGain === 'function') engine.setVoiceGain(params.voiceGain);
  }, [params.voiceGain, voiceInfo]);

  // Push the committed clips and tracks into the engine. One effect drives
  // both, so a music, trim, gain, fade, loop or duck change reschedules the
  // same way. Declared after the engine effect so it runs after the engine
  // exists and again when the engine is recreated.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !voiceInfo) return;
    try {
      engine.setClips(engineItems(), engineTracks());
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer clips failed: ' + e.message);
    }
  }, [clips, tracks, voiceInfo, redraw]);

  // Playhead and readout follow getPosition on a requestAnimationFrame loop.
  // The DOM is painted every frame through refs (the playhead-drag painting);
  // React commits the position state at most every 250 ms so playback does not
  // re-render the mixer per frame. Loop, range end and the zoomed follow still
  // read the engine position every frame.
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let lastPainted = -1;
    let lastCommitted = -1;
    const tick = () => {
      if (playheadDragRef.current && !playheadDragRef.current.settled) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const engine = engineRef.current;
      if (!engine) { raf = requestAnimationFrame(tick); return; }
      let at = engine.getPosition();
      if (at !== lastPainted) {
        lastPainted = at;
        paintPlayhead(at);
      }
      if (loopPlayRef.current) {
        const target = loopTarget({ positionSec: at, range: rangeRef.current, mixSec: mixSecRef.current, enabled: true });
        if (target !== null) {
          try {
            engine.seek(target);
            at = target;
            lastPainted = target;
            paintPlayhead(target);
            // The loop jump paints at once; the position state catches up on
            // the next throttle tick, so it still updates at most every 250 ms.
          } catch (e) {
            showStatus(e.message, true);
            logEvent('Mixer loop failed: ' + e.message);
          }
        }
      }
      const now = Date.now();
      if (now - lastCommitted >= POSITION_COMMIT_MS) {
        lastCommitted = now;
        setPosition(at);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, voiceInfo]);

  // The bottom bar reads the Mixer position from here. Throttled to 250 ms while
  // playing; play, pause, stop, seek and the engine rebuild send at once.
  const sendTransport = (force) => {
    const engine = engineRef.current;
    const at = engine ? engine.getPosition() : 0;
    const total = voiceInfo ? voiceInfo.total / voiceInfo.rate : 0;
    const now = Date.now();
    if (!force && now - lastSentRef.current < 250) return;
    lastSentRef.current = now;
    if (onTransportRef.current) onTransportRef.current({ position: at, total, playing: playingRef.current });
  };

  // The bottom bar drives the Mixer through this handle; App's handlers call it.
  useEffect(() => {
    if (!controlRef) return undefined;
    const seekTo = (seconds) => {
      const engine = engineRef.current;
      if (!engine) return;
      try {
        engine.seek(seconds);
        setPosition(seconds);
        sendTransport(true);
      } catch (e) {
        showStatus(e.message, true);
        logEvent('Mixer seek failed: ' + e.message);
      }
    };
    controlRef.current = {
      toggle: onPlayPause,
      stop: onStop,
      seekTo,
      home: () => seekTo(0),
      undo: onMixerUndo,
      redo: onMixerRedo,
      zoomIn: () => { if (zoomInRef.current) zoomInRef.current(); },
      zoomOut: () => { if (zoomOutRef.current) zoomOutRef.current(); },
    };
    sendTransport(true);
    return () => {
      controlRef.current = null;
      if (onTransportRef.current) onTransportRef.current({ position: 0, total: 0, playing: false });
      lastSentRef.current = 0;
    };
  }, [controlRef, playing, voiceInfo]);

  // The bar's volume slider is the only volume; push it into the engine.
  useEffect(() => {
    const engine = engineRef.current;
    if (engine) engine.setVolume(volume);
  }, [volume, voiceInfo, musicInfo]);

  // Playback state changes reach the bar at once, not on the next 250 ms tick.
  useEffect(() => {
    sendTransport(true);
  }, [playing]);

  // Mixer timeline length = longest lane (voice, music, sfx), capped at 660s.
  // Computed from committed values only (not drag preview), so timeline doesn't jump while dragging.
  const clipEndsSec = clips.map((clip) => clip.loop
    ? 0
    : clipEndSec({ offsetSec: clip.offsetSec, trimmedSec: clip.trimEndSec - clip.trimStartSec, loop: false }));
  const videoEndSec = videoUrl && videoDuration > 0 ? videoOffset + videoDuration : 0;
  // The video is another timeline lane: mixSeconds only needs the lane ends,
  // so the video end joins the same list. The export below uses this same mixSec.
  const laneEndsSec = videoEndSec > 0 ? [...clipEndsSec, videoEndSec] : clipEndsSec;
  const mixSec = mixSeconds({ voiceSec: durationSec, musicEndSec: 0, sfxEndsSec: laneEndsSec });
  const videoPxPerSec = () => {
    const lane = videoLaneRef.current;
    const rect = lane ? lane.getBoundingClientRect() : null;
    return rect && rect.width > 0 && mixSec > 0 ? rect.width / mixSec : 0;
  };
  // clipView views are in samples, not seconds: every view total below uses
  // the mix length converted at the voice rate.
  const mixSamples = voiceInfo ? Math.round(mixSec * voiceInfo.rate) : 0;
  mixSecRef.current = mixSec;

  // The caption is built once per voice load: the voice split at the silences,
  // each segment mapped to text with the shared clip-text mapper. The line
  // under the picture shows the segment at the playhead.
  const captionSegmentsRef = useRef([]);
  const [captionSegments, setCaptionSegments] = useState([]);
  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceOffsets || !voiceIndexes || !chunkTexts || chunkTexts.length === 0) {
      captionSegmentsRef.current = [];
      setCaptionSegments([]);
      return;
    }
    const mapper = createClipTextMapper({
      audio: { samples: voice.samples, sampleRate: voice.rate, offsets: voiceOffsets, indexes: voiceIndexes },
      chunkTexts,
      deps: { findSilences, charWeights, alignTimeMap, sentenceRanges },
    });
    const { silences } = findSilences(voice.samples, voice.rate);
    const bounds = [0];
    for (const pause of silences) bounds.push(pause.start, pause.end);
    bounds.push(voice.samples.length / voice.rate);
    bounds.sort((a, b) => a - b);
    const segments = [];
    for (let i = 0; i < bounds.length - 1; i += 1) {
      const startSec = bounds[i];
      const endSec = bounds[i + 1];
      if (endSec - startSec < 0.2) continue;
      const startSample = Math.round(startSec * voice.rate);
      const endSample = Math.round(endSec * voice.rate);
      if (endSample <= startSample) continue;
      const text = mapper.textForRange(startSample, endSample);
      if (!text.text) continue;
      segments.push({ start: startSec, end: endSec, text: text.text, estimated: text.estimated });
    }
    captionSegmentsRef.current = segments;
    setCaptionSegments(segments);
  }, [voiceInfo, voiceOffsets, voiceIndexes, chunkTexts]);

  // The caption segments are built once per voice load and feed both the video
  // line and the SRT export. MixerVideo reads them itself and follows the live
  // engine position, so the line does not wait for the throttled position state.
  const portraitVideo = isPortraitVideo(videoWidthPx, videoHeightPx);
  const videoFrameAspect = portraitVideo ? videoWidthPx + ' / ' + videoHeightPx : null;

  // Export the voice captions as one SRT file, through the same picker-first
  // save flow as the mix download. The cues are the caption segments: their
  // times come from the joined audio and the alignment map (estimated when
  // the map is missing), and their text has delivery and break tags removed.
  // The control is disabled with an exact reason when the voice audio or the
  // spoken text is missing; saveFile opens the save dialog before any await.
  const srtReason = srtUnavailableReason(
    Boolean(voiceInfo && voiceInfo.samples && voiceInfo.samples.length > 0),
    captionSegments.length > 0,
  );
  const onExportVideoSrt = () => {
    if (srtReason) {
      showStatus(srtReason, true);
      logEvent('Export SRT failed: ' + srtReason);
      return;
    }
    const segments = captionSegmentsRef.current;
    if (!saveFile) {
      showStatus('Export is not available.', true);
      logEvent('Export SRT is not available.');
      return;
    }
    const cues = buildMixerCues(segments);
    if (cues.length === 0) {
      const noText = 'No voice text to export yet.';
      showStatus(noText, true);
      logEvent('Export SRT failed: ' + noText);
      return;
    }
    const estimated = segments.filter((s) => s.estimated).length;
    const base = String(videoName || 'mix').replace(/\.[^.]*$/, '');
    const srt = buildMixerSrt(segments);
    const saved = saveFile(base + '.srt', 'text/srt', async () => new TextEncoder().encode(srt));
    saved.then((ok) => {
      if (ok === true) logEvent('Mixer video SRT saved: ' + cues.length + ' cue(s), ' + estimated + ' with estimated timing.');
    }).catch((e) => {
      const msg = e && e.message ? e.message : 'error';
      showStatus(msg, true);
      logEvent(msg);
    });
  };

  // The range is session only (never in the history) and is re-normalized
  // against the current mix length whenever that shrinks or grows.
  useEffect(() => {
    setRange((prev) => (prev ? normalizeRange(prev, mixSec) : prev));
  }, [mixSec]);

  // Zoomed view over the mix length in samples (clipView.js units). One
  // writer: setMixView assigns the ref, then the state.
  const [mixView, setMixViewState] = useState(restoredSnapshot ? restoredSnapshot.mixView : null);
  const mixViewRef = useRef(restoredSnapshot ? restoredSnapshot.mixView : null);
  const lastMixSamplesRef = useRef(0);
  const setMixView = (next) => {
    mixViewRef.current = next;
    setMixViewState(next);
  };
  useEffect(() => {
    if (mixSamples <= 0) { lastMixSamplesRef.current = 0; return; }
    const prev = mixViewRef.current;
    const wasFull = !prev || (lastMixSamplesRef.current > 0 && prev.span >= lastMixSamplesRef.current);
    if (restoreMixerViewRef.current && voiceInfo) {
      const restored = restoreMixerPosition(
        pendingMixerViewRef.current,
        mixSamples,
        mixSec,
        voiceInfo.rate,
      );
      pendingMixerViewRef.current = null;
      restoreMixerViewRef.current = false;
      setMixView(restored ? restored.view : fullView(mixSamples));
      if (restored) setPosition(restored.positionSec);
    } else if (wasFull) setMixView(fullView(mixSamples));
    else setMixView(clampView(prev, mixSamples));
    lastMixSamplesRef.current = mixSamples;
  }, [mixSamples, voiceInfo, mixSec]);
  useEffect(() => {
    if (!voiceInfo || !mixView) return;
    if (skipMixerSaveRef.current) { skipMixerSaveRef.current = false; return; }
    writeMixerPosition(() => window.localStorage, { view: mixView, positionSec: position, rate: voiceInfo.rate });
  }, [mixView, position, voiceInfo]);

  // The unmount cleanup snapshots the live values, never the closure state:
  // liveRef is reassigned every render, so it holds the last committed state.
  const liveRef = useRef(null);
  const liveVoice = voiceRef.current ? { samples: voiceRef.current.samples, rate: voiceRef.current.rate, offsets: voiceOffsets, indexes: voiceIndexes } : null;
  liveRef.current = {
    scope, voiceInfo, params, history: historyRef.current,
    clips, buffers: buffersRef.current,
    tracks,
    voice: liveVoice,
    range, loopPlay, mixView,
    videoFile: videoFileRef.current, videoName, videoDuration, videoOffset, videoMuted, videoVolume, videoAudioRemoved,
    position,
    blockOffsets,
  };
  useEffect(() => () => {
    if (sessionRef) sessionRef.current = takeSnapshot(liveRef.current);
  }, []);

  const viewSec = () => {
    const rate = voiceInfo ? voiceInfo.rate : 0;
    const view = mixViewRef.current || fullView(mixSamples);
    if (!rate || rate <= 0) return { startSec: 0, spanSec: 0 };
    return { startSec: view.start / rate, spanSec: view.span / rate };
  };
  const pxPerSec = (widthPx) => {
    const { spanSec } = viewSec();
    return spanSec > 0 && widthPx > 0 ? widthPx / spanSec : 0;
  };
  const secToX = (sec, widthPx) => {
    const { startSec, spanSec } = viewSec();
    return spanSec > 0 ? ((sec - startSec) / spanSec) * widthPx : 0;
  };
  const xToSec = (x, widthPx) => {
    const { startSec, spanSec } = viewSec();
    return widthPx > 0 ? startSec + (x / widthPx) * spanSec : startSec;
  };

  // Wheel zoom around the pointer, like the clip editor (native listener so
  // preventDefault works). Does nothing while a drag is active. Each event
  // composes onto a pending view and the view is applied at most once per
  // animation frame, so a fast trackpad cannot flood React; composing keeps
  // every delta, and the pending frame is cancelled on unmount.
  useEffect(() => {
    const wrap = timelineRef.current;
    if (!wrap || !voiceInfo || mixSec <= 0) return undefined;
    const pendingRef = { view: null, raf: 0 };
    const flush = () => {
      pendingRef.raf = 0;
      const next = pendingRef.view;
      pendingRef.view = null;
      if (next) setMixView(next);
    };
    const onWheel = (event) => {
      if (dragRef.current || panRef.current) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0) return;
      event.preventDefault();
      const base = pendingRef.view || mixViewRef.current || fullView(mixSamples);
      const anchorSample = Math.round(xToSec(event.clientX - rect.left, rect.width) * voiceInfo.rate);
      pendingRef.view = zoomAt(base, mixSamples, wheelFactor(event.deltaY), anchorSample);
      if (!pendingRef.raf) pendingRef.raf = requestAnimationFrame(flush);
    };
    wrap.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      wrap.removeEventListener('wheel', onWheel, { passive: false });
      if (pendingRef.raf) cancelAnimationFrame(pendingRef.raf);
      pendingRef.raf = 0;
      pendingRef.view = null;
    };
  }, [voiceInfo, mixSec]);

  // A music-drag frame pending when the panel unmounts must not fire.
  useEffect(() => () => {
    if (dragRef.current && dragRef.current.raf) cancelAnimationFrame(dragRef.current.raf);
  }, []);

  // Playhead follow while playing: keep the playhead inside the view.
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    const tick = () => {
      if (playheadDragRef.current && !playheadDragRef.current.settled) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (playingRef.current && voiceInfo && !dragRef.current && !panRef.current) {
        const engine = engineRef.current;
        if (engine) {
          const base = mixViewRef.current || fullView(mixSamples);
          const next = ensureVisible(base, mixSamples, Math.round(engine.getPosition() * voiceInfo.rate));
          if (next !== base) setMixView(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, voiceInfo, mixSec]);

  // Draw both lanes like ClipEditor draws its waveform canvas.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const styles = getComputedStyle(root);
    const muted = styles.getPropertyValue('--muted').trim();
    const accent = EDITOR_COLORS.wave;
    const line = EDITOR_COLORS.frame;
    const panel = EDITOR_COLORS.surface;
    const dpr = window.devicePixelRatio || 1;

    const view = mixView || fullView(mixSamples);
    const voiceCanvas = voiceCanvasRef.current;
    if (voiceCanvas) {
      const css = voiceCanvas.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      voiceCanvas.width = deviceWidth;
      voiceCanvas.height = deviceHeight;
      const ctx = voiceCanvas.getContext('2d');
      if (ctx) drawVoiceLane(ctx, { deviceWidth, deviceHeight, info: voiceInfo, viewStart: view.start, viewSpan: view.span, accent, line, panel });
    }

    // Ruler: ticks and m:ss labels across the lane width, like the editor ruler.
    const ruler = rulerCanvasRef.current;
    if (ruler && voiceInfo && mixSec > 0) {
      const css = ruler.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      ruler.width = deviceWidth;
      ruler.height = deviceHeight;
      const ctx = ruler.getContext('2d');
      if (ctx) drawRuler(ctx, { deviceWidth, deviceHeight, viewStartSec: viewSec().startSec, viewSpanSec: viewSec().spanSec, line, muted });
    }
  }, [voiceInfo, musicClip, redraw, mixSec, mixSamples, mixView]);

  // Draw each effects block's own canvas from its committed trim peaks.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const accent = EDITOR_COLORS.wave;
    const line = EDITOR_COLORS.frame;
    const panel = EDITOR_COLORS.surface;
    const dpr = window.devicePixelRatio || 1;
    for (const record of clips) {
      const canvas = sfxCanvasRefs.current.get(record.id);
      if (!canvas) continue;
      const entry = buffersRef.current.get(record.sourceId || record.id);
      const deviceWidth = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const deviceHeight = Math.max(1, Math.round(canvas.clientHeight * dpr));
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      drawSfxLane(ctx, { deviceWidth, deviceHeight, entry, record, accent, line, panel });
    }
  }, [clips, voiceInfo, mixView, mixSamples, redraw]);

  // Pure function to compute SFX block geometry for box selection.
  // Uses committed values only (not drag preview).
  const getSfxBlock = (record) => {
    const view = viewSec();
    const endSec = record.loop
      ? record.trimStartSec + Math.max(mixSec - record.offsetSec, 0)
      : record.trimEndSec;
    const layout = clipLayout({ offsetSec: record.offsetSec - view.startSec, startSec: record.trimStartSec, endSec, durationSec: view.spanSec });
    if (layout.widthPct <= 0 || layout.leftPct >= 100 || layout.leftPct + layout.widthPct <= 0) return null;
    return { left: layout.leftPct, width: layout.widthPct, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0) };
  };

  

  const onPanDown = (event) => {
    if (event.button !== 0 || !voiceInfo || dragRef.current || panRef.current) return;
    const box = event.currentTarget;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      width: rect.width,
      view: mixViewRef.current || fullView(mixSamples),
      moved: false,
    };
  };

  const onPanMove = (event) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId || !voiceInfo) return;
    const dx = event.clientX - pan.startX;
    if (!pan.moved && Math.abs(dx) < 4) return;
    if (isFullView(pan.view, mixSamples)) return;
    pan.moved = true;
    setMixView(panByPixels(pan.view, mixSamples, -dx, pan.width));
  };

  const onPanUp = (event) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    panRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) {
      box.releasePointerCapture(event.pointerId);
    }
    if (pan.moved) {
      suppressSeekRef.current = true;
      return;
    }
  };

  const onPanCancel = (event) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    panRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) {
      box.releasePointerCapture(event.pointerId);
    }
  };

  // Shift+drag on the ruler draws a preview range (own ref, 4 px threshold);
  // a plain left drag on the ruler keeps the pan/scrub behaviour above.
  const onRangeDragDown = (event) => {
    if (event.button !== 0 || !voiceInfo || dragRef.current || panRef.current || rangeDragRef.current) return;
    const rect = laneBox();
    if (!rect) return;
    const box = event.currentTarget;
    if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
    rangeDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      width: rect.width,
      left: rect.left,
      anchorSec: timeFromX(event.clientX, rect.left, rect.width, viewSec().startSec, viewSec().spanSec),
      moved: false,
    };
  };

  const onRangeDragMove = (event) => {
    const drag = rangeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !voiceInfo) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const at = timeFromX(event.clientX, drag.left, drag.width, viewSec().startSec, viewSec().spanSec);
    setRange(normalizeRange({ inSec: drag.anchorSec, outSec: at }, mixSecRef.current));
  };

  const onRangeDragUp = (event) => {
    const drag = rangeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    rangeDragRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (drag.moved) { suppressSeekRef.current = true; pushRangeHistory(); }
  };

  const onRangeDragCancel = (event) => {
    const drag = rangeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    rangeDragRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  // Dragging near the playhead scrubs instead of panning. The ruler is 20px
  // tall and the triangle is small, so the grab zone is a few pixels either
  // side; a click still seeks exactly as before.
  const PLAYHEAD_GRAB_PX = 10;
  const PLAYHEAD_MOVE_PX = 3;

  // The lane box is the box the playhead layer draws in: it starts after the
  // 208px header and has the lane width, not the full timeline width.
  const laneBox = () => {
    const lane = lanesRef.current;
    if (!lane) return null;
    const rect = lane.getBoundingClientRect();
    return rect.width > 0 ? { left: rect.left, width: rect.width } : null;
  };

  // Paint the playhead and the time readout straight to the DOM during a drag.
  // A setPosition per pointermove re-renders the whole Mixer and the playhead
  // trails the pointer; the DOM write cannot lag.
  const paintPlayhead = (at) => {
    const left = secToX(at, 100) + '%';
    if (playheadRef.current) playheadRef.current.style.left = left;
    if (playheadHandleRef.current) playheadHandleRef.current.style.left = left;
    if (readoutRef.current && voiceInfo) {
      readoutRef.current.textContent = formatTime(Math.round(at * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)
        + ' / ' + (voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000');
    }
  };

  // Playhead scrub lives in src/mixerGestures.js so the drag can be tested
  // without the component. paintPlayhead, laneBox and the playback loop stay
  // here: the loop paints every frame and the other drags share laneBox.
  const playheadDrag = createPlayheadDrag({
    playheadDragRef,
    timelineRef,
    laneBox,
    viewSec,
    voiceInfo,
    mixSec,
    engineRef,
    playing,
    setPlaying,
    setPosition,
    showStatus,
    logEvent,
    suppressNextClick,
    paintPlayhead,
    movePx: PLAYHEAD_MOVE_PX,
  });
  const {
    onPlayheadPointerDown,
    onPlayheadPointerMove,
    onPlayheadPointerUp,
    onPlayheadPointerCancel,
  } = playheadDrag;

  const onRulerDown = (event) => {
    if (playheadDragRef.current && playheadDragRef.current.settled) playheadDragRef.current = null;
    if (event.button !== 0) return;
    if (event.target.closest?.('.mixer-range-handle')) return;
    const rect = laneBox();
    if (rect && voiceInfo && mixSec > 0) {
      const x = event.clientX - rect.left;
      if (Math.abs(x - secToX(position, rect.width)) <= PLAYHEAD_GRAB_PX) {
        onPlayheadPointerDown(event);
        return;
      }
    }
    if (event.shiftKey) {
      onRangeDragDown(event);
      return;
    }
    onPanDown(event);
  };

  const onRulerMove = (event) => {
    const drag = playheadDragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      onPlayheadPointerMove(event);
      return;
    }
    if (rangeDragRef.current) {
      onRangeDragMove(event);
      return;
    }
    onPanMove(event);
  };

  const onRulerUp = (event) => {
    const drag = playheadDragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      onPlayheadPointerUp(event);
      return;
    }
    if (rangeDragRef.current) {
      onRangeDragUp(event);
      return;
    }
    onPanUp(event);
  };

  const onRulerCancel = (event) => {
    const drag = playheadDragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      onPlayheadPointerCancel(event);
      return;
    }
    if (rangeDragRef.current) {
      onRangeDragCancel(event);
      return;
    }
    onPanCancel(event);
  };

  // Range end handles in the ruler: pixels per second measured from the
  // lanes wrap at pointerdown, each end commits through setIn/setOut.
  const onZoomRangeClick = (event) => {
    event.stopPropagation();
    if (!range || !voiceInfo) return;
    const start = Math.round(range.inSec * voiceInfo.rate);
    const end = Math.round(range.outSec * voiceInfo.rate);
    setMixView(clampView({ start, span: Math.max(MIN_SPAN, end - start) }, mixSamples));
  };

  const onRangeHandleDown = (side) => (event) => {
    if (event.button !== 0 || !voiceInfo || rangeHandleDragRef.current) return;
    event.stopPropagation();
    event.preventDefault();
    const rect = laneBox();
    if (!rect) return;
    const box = event.currentTarget;
    if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
    rangeHandleDragRef.current = {
      pointerId: event.pointerId,
      side,
      width: rect.width,
      left: rect.left,
      pxPerSec0: pxPerSec(rect.width),
    };
  };

  const onRangeHandleMove = (event) => {
    const drag = rangeHandleDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !voiceInfo) return;
    const rawAt = timeFromX(event.clientX, drag.left, drag.width, viewSec().startSec, viewSec().spanSec);
    const at = event.ctrlKey ? snapEdgeSec(rawAt) : rawAt;
    if (drag.side === 'in') setRange((prev) => setIn(prev, at, mixSecRef.current));
    else setRange((prev) => setOut(prev, at, mixSecRef.current));
  };

  const onRangeHandleUp = (event) => {
    const drag = rangeHandleDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    rangeHandleDragRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    suppressSeekRef.current = true;
    pushRangeHistory();
  };

  const onRangeHandleCancel = (event) => {
    const drag = rangeHandleDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    rangeHandleDragRef.current = null;
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  // Middle-mouse pan: separate ref, capture handler on lanes wrap
  const onMidPanDown = (event) => {
    if (event.button !== 1) return;
    if (midPanRef.current) return;
    const wrap = lanesWrapRef.current;
    if (!wrap || !voiceInfo || mixSec <= 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = wrap.getBoundingClientRect();
    if (rect.width <= 0) return;
    wrap.setPointerCapture(event.pointerId);
    midPanRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      width: rect.width,
      view: mixViewRef.current || fullView(mixSamples),
      moved: false,
    };
    wrap.classList.add('mixer-panning');
  };

  const onMidPanMove = (event) => {
    const pan = midPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    const dx = event.clientX - pan.startX;
    if (!pan.moved && Math.abs(dx) < 4) return;
    if (isFullView(pan.view, mixSamples)) return;
    pan.moved = true;
    setMixView(panByPixels(pan.view, mixSamples, -dx, pan.width));
  };

  const onMidPanUp = (event) => {
    const pan = midPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    midPanRef.current = null;
    const wrap = lanesWrapRef.current;
    if (wrap) {
      if (wrap.hasPointerCapture && wrap.hasPointerCapture(event.pointerId)) {
        wrap.releasePointerCapture(event.pointerId);
      }
      wrap.classList.remove('mixer-panning');
    }
  };

  const onMidPanCancel = (event) => {
    const pan = midPanRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    midPanRef.current = null;
    const wrap = lanesWrapRef.current;
    if (wrap) {
      if (wrap.hasPointerCapture && wrap.hasPointerCapture(event.pointerId)) {
        wrap.releasePointerCapture(event.pointerId);
      }
      wrap.classList.remove('mixer-panning');
    }
  };

  // Shift + left drag anywhere in a lane scrubs the timeline. The lanes show
  // the current zoom window, so the pointer maps straight to seconds; the
  // playhead drag path paints and seeks once per frame and resumes on release.
  // Plain left drags keep the middle-mouse pan, the ruler range, block and
  // trim/fade behaviour; controls and handles never scrub.
  const isScrubTarget = (target) => {
    if (!(target instanceof Element)) return false;
    if (target.closest('.mixer-ruler')) return false;
    if (target.closest('.mixer-track-controls, .mixer-range-handle, .mixer-trim-handle, .mixer-fade-handle, .mixer-fade-strip, .mixer-sfx-block, button, input, select, textarea, [role="slider"]')) return false;
    return true;
  };

  const hasActiveMixerDrag = () => Boolean(panRef.current || dragRef.current || sfxDragRef.current || rangeDragRef.current || rangeHandleDragRef.current || midPanRef.current || playheadDragRef.current);

  const onLanesPointerDownCapture = (event) => {
    if (event.button !== 0 || !event.shiftKey) return false;
    if (playheadDragRef.current && playheadDragRef.current.settled) playheadDragRef.current = null;
    if (hasActiveMixerDrag() || !isScrubTarget(event.target)) return false;
    if (!voiceInfo || mixSec <= 0 || !engineRef.current) return false;
    boxCancelRef.current?.();
    event.preventDefault();
    event.stopPropagation();
    setScrubShowingPlayhead(true);
    onPlayheadPointerDown(event, true);
    return true;
  };

  const onLanesPointerMove = (event) => {
    if (playheadDragRef.current) {
      onPlayheadPointerMove(event);
      return true;
    }
    if (midPanRef.current && midPanRef.current.pointerId === event.pointerId) {
      onMidPanMove(event);
      return true;
    }
    return false;
  };

  const onLanesPointerUp = (event) => {
    const drag = playheadDragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      onPlayheadPointerUp(event);
      playheadDragRef.current = null;
      setScrubShowingPlayhead(false);
      return true;
    }
    if (midPanRef.current && midPanRef.current.pointerId === event.pointerId) {
      onMidPanUp(event);
      return true;
    }
    return false;
  };

  const onLanesPointerCancel = (event) => {
    const drag = playheadDragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      onPlayheadPointerCancel(event);
      playheadDragRef.current = null;
      setScrubShowingPlayhead(false);
      return true;
    }
    if (midPanRef.current && midPanRef.current.pointerId === event.pointerId) {
      onMidPanCancel(event);
      return true;
    }
    return false;
  };

  // The lanes wrap keeps its React handlers for the middle-mouse pan; these
  // native listeners add the Shift scrub and stop the event when a drag is
  // handled so the React bubble handlers cannot run the same gesture twice.
  const lanesHandlersRef = useRef(null);
  lanesHandlersRef.current = { down: onLanesPointerDownCapture, move: onLanesPointerMove, up: onLanesPointerUp, cancel: onLanesPointerCancel };

  useEffect(() => {
    const el = lanesWrapRef.current;
    if (!el) return undefined;
    const down = (event) => { if (lanesHandlersRef.current.down(event)) event.stopPropagation(); };
    const move = (event) => { if (lanesHandlersRef.current.move(event)) event.stopPropagation(); };
    const up = (event) => { if (lanesHandlersRef.current.up(event)) event.stopPropagation(); };
    const cancel = (event) => { if (lanesHandlersRef.current.cancel(event)) event.stopPropagation(); };
    el.addEventListener('pointerdown', down, true);
    el.addEventListener('pointermove', move, true);
    el.addEventListener('pointerup', up, true);
    el.addEventListener('pointercancel', cancel, true);
    return () => {
      el.removeEventListener('pointerdown', down, true);
      el.removeEventListener('pointermove', move, true);
      el.removeEventListener('pointerup', up, true);
      el.removeEventListener('pointercancel', cancel, true);
    };
  }, []);

  // Prevent browser autoscroll on middle-click
  const onMidMouseDown = (event) => {
    if (event.button === 1) event.preventDefault();
  };

  const onMidAuxClick = (event) => {
    if (event.button === 1) event.preventDefault();
  };

  const showFullView = () => {
    if (voiceInfo) setMixView(fullView(mixSamples));
  };

  const seekAt = (event) => {
    if (playheadDragRef.current && playheadDragRef.current.settled) {
      playheadDragRef.current = null;
      return;
    }
    if (suppressSeekRef.current) {
      suppressSeekRef.current = false;
      return;
    }
    const engine = engineRef.current;
    if (!engine || mixSec <= 0) return;
    const rect = laneBox();
    if (!rect) return;
    const at = timeFromX(event.clientX, rect.left, rect.width, viewSec().startSec, viewSec().spanSec);
    try {
      engine.seek(at);
      setPosition(at);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer seek failed: ' + e.message);
    }
  };

  const onPlayPause = () => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      if (playing) {
        engine.pause();
        setPlaying(false);
        setPosition(engine.getPosition());
      } else {
        if (loopPlay) {
          const at = engine.getPosition();
          const startAt = startPosition({ positionSec: at, range, enabled: true });
          if (startAt !== at) engine.seek(startAt);
        }
        if (engine.play()) {
          setPlaying(true);
        }
      }
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer play failed: ' + e.message);
    }
  };

  const onStop = () => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      engine.pause();
      engine.seek(0);
      setPlaying(false);
      setPosition(0);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer stop failed: ' + e.message);
    }
  };

  const viewNow = viewSec();
  const playheadVisible = Boolean(voiceInfo) && (scrubShowsPlayhead || (position >= viewNow.startSec && position <= viewNow.startSec + viewNow.spanSec));
  const playheadLeft = secToX(position, 100) + '%';
  const rangePct = range ? { left: secToX(range.inSec, 100), right: secToX(range.outSec, 100) } : null;
  const rangeBand = rangePct && rangePct.right > 0 && rangePct.left < 100
    ? { left: Math.max(0, rangePct.left), width: Math.min(100, rangePct.right) - Math.max(0, rangePct.left) }
    : null;
  const rangeTimeText = range && voiceInfo
    ? formatTime(Math.round(range.inSec * voiceInfo.rate), voiceInfo.rate) + ' - ' + formatTime(Math.round(range.outSec * voiceInfo.rate), voiceInfo.rate)
    : '';
  const currentMixView = mixView || fullView(mixSamples);
  const onZoomInClick = () => {
    if (voiceInfo) setMixView(zoomAt(currentMixView, mixSamples, 1.5, currentMixView.start + currentMixView.span / 2));
  };
  const onZoomOutClick = () => {
    if (voiceInfo) setMixView(zoomAt(currentMixView, mixSamples, 1 / 1.5, currentMixView.start + currentMixView.span / 2));
  };
  zoomInRef.current = onZoomInClick;
  zoomOutRef.current = onZoomOutClick;

  blockOffsetsRef.current = blockOffsets;

  // Clips as blocks: build the layout, arrange it into one mono buffer and
  // load it through the same voice fields the normal scope load uses.
  const loadClipsVoice = () => {
    if (!pushedClips || pushedClips.length === 0) return;
    const rate = pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 0);
    if (!rate) { const message = 'Load a voice first.'; showStatus(message, true); logEvent('Mixer blocks: ' + message); return; }
    const layout = defaultLayout(pushedClips, rate, 0.3);
    const seconds = arrangedSeconds(layout, rate);
    if (seconds > MAX_ARRANGED_SECONDS) {
      const message = 'Voice is too long for the Mixer (' + Math.floor(seconds) + ' s, maximum 600 s). Choose a single chunk.';
      showStatus(message, true);
      logEvent('Mixer blocks too long: ' + message);
      return;
    }
    const source = voiceRef.current.samples;
    clipsSourceRef.current = source;
    clipsDefaultRef.current = layout.map((clip) => clip.offsetSec);
    const samples = arrangeClips({ samples: source, rate, clips: layout, totalSec: seconds });
    blockOffsetsRef.current = layout.map((clip) => clip.offsetSec);
    setBlockOffsets(blockOffsetsRef.current);
    voiceRef.current = { samples, rate, offsets: null, indexes: null };
    setVoiceInfo({ peaks: buildPeaks(samples), samples, total: samples.length, rate });
    setVoiceText(formatTime(samples.length, rate));
    reloadMusicEngine();
  };

  // Saved mixes: one record per project in the voice-mix/mixes store. The
  // JSON-safe values and the music File are written; the voice, video and
  // effect buffers are not, so they are chosen again after a reload.
  const getMixStore = () => {
    if (!mixStoreRef.current) mixStoreRef.current = createMixStore();
    return mixStoreRef.current;
  };

  const buildSavedRecord = () => {
    const files = {};
    for (const clip of clips) {
      const sourceId = clip.sourceId || clip.id;
      const entry = buffersRef.current.get(sourceId);
      if (entry && entry.file) files[sourceId] = entry.file;
    }
    return buildV2Record(
      { ...takeSnapshot(liveRef.current), items: clips, tracks },
      files,
    );
  };

  // The mix content without the playback position and the view: those live in
  // the mix position store, so dragging the playhead never rewrites the blob.
  const mixContentKey = () => {
    const values = toSavedMix(takeSnapshot(liveRef.current));
    delete values.position;
    delete values.mixView;
    try { return JSON.stringify(values); } catch { return ''; }
  };

  const saveMixNow = async () => {
    if (!voiceRef.current) return false;
    const id = projectIdRef.current;
    if (!id) return false;
    const content = mixContentKey();
    if (content === lastSavedContentRef.current) return false;
    try {
      const prepared = await prepareSave(getMixStore(), id, buildSavedRecord());
      if (!prepared.ok) {
        showStatus(prepared.reason, true);
        logEvent('Mixer save failed: ' + prepared.reason);
        return false;
      }
      lastSavedContentRef.current = content;
      logEvent('Mixer saved');
      return true;
    } catch (e) {
      const msg = e && e.message ? e.message : 'error';
      showStatus(msg, true);
      logEvent('Mixer save failed: ' + msg);
      return false;
    }
  };

  // Debounced 800 ms after any session change; the unmount flush writes the
  // latest values even when the timer is still pending.
  useEffect(() => {
    if (!projectIdRef.current || !voiceRef.current) return undefined;
    if (mixSaveTimerRef.current !== null) clearTimeout(mixSaveTimerRef.current);
    mixSaveTimerRef.current = setTimeout(() => {
      mixSaveTimerRef.current = null;
      saveMixNow();
    }, 800);
    return undefined;
  }, [scope, voiceInfo, musicInfo, musicTrim, params, clips, range, loopPlay,
    mixView, videoName, videoDuration, videoOffset, videoMuted,
    videoVolume, videoAudioRemoved, position, blockOffsets, historyVersion, projectId]);

  useEffect(() => () => {
    if (mixSaveTimerRef.current !== null) {
      clearTimeout(mixSaveTimerRef.current);
      mixSaveTimerRef.current = null;
    }
    if (voiceRef.current) saveMixNow();
  }, []);

  // A saved clips mix must match the scope currently available; a stale scope
  // must not load, it must tell the user to generate the audio again. The
  // clip list is not a SESSION_FIELD, so fromSavedMix drops it: the metadata
  // travels with the record in `saved`, not inside `values`.
  const savedClipsScopeMismatch = (saved) => {
    if (!saved || saved.values.scope !== 'clips') return false;
    const metadata = saved.pushedClips;
    if (!metadata || !metadata.scopeValue) return true;
    return metadata.scopeValue !== pushedClipsScope;
  };

  // Restore a saved mix when the Mixer opens with an empty session. A session
  // snapshot wins: with one, this never reads the record.
  useEffect(() => {
    if (restoredSnapshot || !projectIdRef.current) return undefined;
    if (restoreProjectRef.current === projectIdRef.current) return undefined;
    if (voiceInfoRef.current && projectIdRef.current !== initialProjectRef.current) return undefined;
    restoreProjectRef.current = projectIdRef.current;
    let cancelled = false;
    const loadSaved = async () => {
      const raw = await getMixStore().get(projectIdRef.current);
      if (cancelled || !raw) return;
      let values = null;
      let files = {};
      if (raw.version === 2) {
        const restored = await restoreV2(getMixStore(), projectIdRef.current);
        if (!restored.ok) {
          showStatus(restored.reason, true);
          logEvent('Mixer restore failed: ' + restored.reason);
          return;
        }
        values = restored.values;
        files = restored.files || {};
      } else {
        values = fromSavedMix(raw);
        if (!values) return;
      }
      const saved = {
        values,
        files,
        musicFile: files.music || raw.musicFile || null,
        hadVideo: Boolean(raw.hadVideo),
        hadEffects: Boolean(raw.hadEffects),
        pushedClips: raw.pushedClips || null,
      };
      if (savedClipsScopeMismatch(saved)) {
        const reason = 'The audio for these clips is not available. Generate it again.';
        showStatus(reason, true);
        logEvent('Mixer restore: ' + reason);
        return;
      }
      pendingSavedRef.current = saved;
      if (voiceInfoRef.current) {
        const current = pendingSavedRef.current;
        pendingSavedRef.current = null;
        if (!applySavedMix(current)) pendingSavedRef.current = current;
      }
    };
    loadSaved().catch((e) => {
      if (cancelled) return;
      const msg = e && e.message ? e.message : 'error';
      showStatus(msg, true);
      logEvent('Mixer load failed: ' + msg);
    });
    return () => { cancelled = true; };
  }, [projectId, restoredSnapshot]);

  const applySavedMix = async (saved) => {
    const values = saved.values;
    if (savedClipsScopeMismatch(saved)) {
      const reason = 'The audio for these clips is not available. Generate it again.';
      showStatus(reason, true);
      logEvent('Mixer restore: ' + reason);
      return true;
    }
    const rate = voiceRef.current ? voiceRef.current.rate : 0;
    if (!rate) return false;
    if (values.scope === 'clips') {
      if (!pushedClips || pushedClips.length === 0) {
        const reason = 'The audio for these clips is not available. Generate it again.';
        showStatus(reason, true);
        logEvent('Mixer restore: ' + reason);
        return true;
      }
      if (scope !== 'clips') {
        applyScope('clips');
        loadClipsVoice();
        return false;
      }
    } else if (values.scope && scopeOptions.some((option) => option.value === values.scope) && values.scope !== scope) {
      applyScope(values.scope);
      loadVoiceInto(values.scope);
      return false;
    }
    setParams(normalizeParams(values.params || DEFAULT_PARAMS));
    if (values.range) setRange(values.range);
    if (values.mixView) {
      const restored = restoreMixerPosition(values.mixView, mixSamples, mixSec, rate);
      if (restored) { setMixView(restored.view); setPosition(restored.positionSec); }
    }
    if (Array.isArray(values.blockOffsets)) {
      const count = pushedClips ? pushedClips.length : 0;
      setBlockOffsets(values.blockOffsets.filter((n) => typeof n === 'number' && Number.isFinite(n)).slice(0, count));
    }
    setLoopPlay(Boolean(values.loopPlay));
    setTracks(Array.isArray(values.tracks) ? values.tracks.map((entry) => ({ ...entry })) : []);
    const items = Array.isArray(values.items) ? values.items : [];
    const restoredClips = [];
    let missing = 0;
    if (saved.files && Object.keys(saved.files).length > 0) {
      for (const item of items) {
        const sourceId = item.sourceId || item.id;
        const file = saved.files[sourceId];
        if (!file) { missing += 1; continue; }
        try {
          const loaded = await loadMusicFile({
            name: file.name || 'sound effect',
            size: file.size,
            readBytes: async () => file.arrayBuffer(),
            decode: decodeAudio,
            rate,
          });
          buffersRef.current.set(sourceId, {
            name: loaded.name, file,
            channels: loaded.channels, rate: loaded.sampleRate,
            seconds: loaded.seconds, peaks: buildPeaks(loaded.channels[0]),
          });
          restoredClips.push({
            id: item.id, name: item.name || 'Sound effect', sourceId,
            track: item.track, offsetSec: item.offsetSec,
            trimStartSec: item.trimStartSec, trimEndSec: item.trimEndSec,
            gain: item.gain, fadeInSec: item.fadeInSec, fadeOutSec: item.fadeOutSec,
            loop: item.loop, duck: item.duck,
          });
        } catch (e) {
          missing += 1;
          logEvent('Mixer restore clip failed: ' + (e && e.message ? e.message : 'error'));
        }
      }
    }
    setClips(restoredClips);
    if (missing > 0) {
      const reason = saved.format === 1
        ? 'Video and sound effects were not saved. Choose them again.'
        : 'The audio for these clips is not available. Choose the files again.';
      showStatus(reason, true);
      logEvent('Mixer restore missing: ' + missing);
    }
    return true;
  };

  useEffect(() => {
    if (!pendingSavedRef.current || !voiceInfo) return;
    const saved = pendingSavedRef.current;
    pendingSavedRef.current = null;
    if (!applySavedMix(saved)) pendingSavedRef.current = saved;
  }, [voiceInfo]);

  // One history entry and one buffer rebuild per released drag.
  const commitBlockMove = (index, offsetSec) => {
    const next = blockOffsetsRef.current.slice();
    if (index < 0 || index >= next.length) return;
    next[index] = offsetSec;
    blockOffsetsRef.current = next;
    setBlockOffsets(next);
    const layout = defaultLayout(pushedClips, pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 1), 0.3);
    layout.forEach((clip, i) => { clip.offsetSec = next[i] || 0; });
    const seconds = arrangedSeconds(layout, pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 1));
    if (seconds > MAX_ARRANGED_SECONDS) return;
    const samples = arrangeClips({ samples: clipsSourceRef.current, rate: pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 1), clips: layout, totalSec: seconds });
    voiceRef.current = { samples, rate: pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 1), offsets: null, indexes: null };
    setVoiceInfo({ peaks: buildPeaks(samples), samples, total: samples.length, rate: pushedClipsRate || (voiceRef.current ? voiceRef.current.rate : 1) });
    historyRef.current = push(historyRef.current, mixerPresent(clips, tracks, rangeRef.current));
    setHistoryVersion((n) => n + 1);
  };

  const blockBlocks = useMemo(() => {
    if (!pushedClips || pushedClips.length === 0 || mixSec <= 0) return [];
    const lengthOf = (clip) => Math.max(0, (clip.endSample - clip.startSample) / clip.rate);
    return pushedClips.map((clip, index) => {
      const offsetSec = blockOffsets[index] || 0;
      const lengthSec = lengthOf(clip);
      return {
        id: String(index),
        name: clip.name || ('Clip ' + (index + 1)),
        offsetSec,
        lengthSec,
        left: (offsetSec / mixSec) * 100,
        width: Math.min(100, (lengthSec / mixSec) * 100),
        overlap: pushedClips.some((other, o) => o !== index && offsetSec < (blockOffsets[o] || 0) + lengthOf(other) && (blockOffsets[o] || 0) < offsetSec + lengthSec),
        defaultOffsetSec: clipsDefaultRef.current[index] || 0,
      };
    });
  }, [pushedClips, blockOffsets, mixSec]);

  return (
    <div className="mixer-panel-shell">
    <div className="mixer-panel" ref={rootRef} onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      {headSlot ? createPortal(
        <>
          <span className="studio-head-group mixer-head-group">
            <button type="button" className="head-btn" disabled={Boolean(mixExportDisabledReason)} title={mixExportDisabledReason || undefined} onClick={onDownloadMix}>Download</button>
            <button type="button" className="head-btn" aria-label="Export SRT" disabled={srtReason !== ''} title={srtReason !== '' ? srtReason : undefined} onClick={onExportVideoSrt}>SRT</button>
            <PushButton className="head-btn" disabled={Boolean(mixExportDisabledReason)} title={mixExportDisabledReason} getClip={getMixWav} onLog={logEvent} showBlenderIcon />
            <button type="button" className="head-btn" data-push-icons="true" aria-label="Push tracks" disabled={Boolean(mixExportDisabledReason) || stemsPushing} title={stemsPushing ? 'Pushing tracks...' : mixExportDisabledReason || 'Push tracks'} onClick={onPushTracks}>
              <BlenderIcon />
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h16" /></svg>
            </button>
          </span>
        </>
      , headSlot) : null}
      <input ref={fileRef} type="file" accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => onMusicChosen(e.target.files && e.target.files[0])} />
      <input ref={sfxFileRef} type="file" multiple accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => { applyEffectFiles(e.target.files); e.target.value = ''; }} />
      <div className="mixer-body" style={libraryOpen && libraryHeight ? { paddingBottom: libraryHeight + 'px' } : undefined}>
        <div className="mixer-stage-row" ref={stageRowRef} style={videoUrl ? { '--mixer-video-w': computeVideoWidthPx(videoDockWidth, stageRowWidth, 0, portraitVideo ? portraitPanelWidth : null) + 'px' } : undefined}>
          <div className="mixer-lanes-block">
                <div className="mixer-rows-area">
                <div className="mixer-timeline-rows" ref={timelineRef}>
                  <div className="mixer-chip-row">
                    <div className="clip-time-row">
                      <span className="edit-timecode" ref={readoutRef}>{formatTime(Math.round(position * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)} / {voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000'}</span>
                    </div>
                  </div>
                  <div className="mixer-lanes-wrap" ref={lanesWrapRef} onPointerDownCapture={onMidPanDown} onPointerMove={onMidPanMove} onPointerUp={onMidPanUp} onPointerCancel={onMidPanCancel} onMouseDown={onMidMouseDown} onAuxClick={onMidAuxClick}>
                    <div className="mixer-ruler-row">
                      <span className="mixer-ruler-spacer">{rangeBand ? <span className="mixer-range-times">{rangeTimeText}</span> : null}</span>
                      <div className="mixer-ruler edit-ruler" data-no-box onClick={seekAt} onPointerDown={onRulerDown} onPointerMove={onRulerMove} onPointerUp={onRulerUp} onPointerCancel={onRulerCancel} onDoubleClick={showFullView}>
                        <canvas className="mixer-ruler-canvas" ref={rulerCanvasRef} />
                        {rangeBand ? <div className="mixer-range-band" style={{ left: rangeBand.left + '%', width: rangeBand.width + '%' }} aria-hidden="true" /> : null}
                        {rangeBand ? <span className="mixer-range-handle mixer-range-handle-in" style={{ left: rangeBand.left + '%' }} title="Move start" onPointerDown={onRangeHandleDown('in')} onPointerMove={onRangeHandleMove} onPointerUp={onRangeHandleUp} onPointerCancel={onRangeHandleCancel} onLostPointerCapture={onRangeHandleCancel} /> : null}
                        {rangeBand ? <span className="mixer-range-handle mixer-range-handle-out" style={{ left: (rangeBand.left + rangeBand.width) + '%' }} title="Move end" onPointerDown={onRangeHandleDown('out')} onPointerMove={onRangeHandleMove} onPointerUp={onRangeHandleUp} onPointerCancel={onRangeHandleCancel} onLostPointerCapture={onRangeHandleCancel} /> : null}
                      </div>
                    </div>
                    <div className="mixer-lanes" ref={lanesRef} style={{'--mixer-lane-count': 3 + (videoUrl ? 1 : 0)}}>
                      <div className={'mixer-track-row' + (params.voiceGain === 0 ? ' mixer-track-muted' : '')}>
                        <MixerHead
                          label="VOICE"
                          muted={params.voiceGain === 0}
                          volume={params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain}
                          onToggleMute={() => { if (params.voiceGain === 0) setParams((prev) => normalizeParams({ ...prev, voiceGain: voiceLastGainRef.current })); else { voiceLastGainRef.current = params.voiceGain; setParams((prev) => normalizeParams({ ...prev, voiceGain: 0 })); } }}
                          onVolumeChange={(value) => { if (value > 0) voiceLastGainRef.current = value; setParams((prev) => normalizeParams({ ...prev, voiceGain: value })); }}
                          volumeDisabled={params.voiceGain === 0}
                          volumeAriaLabel="Voice volume"
                          muteLabel="Mute voice"
                          unmuteLabel="Unmute voice"
                        />
                        <div className="mixer-lane" onClick={seekAt} onDoubleClick={showFullView}>
                          <canvas className="mixer-lane-canvas" ref={voiceCanvasRef} />
                          {cutMarkers.samples.length > 0 && voiceInfo ? (
                            <div className="edit-cutmarks" aria-hidden="true">
                              {markerOverlay({ markers: cutMarkers.samples, rate: cutMarkers.rate, startSec: viewSec().startSec, endSec: viewSec().startSec + viewSec().spanSec }).map((marker) => (
                                <span key={marker.index} className="edit-cutmark" style={{ left: marker.pct + '%' }}><b>{marker.index}</b></span>
                              ))}
                            </div>
                          ) : null}
                          {pushedClips.length > 0 ? <MixerBlocks blocks={blockBlocks} mixSec={mixSec} onMove={(id, offset) => commitBlockMove(Number(id), offset)} onReset={(id) => commitBlockMove(Number(id), clipsDefaultRef[Number(id)] || 0)} /> : null}
                          {blockBlocks.some((block) => block.overlap) ? <div className="mixer-blocks-message">Blocks overlap: they are summed.</div> : null}
                          {voiceInfo ? null : <div className="mixer-lane-empty">No voice loaded.</div>}
                        </div>
                      </div>
                      <div className="mixer-track-box" style={{'--mixer-track-count': visibleTracks.length}}>
                      {tracks.map((track) => {
                        // A saved mix can still hold lanes 5-6; they render only
                        // while a clip is on them.
                        if (!visibleTrackNumbers.has(track.track)) return null;
                        const laneEl = trackLaneRefs.current.get(track.track);
                        const laneClips = clips.filter((clip) => clip.track === track.track);
                        return (
                          <div className={'mixer-track-row mixer-track-' + track.track + (track.mute ? ' mixer-track-muted' : '')} data-track={track.track} key={track.track}>
                            <MixerHead
                              label={null}
                              muted={track.mute}
                              volume={track.mute ? track.volume : track.volume || 1}
                              onToggleMute={() => setTracks((prev) => prev.map((entry) => entry.track === track.track ? { ...entry, mute: !entry.mute, volume: entry.mute ? (entry.volume || 1) : entry.volume } : entry))}
                              onVolumeChange={(value) => setTracks((prev) => prev.map((entry) => entry.track === track.track ? { ...entry, volume: value, mute: false } : entry))}
                              volumeDisabled={track.mute}
                              volumeAriaLabel={'Track ' + track.track + ' volume'}
                              muteLabel={'Mute track ' + track.track}
                              unmuteLabel={'Unmute track ' + track.track}
                              tools={
                                <div className="mixer-lane-buttons">
                                  <button
                                    type="button"
                                    className={'icon-btn edit-tool' + (track.duck ? ' play-active' : '')}
                                    aria-label={"Duck track " + track.track}
                                    aria-pressed={track.duck}
                                    title={'Duck track ' + track.track}
                                    onClick={() => {
                                      setTracks((prev) => prev.map((entry) => entry.track === track.track ? { ...entry, duck: !entry.duck } : entry));
                                    }}
                                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 15.5L19 19M19 15.5l-3.5 3.5" /></svg></button>
                                  <button
                                    type="button"
                                    className={'icon-btn edit-tool' + (track.loop ? ' play-active' : '')}
                                    aria-label={"Loop track " + track.track}
                                    aria-pressed={track.loop}
                                    title={'Loop track ' + track.track}
                                    onClick={() => {
                                      setTracks((prev) => prev.map((entry) => entry.track === track.track ? { ...entry, loop: !entry.loop } : entry));
                                      setClips((prev) => prev.map((clip) => clip.track === track.track ? { ...clip, loop: !track.loop } : clip));
                                    }}
                                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg></button>
                                </div>
                              }
                            />
                            <div
                              ref={(el) => { if (el) trackLaneRefs.current.set(track.track, el); else trackLaneRefs.current.delete(track.track); }}
                              className={'mixer-lane mixer-track-lane' + (trackDropActive.includes(track.track) ? ' mixer-drop-active' : '') + (dragOverTrack === track.track ? ' mixer-track-drag-over' : '') + (laneClips.length === 0 ? ' mixer-lane-collapsed' : '')}
                              data-track={track.track}
                              onDragEnter={onTrackDragEnter} onDragOver={onTrackDragEnter} onDragLeave={onTrackDragLeave} onDrop={(event) => onTrackDrop(track.track, event)}
                              onClick={laneClips.length === 0 ? () => openPickerForTrack(track.track) : undefined}
                            >
                              {laneClips.map((record) => {
                                const eff = sfxRecordNow(record);
                                const block = getSfxBlock(eff);
                                if (!block) return null;
                                const selected = clipSelectedIds.includes(record.id);
                                const fadeInPct = block.clipSec > 0 ? (eff.fadeInSec / block.clipSec) * 100 : 0;
                                const fadeOutPct = block.clipSec > 0 ? (eff.fadeOutSec / block.clipSec) * 100 : 0;
                                const sfxDragKind = sfxDragRef.current && sfxDragRef.current.id === record.id ? sfxDragRef.current.kind : null;
                                const blockWidthPx = block.width / 100 * (laneEl?.clientWidth || 0);
                                const showTrimHandles = blockWidthPx >= 48;
                                const isPreview = sfxPreview && sfxPreview.id === record.id;
                                const previewDelta = sfxPreview && sfxPreview.kind === 'block' ? sfxPreview.deltas?.[record.id] : 0;
                                const danger = isPreview && sfxPreview.danger;
                                return (
                                  <div key={record.id} data-id={record.id} className={'mixer-sfx-block' + (selected ? ' mixer-sfx-block-selected' : '') + (eff.loop ? ' mixer-sfx-block-loop' : '') + (danger ? ' mixer-sfx-block-danger' : '')} style={{ left: block.left + '%', width: block.width + '%', top: 0, height: '100%', transform: previewDelta ? `translateX(${previewDelta}px)` : undefined }} title={record.name} onClick={(event) => { event.stopPropagation(); if (suppressBlockClickRef.current) { suppressBlockClickRef.current = false; return; } if (event.target.closest('.mixer-trim-handle, .mixer-fade-handle')) return; setClipSelectedIds((current) => current.length === 1 && current[0] === record.id ? [] : [record.id]); setMusicSelected(false); }} onPointerDown={(event) => onSfxBlockDown(event, record, laneEl)} onPointerMove={onSfxBlockMove} onPointerUp={onSfxBlockUp} onPointerCancel={onSfxBlockCancel} onLostPointerCapture={onSfxBlockCancel}>
                                    <canvas className="mixer-sfx-canvas" ref={(el) => { if (el) sfxCanvasRefs.current.set(record.id, el); else sfxCanvasRefs.current.delete(record.id); }} />
                                    <span className="mixer-sfx-name">{record.name}</span>
                                    <svg className="mixer-fade-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                                      {eff.fadeInSec > 0 && block.clipSec > 0 ? (
                                        <>
                                          <polygon className="mixer-fade-fill" points={'0,0 ' + fadeInPct + ',0 0,100'} />
                                          <line className="mixer-fade-line" x1="0" y1="100" x2={fadeInPct} y2="0" />
                                        </>
                                      ) : null}
                                      {eff.fadeOutSec > 0 && block.clipSec > 0 ? (
                                        <>
                                          <polygon className="mixer-fade-fill" points={(100 - fadeOutPct) + ',0 100,0 100,100'} />
                                          <line className="mixer-fade-line" x1={100 - fadeOutPct} y1="0" x2="100" y2="100" />
                                        </>
                                      ) : null}
                                    </svg>
                                    {showTrimHandles ? (
                                      <>
                                        <span className="mixer-trim-handle mixer-trim-start mixer-sfx-trim-handle" title="Crop" onPointerDown={onSfxTrimDown('left', record.id, laneEl)} onPointerMove={onSfxTrimMove} onPointerUp={onSfxTrimUp} onPointerCancel={onSfxTrimCancel} onLostPointerCapture={onSfxTrimCancel} onDoubleClick={onSfxTrimDoubleClick('left', record.id)} />
                                        <span className="mixer-trim-handle mixer-trim-end mixer-sfx-trim-handle" title="Crop" onPointerDown={onSfxTrimDown('right', record.id, laneEl)} onPointerMove={onSfxTrimMove} onPointerUp={onSfxTrimUp} onPointerCancel={onSfxTrimCancel} onLostPointerCapture={onSfxTrimCancel} onDoubleClick={onSfxTrimDoubleClick('right', record.id)} />
                                      </>
                                    ) : null}
                                    <span className="mixer-fade-handle mixer-fade-in mixer-sfx-fade-handle" style={{ left: 'clamp(5px, ' + fadeInPct + '%, calc(100% - 5px))' }} title="Fade in" onPointerDown={onSfxFadeDown('in', record.id, laneEl)} onPointerMove={onSfxFadeMove} onPointerUp={onSfxFadeUp} onPointerCancel={onSfxFadeCancel} onLostPointerCapture={onSfxFadeCancel} onDoubleClick={onSfxFadeDoubleClick('in', record.id)} />
                                    <span className="mixer-fade-handle mixer-fade-out mixer-sfx-fade-handle" style={{ left: 'clamp(5px, ' + (100 - fadeOutPct) + '%, calc(100% - 5px))' }} title="Fade out" onPointerDown={onSfxFadeDown('out', record.id, laneEl)} onPointerMove={onSfxFadeMove} onPointerUp={onSfxFadeUp} onPointerCancel={onSfxFadeCancel} onLostPointerCapture={onSfxFadeCancel} onDoubleClick={onSfxFadeDoubleClick('out', record.id)} />
                                    {sfxDragKind === 'fade-in' ? <span className="mixer-fade-label mixer-sfx-fade-label" style={{ left: 'calc(' + fadeInPct + '% + 14px)' }}>{'in ' + Math.round(eff.fadeInSec * 10000) / 10 + ' ms'}</span> : null}
                                    {sfxDragKind === 'fade-out' ? <span className="mixer-fade-label mixer-sfx-fade-label" style={{ left: 'calc(' + (100 - fadeOutPct) + '% + 14px)' }}>{'out ' + Math.round(eff.fadeOutSec * 10000) / 10 + ' ms'}</span> : null}
                                    {sfxDragKind === 'block' ? <span className="mixer-offset-readout mixer-sfx-offset-readout">{signedOffsetText(eff.offsetSec)}</span> : null}
                                  </div>
                                );
                              })}
                            </div>
                            <input ref={(el) => { if (el) trackFileRefs.current.set(track.track, el); else trackFileRefs.current.delete(track.track); }} type="file" multiple accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => { addFilesToTrack(track.track, e.target.files, position); e.target.value = ''; }} />
                          </div>
                        );
                      })}
                      {visibleTracks.every((track) => clips.filter((clip) => clip.track === track.track).length === 0) ? (
                        <div className="mixer-track-empty">Drop audio on any track</div>
                      ) : null}
                      </div>
                      {videoUrl ? (
                        <div className={'mixer-track-row mixer-video-track' + (videoMuted ? ' mixer-track-muted' : '')}>
                          <MixerHead
                          label="VIDEO"
                          muted={videoMuted}
                          volume={videoVolume}
                          onToggleMute={toggleVideoMute}
                          onVolumeChange={(value) => setVideoAudioVolume(value)}
                          volumeDisabled={videoMuted}
                          volumeAriaLabel="Video volume"
                          muteLabel="Mute video audio"
                          unmuteLabel="Unmute video audio"
                        />
                          <div className="mixer-lane-buttons">
                            <button type="button" className="icon-btn edit-tool mixer-remove" aria-label="Remove video" title="Remove video" onClick={handleRemoveVideo}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                            <button
                              type="button"
                              className={'icon-btn edit-tool' + (params.videoDuck ? ' play-active' : '')}
                              aria-label="Duck video"
                              aria-pressed={params.videoDuck}
                              title={!videoAudioInfo || videoAudioRemoved ? 'No video audio' : (params.videoDuck ? 'Stop duck' : 'Duck video')}
                              disabled={!videoAudioInfo || videoAudioRemoved}
                              onClick={() => setParams((prev) => normalizeParams({ ...prev, videoDuck: !prev.videoDuck }))}
                            ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 15.5L19 19M19 15.5l-3.5 3.5" /></svg></button>
                            <button
                              type="button"
                              className={'icon-btn edit-tool' + (videoLoop ? ' play-active' : '')}
                              aria-label="Loop video"
                              aria-pressed={videoLoop}
                              title={videoLoop ? 'Stop loop' : 'Loop video'}
                              onClick={() => setVideoLoop(!videoLoop)}
                            ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg></button>
                            <button type="button" className="icon-btn edit-tool" aria-label="Replace video" title="Replace video" onClick={openVideoDockPicker}>
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></svg>
                            </button>
                          </div>
                          <VideoAudioLane
                            peaks={videoAudioRemoved ? null : (videoAudioInfo ? videoAudioInfo.peaks : null)}
                            durationSec={videoDuration}
                            offsetSec={videoOffset}
                            muted={videoMuted}
                            loop={videoLoop}
                            mixSec={mixSec}
                            reason={videoAudioError}
                            viewStartSec={viewSec().startSec}
                            viewSpanSec={viewSec().spanSec}
                            resizeTick={redraw}
                            dragActive={videoDragRef.current !== null}
                            onPointerDown={beginVideoDrag}
                            onPointerMove={moveVideoDrag}
                            onPointerUp={endVideoDrag}
                            onPointerCancel={endVideoDrag}
                            onDoubleClick={resetVideoOffset}
                            footer={
                              <div className="mixer-lane-caption">
                                <span className="mixer-lane-caption-name" title={videoName}>{videoName}</span>
                                <span className="mixer-lane-caption-length">{formatTime(videoDuration, 1)}</span>
                              </div>
                            }
                          />
                        </div>
                      ) : null}
                    </div>
                    <div className="mixer-playhead-layer" style={{ left: 'var(--lane-head-w)', right: 0, top: 0, bottom: playheadBottom === null ? undefined : playheadBottom + 'px', pointerEvents: 'none' }}>
                      {playheadVisible ? <div className="mixer-playhead" ref={playheadRef} style={{ left: playheadLeft, top: 0, bottom: 0 }} aria-hidden="true" /> : null}
                    </div>
                    {rangeBand ? (
                      <div className="mixer-range-area">
                        <div className="mixer-range-tint" style={{ left: rangeBand.left + '%', width: rangeBand.width + '%', top: rangeArea ? rangeArea.top + 'px' : undefined, bottom: rangeArea ? rangeArea.bottom + 'px' : undefined }} aria-hidden="true" />
                        <button type="button" className="mixer-range-zoom" style={{ left: (rangeBand.left + rangeBand.width) + '%', bottom: rangeArea ? rangeArea.bottom + 'px' : undefined, transform: 'translateX(calc(-100% - 22px))' }} aria-label="Zoom to the range" onClick={onZoomRangeClick} onPointerDown={(event) => event.stopPropagation()}>Zoom</button>
                      </div>
                    ) : null}
                  </div>
                  <div className="mixer-mix-row">
                  <button
                    type="button"
                    className={'icon-btn edit-tool' + (loopPlay ? ' play-active' : '')}
                    aria-label="Loop playback"
                    aria-pressed={loopPlay}
                    title={range ? 'Loop range' : 'Loop mix'}
                    onClick={() => setLoopPlay(!loopPlay)}
                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg></button>
                  <button
                    type="button"
                    className={'icon-btn edit-tool' + (range ? ' play-active' : '')}
                    aria-label="Toggle the range"
                    aria-pressed={Boolean(range)}
                    title={!voiceInfo ? 'Load a voice' : (range ? 'Range off' : 'Range on')}
                    disabled={!voiceInfo}
                    onClick={() => {
                      if (range) commitRange(clearRange());
                      else commitRange(normalizeRange({ inSec: 0, outSec: mixSecRef.current }, mixSecRef.current));
                    }}
                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4H4v16h4M16 4h4v16h-4" /></svg></button>
                </div>
                  {(() => {
                    const style = boxStyle(boxRect);
                    return style ? createPortal(<div className="mixer-box-select" style={style} aria-hidden="true" />, document.body) : null;
                  })()}
                </div>
                {!videoUrl ? (
                  <VideoStrip onLoad={applyVideoFile} onReject={handleVideoReject} style={videoStripBox ? { marginTop: videoStripBox.top + 'px', height: videoStripBox.height + 'px', alignSelf: 'flex-start' } : undefined} />
                ) : null}
        {videoUrl ? (
          <div
            ref={dockRef}
            className={'mixer-video-dock' + (portraitVideo ? ' mixer-video-dock-portrait' : '') + (dockDragOver ? ' drag-over' : '')}
            style={{ marginTop: dockOffset + 'px', '--mixer-dock-height': dockHeight > 0 ? dockHeight + 'px' : undefined }}
            onDragEnter={onDockDragEnter}
            onDragOver={onDockDragOver}
            onDragLeave={onDockDragLeave}
            onDrop={onDockDrop}
          >
            <VideoPanelBoundary
              onError={(error) => logEvent('Mixer video panel error: ' + (error && error.message ? error.message : String(error)))}
              onRemove={handleRemoveVideo}
            >
            <div className="mixer-video-dock-title" title={videoName}>{videoName}</div>
            <div className={'mixer-video-stage' + (portraitVideo ? ' mixer-video-stage-portrait' : '')} ref={videoStageRef}>
              <MixerVideo
                url={videoUrl}
                name={videoName}
                durationSec={videoDuration}
                offsetSec={videoOffset}
                positionRef={engineRef}
                positionSec={position}
                playing={playing}
                loop={videoLoop}
                captionSegments={captionSegments}
                audioRemoved={videoAudioRemoved}
                muted={videoMuted}
                volume={videoVolume}
                onVideoNode={setVideoNode}
                elementAudio={Boolean(videoNode)}
                stripActive={videoDragRef.current !== null}
                aspectRatio={videoFrameAspect}
                error={null}
                onMetadata={(duration, width, height) => {
                  setVideoWidthPx(Number(width) || 0);
                  setVideoHeightPx(Number(height) || 0);
                  if (Number.isFinite(duration) && duration > 0) {
                    setVideoDuration(duration);
                    videoDurationRef.current = duration;
                    logVideoStep('metadata', videoFileRef.current ? videoFileRef.current.size : 0, duration, 'ready');
                  }
                }}
                onPlayError={(message) => logEvent('Mixer video play failed: ' + message)}
                onStripPointerDown={beginVideoDrag}
                onStripPointerMove={moveVideoDrag}
                onStripPointerUp={endVideoDrag}
                onStripPointerCancel={endVideoDrag}
                onStripDoubleClick={resetVideoOffset}
              >
                <button type="button" className="icon-btn edit-tool mixer-video-fullscreen-btn" aria-label={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'} title={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={onToggleVideoFullscreen}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={videoFullscreen ? 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} /></svg>
                </button>
              </MixerVideo>
              {dockDragOver ? <div className="mixer-video-drop-overlay">Drop video here to replace</div> : null}
            </div>
            <div className="mixer-video-dock-size-row">
                <div className="pill-slider mixer-video-dock-size-slider" style={{'--val': videoDockWidth / 100}}>
                  <input type="range" min="0" max="100" step="1" value={videoDockWidth} onChange={(e) => setVideoDockWidth(Number(e.target.value))} aria-label="Video width" title={portraitVideo ? 'Portrait fixed' : undefined} disabled={portraitVideo} />
                  <span className="slider-bubble">Size</span>
                </div>
              </div>
            {mixerFullscreenError ? <span className="mixer-video-fullscreen-error" role="alert">{mixerFullscreenError}</span> : null}
            <input ref={videoDockFileRef} type="file" accept={VIDEO_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={onVideoDockFileChosen} />
            </VideoPanelBoundary>
          </div>
        ) : null}
                </div>
                </div>
                </div>
    <div className="mixer-message" role="status">
        <div className={'mixer-status' + (statusError ? ' mixer-status-error' : '')}>{status}</div>
      </div>
      <div className="mixer-part-row">
        <ChunkStrip options={scopeOptions} value={scope} onSelect={handleScopeChange} label="Voice parts" />
      </div>
    </div>
    </div>
    {libraryRendered && (
      <div className={'mixer-library' + (libraryOpen ? ' is-open' : '')} ref={libraryHostRef}>
        <AudioLibrary ref={audioLibraryRef} api={{ addAudio: (file) => addFilesToTrack(null, [file], position) }} open={libraryOpen} onOpenChange={setLibraryOpen} logEvent={logEvent} />
      </div>
    )}
  </div>
  );
}

async function decodeAudio(bytes) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) throw new Error('This browser cannot decode audio.');
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    const channels = [];
    for (let c = 0; c < decoded.numberOfChannels; c += 1) channels.push(decoded.getChannelData(c));
    return { channels, sampleRate: decoded.sampleRate };
  } finally {
    if (typeof ctx.close === 'function') ctx.close().catch(() => {});
  }
}