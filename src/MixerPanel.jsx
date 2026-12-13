import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS, MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';
import { buildPeaks, peaksForRange } from './waveformPeaks.js';
import { snapToQuiet } from './clipSnap.js';
import { fullView, clampView, zoomAt, wheelFactor, panByPixels, ensureVisible, MIN_SPAN, isFullView } from './clipView.js';
import { DEFAULT_PARAMS, normalizeParams, clampStartSec, buildMixPlan } from './mixPlan.js';
import { duckEnvelope } from './mixDuck.js';
import { createMixEngine } from './mixEngine.js';
import { clampTrim, sliceTrim, trimmedSeconds, MIN_TRIM_SECONDS } from './mixTrim.js';
import { createHistory, push, redo, undo } from './mixHistory.js';
import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from './mixDrag.js';
import { clipLayout, peakWindow } from './mixLayout.js';
import { SNAP_PX, snapSeconds } from './mixSnap.js';
import { rulerTicks } from './mixView.js';
import { renderMix } from './mixExport.js';
import { mixSeconds, clipEndSec } from './mixTimeline.js';
import { MAX_SFX_CLIP_SECONDS, MAX_SFX_CLIPS, packRows } from './mixSfx.js';
import { sfxFromPresent, sfxToPresent } from './mixSfxState.js';
import { MAX_SFX_RETAINED_SECONDS, checkEffectAdd, duplicateRecords, fitMove, groupMoveDelta, loadSfxFile, placeEffects, pruneRetained, round3, sfxFileRejection } from './mixSfxLane.js';
import { edgeCropMove } from './mixEdgeCrop.js';
import { encodeWav } from './chunkDownload.js';
import { encodeMp3, floatToInt16 } from './mp3Encoder.js';
import { uniqueNames } from './clipSlices.js';
import { normalizeRange, setIn, setOut, clearRange, loopTarget, startPosition, sliceRange, rangeSuffix } from './mixRange.js';
import MixerBrowser from './MixerBrowser.jsx';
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
import { timeFromX } from './mixerTime.js';
import { normalizeBox, boxExceeded, hitItems, mergeSelection, isInteractiveTarget, boxStyle } from './mixBoxSelect.js';
import { readMixerPosition, restoreMixerPosition, writeMixerPosition } from './mixPositionStore.js';
import { arrangeClips, arrangedSeconds, defaultLayout, MAX_ARRANGED_SECONDS } from './mixArrange.js';
import MixerBlocks from './MixerBlocks.jsx';
import { readSnapshot, takeSnapshot } from './mixSession.js';
import { createMixStore } from './mixStore.js';
import { fromSavedMix, toSavedMix } from './mixSaveModel.js';

const DRAG_THRESHOLD_PX = 4;
const DRAG_COMMIT_MS = 100;
const POSITION_COMMIT_MS = 250;

const signedOffsetText = (seconds) => {
  if (!Number.isFinite(seconds)) return '';
  return (seconds > 0 ? '+' : '') + seconds.toFixed(2) + ' s';
};

// SFX lane layout constants (shared between render and box-selection)
const SFX_ROW_HEIGHT = 70;
const SFX_MAX_ROWS = 2;
const getSfxRowTop = (rowIndex) => Math.min(rowIndex, 1) * SFX_ROW_HEIGHT;

export default function MixerPanel({ scopeOptions, loadVoice, logEvent, controlRef, onTransport, volume = 1, headSlot = null, saveFile = null, downloadFormat = 'mp3', selectedVoice = null, sessionRef = null, chunkTexts = null, pushedClips = [], pushedClipsRate = null, projectId = null, pushedClipsScope = null, mixerFullscreen = false, mixerFullscreenError = '', onToggleMixerFullscreen = null, onVideoAvailabilityChange = null }) {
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
  const restoredMusic = restoredSnapshot && restoredSnapshot.music
    ? { channels: restoredSnapshot.music.channels, sampleRate: restoredSnapshot.music.sampleRate, name: restoredSnapshot.music.name, seconds: restoredSnapshot.music.seconds }
    : null;
  const [scope, setScope] = useState(restoredSnapshot ? restoredSnapshot.scope : (selectedVoice || scopeOptions[0]?.value || ''));
  const [voiceText, setVoiceText] = useState(restoredSnapshot && restoredSnapshot.voiceInfo ? formatTime(restoredSnapshot.voiceInfo.total, restoredSnapshot.voiceInfo.rate) : '');
  const [dragOffset, setDragOffset] = useState(null);
  const [blockOffsets, setBlockOffsets] = useState([]);
  const blockOffsetsRef = useRef([]);
  const clipsSourceRef = useRef(null);
  const clipsDefaultRef = useRef([]);
  const [snapping, setSnapping] = useState(false);
  const [musicWarning, setMusicWarning] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [voiceInfo, setVoiceInfo] = useState(restoredSnapshot ? restoredSnapshot.voiceInfo : null);
  const [musicInfo, setMusicInfo] = useState(restoredSnapshot ? restoredSnapshot.musicInfo : null);
  const [musicTrim, setMusicTrim] = useState(restoredSnapshot ? restoredSnapshot.musicTrim : null);
  const [trimPreview, setTrimPreview] = useState(null);
  const [fadePreview, setFadePreview] = useState(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [redraw, setRedraw] = useState(0);
  const [params, setParams] = useState(() => normalizeParams(restoredSnapshot ? restoredSnapshot.params : DEFAULT_PARAMS));
  const [playing, setPlaying] = useState(false);
  const [range, setRange] = useState(restoredSnapshot ? restoredSnapshot.range : null);
  const [loopPlay, setLoopPlay] = useState(restoredSnapshot ? restoredSnapshot.loopPlay : false);
  const [browserOpen, setBrowserOpen] = useState(restoredSnapshot ? restoredSnapshot.browserOpen : false);
  const [position, setPosition] = useState(restoredSnapshot ? restoredSnapshot.position : 0);
  const [scrubShowsPlayhead, setScrubShowingPlayhead] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [sfxClips, setSfxClips] = useState(restoredSnapshot ? restoredSnapshot.sfxClips : []);
  const [sfxSelectedIds, setSfxSelectedIds] = useState([]);
  const [musicSelected, setMusicSelected] = useState(false);
  const plainClickRef = useRef(false);
  const hasSelectionRef = useRef(false);
  useEffect(() => { hasSelectionRef.current = sfxSelectedIds.length > 0 || musicSelected; }, [sfxSelectedIds, musicSelected]);
  const [rangeArea, setRangeArea] = useState(null);
  const [videoStripBox, setVideoStripBox] = useState(null);
  const [portraitPanelWidth, setPortraitPanelWidth] = useState(null);
  const [playheadBottom, setPlayheadBottom] = useState(null);
  const [boxRect, setBoxRect] = useState(null);
  const [sfxWarning, setSfxWarning] = useState('');
  const [sfxDropActive, setSfxDropActive] = useState(false);
  const [sfxPreview, setSfxPreview] = useState(null);
  const [sfxMasterGain, setSfxMasterGain] = useState(restoredSnapshot ? restoredSnapshot.sfxMasterGain : 1);
  const [sfxDuck, setSfxDuck] = useState(restoredSnapshot ? restoredSnapshot.sfxDuck : false);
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
  const [videoLoop, setVideoLoop] = useState(false);
  const [dockDragOver, setDockDragOver] = useState(false);
  // The split waits for the metadata duration, so the duration lives in a ref
  // next to the state. The request token ignores a split that started before
  // a replace or remove.
  const videoDurationRef = useRef(0);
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
  const sfxLastGainRef = useRef(1);
  const voiceLastGainRef = useRef(params.voiceGain || 1);
  const musicLastGainRef = useRef(params.musicGain || 0.5);
  const sfxDragRef = useRef(null);
  const boxGestureRef = useRef(null);
  const suppressBlockClickRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const clickHandlerRef = useRef(null);
  const boxLogCountRef = useRef(0);
  const dragDepthRef = useRef(0);
  const sfxDragDepthRef = useRef(0);
  const sfxBuffersRef = useRef(restoredSnapshot && restoredSnapshot.sfxBuffers ? new Map(restoredSnapshot.sfxBuffers) : new Map());
  const sfxIdRef = useRef(0);
  const sfxSlicedRef = useRef(new Map());
  const sfxLaneRef = useRef(null);
  const sfxFileRef = useRef(null);
  const sfxCanvasRefs = useRef(new Map());
  const voiceRef = useRef(restoredVoice);
  const duckEnvRef = useRef(null);
  const musicRef = useRef(restoredMusic);
  const musicFileRef = useRef(restoredSnapshot ? restoredSnapshot.musicFile : null);
  const musicTrimRef = useRef(restoredSnapshot ? restoredSnapshot.musicTrim : null);
  const historyRef = useRef(restoredSnapshot && restoredSnapshot.history ? restoredSnapshot.history : createHistory(null));
  const fileRef = useRef(null);
  const rootRef = useRef(null);
  const voiceCanvasRef = useRef(null);
  const musicCanvasRef = useRef(null);
  const rulerCanvasRef = useRef(null);
  const timelineRef = useRef(null);
  const musicLaneRef = useRef(null);
  const dockRef = useRef(null);
  const portraitAppliedRef = useRef('');
  const lanesRef = useRef(null);
  const autoScopeRef = useRef(null);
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
  const browserDragRef = useRef(null);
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
  // (VIDEO when a video exists, otherwise MUSIC), not under its controls
  // row. Measured against the lanes wrap so a taller warning row or a
  // resized panel cannot push the range lower.
  useLayoutEffect(() => {
    const measure = () => {
      const wrap = lanesWrapRef.current;
      const lanes = lanesRef.current;
      const laneTrack = videoUrl ? lanes.lastElementChild : null;
      const laneEl = videoUrl ? (laneTrack && laneTrack.children[1]) : musicLaneRef.current;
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
      if (!videoUrl) {
        const timeline = timelineRef.current;
        const musicLaneEl = musicLaneRef.current;
        if (timeline && musicLaneEl) {
          const timelineRect = timeline.getBoundingClientRect();
          const musicRect = musicLaneEl.getBoundingClientRect();
          const stripTop = voiceRect.top - timelineRect.top;
          const stripHeight = musicRect.bottom - voiceRect.top;
          setVideoStripBox((prev) => (prev && prev.top === stripTop && prev.height === stripHeight ? prev : { top: stripTop, height: stripHeight }));
        }
        setPortraitPanelWidth((prev) => (prev === null ? prev : null));
        return;
      }
      if (!isPortraitVideo(videoWidthPx, videoHeightPx)) {
        setPortraitPanelWidth((prev) => (prev === null ? prev : null));
        return;
      }
      const dock = dockRef.current;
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
        setVideoDockWidth(panelWidth);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [redraw, musicWarning, sfxWarning, videoUrl, voiceInfo, musicInfo, videoWidthPx, videoHeightPx]);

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
  const trimDragSnapshotRef = useRef(null);
  const fadeDragSnapshotRef = useRef(null);

  const statusTimerRef = useRef(null);
  const clearSelection = () => { setSfxSelectedIds([]); setMusicSelected(false); };

  // Box-select: client-pixel box on the lanes wrap, fresh DOM rects per move.
  const MUSIC_SELECTION_ID = 'music';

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
    const music = root.querySelector('.mixer-music-block');
    if (music) {
      const rect = music.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) items.push({ id: MUSIC_SELECTION_ID, kind: 'music', rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } });
    }
    return items;
  };

  const applyBoxHits = (hits, additive) => {
    if (additive) {
      setSfxSelectedIds((current) => mergeSelection(current, hits.filter((id) => id !== MUSIC_SELECTION_ID), true));
      setMusicSelected((current) => current || hits.includes(MUSIC_SELECTION_ID));
    } else {
      setSfxSelectedIds(hits.filter((id) => id !== MUSIC_SELECTION_ID));
      setMusicSelected(hits.includes(MUSIC_SELECTION_ID));
    }
  };

  const isIgnoredTarget = (target) => {
    if (!(target instanceof Element)) return true;
    if (target.closest('[data-no-box]')) return true;
    if (target.closest('.statusbar, .drawer, .playerbar')) return true;
    if (target.closest('[draggable="true"]')) return true;
    if (target.closest('.mixer-sfx-block, .mixer-music-block, .mixer-trim-handle, .mixer-fade-handle, .mixer-fade-strip, .mixer-ruler, .mixer-volume')) return true;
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
    if (target.closest('.mixer-sfx-block, .mixer-music-block')) return 'block';
    if (!target.closest('.mixer-sfx-lane')) return 'not-sfx';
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

    // Clamp the box to the SFX lane: the press was checked there, but the
    // pointer can leave the lane while the box grows, and a box must never
    // paint or hit the music lane, the voice lane or the ruler.
    const clampBoxToSfxLane = (box) => {
      const lane = sfxLaneRef.current;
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
      const box = clampBoxToSfxLane(normalizeBox({ x0: gesture.startX, y0: gesture.startY, x1: event.clientX, y1: event.clientY }));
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
          const box = clampBoxToSfxLane(normalizeBox({ x0: gesture.startX, y0: gesture.startY, x1: event.clientX, y1: event.clientY }));
          const hits = box ? hitItems(box, boxItems()) : [];
          if (box) applyBoxHits(hits, gesture.additive);
          if (logEnd) {
            boxLog(`box: end hits=${hits.length} sfx=${hits.filter((id) => id !== MUSIC_SELECTION_ID).length} music=${hits.includes(MUSIC_SELECTION_ID) ? 1 : 0}`);
          }
        }
        suppressNextClick();
      } else {
        const target = gesture.target;
        if (target && !isIgnoredTarget(target) && hasSelectionRef.current) {
          clearSelection();
          if (target.closest && target.closest('.mixer-sfx-lane')) plainClickRef.current = true;
        }
        if (logEnd) boxLog('box: end hits=0 sfx=0 music=0');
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
      boxGestureRef.current = null;
      setBoxRect(null);
    };
  }, []);

  // Selection follows the data: drop ids whose clips are gone, drop music when it is gone, and clear everything when the voice scope changes.
  const lastScopeRef = useRef(scope);
  useEffect(() => {
    setSfxSelectedIds((current) => {
      if (current.length === 0) return current;
      const kept = current.filter((id) => sfxClips.some((record) => record.id === id));
      return kept.length === current.length ? current : kept;
    });
    setMusicSelected((current) => (current && musicInfo ? current : false));
    if (lastScopeRef.current !== scope) {
      lastScopeRef.current = scope;
      setSfxSelectedIds([]);
      setMusicSelected(false);
    }
  }, [sfxClips, musicInfo, scope]);

  const showStatus = (message, isError) => {
    setStatus(message);
    setStatusError(isError);
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = null;
    if (message && isError) {
      statusTimerRef.current = setTimeout(() => { setStatus(''); setStatusError(false); }, 6000);
    }
  };

  // The music clip is the full decoded buffer trimmed to [startSec, endSec] and
  // placed at params.musicStartSec. The engine and the offline render get the
  // sliced copy; the panel keeps the full buffer in musicRef.
  const fullMusicSeconds = () => (musicRef.current ? musicRef.current.seconds : 0);
  const durationSec = voiceInfo ? voiceInfo.total / voiceInfo.rate : 0;
  // One bounds pair for every offset clamp: the same numbers clampStartSec uses.
  const offsetBounds = () => ({ min: -fullMusicSeconds(), max: durationSec });
  const clampMusicOffset = (seconds) => {
    const bounds = offsetBounds();
    return clampStartSec(seconds, bounds.max, -bounds.min);
  };

  // The music clip is five numbers: offset, trim start, trim end, fade in, fade
  // out. Every committed gesture pushes one of these onto the history; drags
  // only touch the local preview state.
  const trimStartOf = (trim) => (trim ? trim.startSec : 0);

  const musicClipState = (patch = {}) => {
    const trim = musicTrimRef.current;
    return {
      musicStartSec: patch.musicStartSec !== undefined ? patch.musicStartSec : params.musicStartSec,
      trimStartSec: patch.trimStartSec !== undefined ? patch.trimStartSec : trimStartOf(trim),
      trimEndSec: patch.trimEndSec !== undefined
        ? patch.trimEndSec
        : (trim ? trim.endSec : fullMusicSeconds()),
      fadeInSec: patch.fadeInSec !== undefined ? patch.fadeInSec : params.fadeInSec,
      fadeOutSec: patch.fadeOutSec !== undefined ? patch.fadeOutSec : params.fadeOutSec,
    };
  };

  // The history present also carries the effects lane records (plain
  // numbers only; buffers live in sfxBuffersRef by id). Every history
  // write goes through here so loading/removing music keeps the effects.
  const mixerPresent = (clip = musicClipState(), records = sfxClips, rangeValue = rangeRef.current) => ({ ...clip, sfx: sfxToPresent(records), range: rangeValue ? { inSec: rangeValue.inSec, outSec: rangeValue.outSec } : null });

  const restoreSfxClips = (records) => {
    const restored = sfxFromPresent(records, sfxBuffersRef.current).map((clip) => { const record = { ...clip }; delete record.buffer; return record; });
    setSfxClips(restored);
  };

  const pruneSfxBuffers = (records) => {
    const retained = Array.from(sfxBuffersRef.current.entries()).map(([id, entry]) => ({ id, seconds: entry.seconds }));
    const dropIds = pruneRetained(retained, records.map((record) => record.id), MAX_SFX_RETAINED_SECONDS);
    for (const id of dropIds) {
      sfxBuffersRef.current.delete(id);
      for (const key of Array.from(sfxSlicedRef.current.keys())) if (key.startsWith(id + ':')) sfxSlicedRef.current.delete(key);
    }
  };

  // The params state holds the three gain/offset/fade numbers; the trim lives in
  // musicTrim. Together they are the five numbers the history stores.
  const setMusicClip = (clip) => {
    const trim = clampTrim({
      startSec: clip.trimStartSec,
      endSec: clip.trimEndSec,
      totalSec: fullMusicSeconds(),
    });
    musicTrimRef.current = trim;
    setMusicTrim(trim);
    setParams(normalizeParams({
      ...params,
      musicStartSec: clip.musicStartSec,
      fadeInSec: clip.fadeInSec,
      fadeOutSec: clip.fadeOutSec,
    }));
  };

  const commitMusicClip = (patch) => {
    const next = musicClipState(patch);
    historyRef.current = push(historyRef.current, mixerPresent(next));
    setHistoryVersion((n) => n + 1);
    setMusicClip(next);
  };

  const applyMusicClip = (clip) => {
    const current = musicTrimRef.current;
    const trimChanged = !current
      || current.startSec !== clip.trimStartSec
      || current.endSec !== clip.trimEndSec;
    setMusicClip(clip);
    setHistoryVersion((n) => n + 1);
    if (trimChanged) reloadMusicEngine();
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
    if (next.present && typeof next.present === 'object') applyMusicClip(next.present);
    restoreSfxClips(next.present && Array.isArray(next.present.sfx) ? next.present.sfx : []);
    applyRangeFromPresent(next.present);
  };

  const onMixerRedo = () => {
    const next = redo(historyRef.current);
    if (next === historyRef.current) return;
    historyRef.current = next;
    if (next.present && typeof next.present === 'object') applyMusicClip(next.present);
    restoreSfxClips(next.present && Array.isArray(next.present.sfx) ? next.present.sfx : []);
    applyRangeFromPresent(next.present);
  };

  const getMixMusic = () => {
    const music = musicRef.current;
    if (!music) return null;
    const trim = musicTrimRef.current;
    const start = trim ? trim.startSec : 0;
    const end = trim ? trim.endSec : music.seconds;
    return {
      name: music.name,
      channels: music.channels.map((channel) => sliceTrim(channel, music.sampleRate, start, end)),
      sampleRate: music.sampleRate,
      seconds: trimmedSeconds(start, end),
    };
  };

  // Keeps the cached duck envelope populated from the same voice samples the
  // plan effect uses. renderMix has no envelope parameter (diagnosis E6): it
  // recomputes identical frames from params.duck, so this only maintains the
  // shared cache source without touching the plan effect.
  const ensureDuckEnv = () => {
    const voice = voiceRef.current;
    if (!params.duck || !voice || !voice.samples || !voiceInfo) return null;
    const cached = duckEnvRef.current;
    if (cached && cached.samples === voice.samples && cached.rate === voiceInfo.rate) return cached.env;
    const env = duckEnvelope(voice.samples, voiceInfo.rate);
    duckEnvRef.current = { samples: voice.samples, rate: voiceInfo.rate, env };
    return env;
  };

  const mixFormat = downloadFormat === 'wav' ? 'wav' : 'mp3';
  const mixExportDisabledReason = !voiceInfo
    ? 'No voice audio to mix.'
    : (!musicInfo ? 'Load a music file first.' : (exporting ? 'Mixing...' : ''));

  const onDownloadMix = () => {
    const voice = voiceRef.current;
    if (!voice || !voice.samples || !voiceInfo || !musicRef.current) return;
    if (!saveFile) {
      showStatus('Export is not available.', true);
      logEvent('Export is not available.');
      return;
    }
    const format = mixFormat;
    const mime = format === 'wav' ? 'audio/wav' : 'audio/mpeg';
    const musicBase = String(musicRef.current.name || '').replace(/\.[^.]*$/, '');
    const activeRange = range ? normalizeRange(range, mixSec) : null;
    const fileName = uniqueNames([musicBase])[0] + '-mix' + rangeSuffix(activeRange) + '.' + format;
    const seconds = voice.samples.length / voiceInfo.rate;
    let exportSeconds = seconds;
    let exportSliced = false;
    const saved = saveFile(fileName, mime, async () => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 0));
        ensureDuckEnv();
        const sfx = [];
        for (const record of sfxClips) {
          const entry = sfxBuffersRef.current.get(record.id);
          if (!entry || entry.rate !== voiceInfo.rate) continue;
          sfx.push({ buffer: entry.channels, offsetSec: record.offsetSec, trimStartSec: record.trimStartSec, trimEndSec: record.trimEndSec, gain: record.gain * sfxMasterGain, fadeInSec: record.fadeInSec, fadeOutSec: record.fadeOutSec, loop: record.loop });
        }
        const fxDuckEnv = sfxDuck ? duckEnvelope(voice.samples, voiceInfo.rate) : null;
        const rendered = sfx.length > 0
          ? renderMix({ voice: voice.samples, music: getMixMusic(), rate: voiceInfo.rate, params, sfx, sfxDuckEnv: fxDuckEnv, totalSec: mixSec })
          : renderMix({ voice: voice.samples, music: getMixMusic(), rate: voiceInfo.rate, params, totalSec: mixSec });
        if (activeRange) {
          const sliced = sliceRange(rendered.left, rendered.right, rendered.rate, activeRange);
          exportSeconds = sliced.left.length / rendered.rate;
          exportSliced = true;
          if (format === 'wav') return encodeWav([sliced.left, sliced.right], rendered.rate);
          return encodeMp3([floatToInt16(sliced.left), floatToInt16(sliced.right)], rendered.rate, 128);
        }
        if (format === 'wav') return encodeWav([rendered.left, rendered.right], rendered.rate);
        return encodeMp3([floatToInt16(rendered.left), floatToInt16(rendered.right)], rendered.rate, 128);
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

  // Called for every new music buffer: loaded, replaced, re-decoded or removed.
  const resetMusicTrim = (music) => {
    const full = music ? { startSec: 0, endSec: music.seconds } : null;
    musicTrimRef.current = full;
    setMusicTrim(full);
    setTrimPreview(null);
    historyRef.current = createHistory(full ? mixerPresent() : null);
    setHistoryVersion((n) => n + 1);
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
      let music = musicRef.current;
      if (music && music.sampleRate !== v.rate && musicFileRef.current) {
        try {
          const file = musicFileRef.current;
          const reason = musicFileRejection(file.name, file.size);
          if (reason) throw new Error(reason);
          music = await loadMusicFile({
            name: file.name,
            size: file.size,
            readBytes: async () => file.arrayBuffer(),
            decode: decodeAudio,
            rate: v.rate,
          });
          if (request !== voiceRequestRef.current) return;
          musicRef.current = music;
          resetMusicTrim(music);
          setMusicWarning('');
        } catch (e) {
          if (request !== voiceRequestRef.current) return;
          music = null;
          musicRef.current = null;
          resetMusicTrim(null);
          setMusicWarning('Music could not be used with this voice: ' + e.message);
          logEvent('Mixer music failed: ' + e.message);
        }
      }
      if (previousRate !== null && previousRate !== v.rate && sfxClips.length > 0) {
        const failures = [];
        const kept = [];
        for (const record of sfxClips) {
          const entry = sfxBuffersRef.current.get(record.id);
          if (!entry || !entry.file) { kept.push(record); continue; }
          try {
            const loaded = await loadSfxFile(entry.file, v.rate, { readBytes: async () => entry.file.arrayBuffer(), decode: decodeAudio });
            if (request !== voiceRequestRef.current) return;
            sfxBuffersRef.current.set(record.id, { name: loaded.name, file: entry.file, channels: loaded.channels, rate: loaded.sampleRate, seconds: loaded.seconds, peaks: buildPeaks(loaded.channels[0]) });
            kept.push(record);
          } catch (e) {
            if (request !== voiceRequestRef.current) return;
            const reason = 'Effect "' + record.name + '" could not be decoded at the new sample rate: ' + e.message;
            failures.push(reason);
            logEvent('Mixer effect failed: ' + reason);
          }
        }
        sfxSlicedRef.current.clear();
        if (failures.length > 0) {
          setSfxClips(kept);
          setSfxWarning(failures.join('\n'));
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
      setScope(lastGoodScopeRef.current);
      showStatus(e.message, true);
      logEvent('Mixer voice failed: ' + e.message);
    } finally {
      if (request === voiceRequestRef.current) setBusy(false);
    }
  };

  const onScopeChange = (value) => {
    setScope(value);
    if (value === 'clips') { loadClipsVoice(); return; }
    loadVoiceInto(value);
  };

  const applyMusicFile = async (file) => {
    if (!file) return;
    if (!voiceRef.current) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      setMusicWarning(wait);
      showStatus(wait, true);
      logEvent('Mixer music rejected: ' + wait);
      return;
    }
    const reason = musicFileRejection(file.name, file.size);
    if (reason) {
      setMusicWarning(reason);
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
      musicRef.current = music;
      musicFileRef.current = file;
      resetMusicTrim(music);
      pendingSeekRef.current = wasPlaying ? position : 0;
      setMusicWarning('');
      setMusicInfo({
        name: music.name,
        peaks: buildPeaks(music.channels[0]),
        samples: music.channels[0],
        total: music.channels[0].length,
        rate: music.sampleRate,
      });
      showStatus('', false);
      logEvent('Mixer music loaded: ' + music.name);
    } catch (e) {
      if (request !== musicRequestRef.current) return;
      setMusicWarning(e.message);
      showStatus(e.message, true);
      logEvent('Mixer music failed: ' + e.message);
    } finally {
      if (request === musicRequestRef.current) setBusy(false);
    }
  };

  const removeMusic = () => {
    musicRequestRef.current += 1;
    const wasPlaying = playing;
    if (wasPlaying && engineRef.current) engineRef.current.pause();
    setPlaying(false);
    musicRef.current = null;
    musicFileRef.current = null;
    resetMusicTrim(null);
    pendingSeekRef.current = wasPlaying ? position : 0;
    setMusicWarning('');
    setMusicInfo(null);
    setParams((prev) => normalizeParams({ ...prev, musicStartSec: 0 }));
    showStatus('', false);
    logEvent('Mixer music removed');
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
    if (!videoUrl || !videoFileRef.current || videoSplitStartedRef.current) return;
    if (!(videoDurationRef.current > 0)) return;
    const request = ++videoSplitRequestRef.current;
    videoSplitStartedRef.current = true;
    splitVideoAudio(videoFileRef.current, request);
  }, [videoUrl, videoDuration]);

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
    videoDurationRef.current = 0;
    videoSplitStartedRef.current = false;
    videoSplitRequestRef.current += 1;
    logEvent('Mixer video removed');
  };

  // Removing from the lane also collapses the rail back to its empty tab.
  const handleRemoveVideo = () => {
    removeVideo();
  };

  const toggleVideoMute = () => setVideoMuted((value) => !value);
  const setVideoAudioVolume = (value) => setVideoVolume(Math.min(1, Math.max(0, value)));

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

  // Clicking the empty music lane opens the OS file picker. Without a voice
  // the picker never opens and the exact reason is shown instead.
  const openMusicPicker = () => {
    if (!voiceInfo) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      setMusicWarning(wait);
      showStatus(wait, true);
      logEvent('Mixer music rejected: ' + wait);
      return;
    }
    fileRef.current?.click();
  };

  const isBrowserDrag = (event) => Array.from(event.dataTransfer.types || []).includes('application/x-voice-browser');
  const isFileDrag = (event) => Array.from(event.dataTransfer.types || []).includes('Files') || isBrowserDrag(event);
  const browserFile = async (handle) => {
    try {
      return await handle.getFile();
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      showStatus(message, true);
      logEvent('Mixer browser file failed: ' + (handle && handle.name ? handle.name : '') + ' ' + message);
      return null;
    }
  };

  const browserFiles = async (handles) => {
    const files = [];
    for (const handle of handles || []) {
      const file = await browserFile(handle);
      if (file) files.push(file);
    }
    return files;
  };

  // The dock is the replace target: one video file or one browser folder
  // handle replaces the video through the panel's applyVideoFile, which owns
  // the URL, the rejection reason and the audio decode. Anything else is
  // refused with the same reason the old rail showed.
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
    if (isBrowserDrag(event)) {
      const handles = browserDragRef.current ? browserDragRef.current.handles : [];
      if (!handles || handles.length === 0) return;
      if (handles.length > 1) {
        const warning = 'Drop one video file at a time.';
        setVideoAudioError(warning);
        showStatus(warning, true);
        logEvent('Mixer video rejected: ' + warning);
        return;
      }
      const file = await browserFile(handles[0]);
      if (file) await applyVideoFile(file);
      return;
    }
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

  const onUseAsMusic = (file) => { applyMusicFile(file); };
  const onAddEffect = (files) => { applyEffectFiles(files); };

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
    if (isBrowserDrag(event)) {
      const handles = browserDragRef.current ? browserDragRef.current.handles : [];
      if (!handles || handles.length === 0) return;
      if (handles.length > 1) {
        const warning = 'Drop one music file at a time.';
        setMusicWarning(warning);
        showStatus(warning, true);
        logEvent('Mixer music rejected: ' + warning);
        return;
      }
      const file = await browserFile(handles[0]);
      if (file) {
        if (isVideoName(file.name)) await applyVideoFile(file);
        else applyMusicFile(file);
      }
      return;
    }
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      const warning = 'Drop one music file at a time.';
      setMusicWarning(warning);
      showStatus(warning, true);
      logEvent('Mixer music rejected: ' + warning);
      return;
    }
    if (files.length === 1) {
      if (isVideoName(files[0].name)) await applyVideoFile(files[0]);
      else applyMusicFile(files[0]);
    }
  };

  // Effects lane add path: files load one by one; a failure shows its exact
  // reason and the other files still load. One history push after the loop.
  // Multiple files are placed end-to-end via placeEffects (multi-drop).
  const applyEffectFiles = async (files) => {
    const list = Array.from(files || []);
    if (list.length === 0) return;
    if (!voiceRef.current) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      setSfxWarning(wait);
      showStatus(wait, true);
      logEvent('Mixer effect rejected: ' + wait);
      return;
    }
    const failures = [];
    const fail = (reason) => {
      failures.push(reason);
      logEvent('Mixer effect rejected: ' + reason);
    };
    let current = sfxClips.slice();
    const clipsToPlace = [];
    let added = 0;
    for (const file of list) {
      const rejection = sfxFileRejection(file);
      if (rejection) { fail(rejection); continue; }
      let loaded;
      try {
        loaded = await loadSfxFile(file, voiceRef.current.rate, { readBytes: async () => file.arrayBuffer(), decode: decodeAudio });
      } catch (e) { fail(e.message); continue; }
      const reason = checkEffectAdd({ records: current, name: file.name, seconds: loaded.seconds });
      if (reason) { fail(reason); continue; }
      sfxIdRef.current += 1;
      const id = 'sfx-' + sfxIdRef.current;
      sfxBuffersRef.current.set(id, { name: loaded.name, file, channels: loaded.channels, rate: loaded.sampleRate, seconds: loaded.seconds, peaks: buildPeaks(loaded.channels[0]) });
      clipsToPlace.push({ id, name: loaded.name, seconds: loaded.seconds });
      current = [...current, { id, name: loaded.name, seconds: loaded.seconds, offsetSec: 0, trimStartSec: 0, trimEndSec: loaded.seconds, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false }];
      added += 1;
    }
    if (clipsToPlace.length > 0) {
      const offsets = placeEffects({ records: sfxClips, clips: clipsToPlace.map(c => ({ seconds: c.seconds, loop: false })), startSec: position, durationSec: mixSec });
      clipsToPlace.forEach((clip, i) => {
        const idx = current.findIndex(r => r.id === clip.id);
        if (idx >= 0) current[idx].offsetSec = offsets[i];
      });
      setSfxSelectedIds([clipsToPlace[clipsToPlace.length - 1].id]);
      setMusicSelected(false);
    }
    if (failures.length > 0) {
      setSfxWarning(failures.join('\n'));
      showStatus(failures.join('\n'), true);
    } else {
      setSfxWarning('');
    }
    if (added > 0) {
      setSfxClips(current);
      historyRef.current = push(historyRef.current, mixerPresent(undefined, current));
      setHistoryVersion((n) => n + 1);
      pruneSfxBuffers(current);
    }
  };

  const removeSfxByIds = (ids) => {
    if (!ids || ids.length === 0) return;
    const next = sfxClips.filter((record) => !ids.includes(record.id));
    if (next.length === sfxClips.length) return;
    setSfxClips(next);
    setSfxSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    historyRef.current = push(historyRef.current, mixerPresent(undefined, next));
    setHistoryVersion((n) => n + 1);
  };

  // Clicking the empty effects lane opens the OS picker, exactly like the
  // empty music lane. Without a voice the picker never opens.
  const openSfxPicker = () => {
    if (plainClickRef.current) { plainClickRef.current = false; return; }
    if (!voiceInfo) {
      const wait = busy ? 'Loading voice...' : 'Load a voice first.';
      setSfxWarning(wait);
      showStatus(wait, true);
      logEvent('Mixer effect rejected: ' + wait);
      return;
    }
    sfxFileRef.current?.click();
  };

  const removeAllSfx = () => {
    if (sfxClips.length === 0) return;
    setSfxClips([]);
    setSfxSelectedIds([]);
    setSfxWarning('');
    historyRef.current = push(historyRef.current, mixerPresent(undefined, []));
    setHistoryVersion((n) => n + 1);
    logEvent('Mixer effects removed');
  };

  // Per-clip editing. Drags live in sfxPreview (never in sfxClips, so the
  // engine effect cannot fire mid-drag) and commit once on pointerup.
  const sfxRecordNow = (record) => (sfxPreview && sfxPreview.id === record.id ? { ...record, ...sfxPreview } : record);

  const commitSfx = (nextRecords) => {
    const records = sfxToPresent(nextRecords);
    setSfxClips(records);
    historyRef.current = push(historyRef.current, mixerPresent(undefined, records));
    setHistoryVersion((n) => n + 1);
  };

  const commitSfxRecord = (id, patch) => commitSfx(sfxClips.map((record) => (record.id === id ? { ...record, ...patch } : record)));

  const sfxLanePxPerSec = () => {
    const lane = sfxLaneRef.current;
    if (!lane) return 0;
    const rect = lane.getBoundingClientRect();
    return rect.width > 0 ? pxPerSec(rect.width) : 0;
  };

  const onSfxBlockDown = (event, record) => {
    if (event.button !== 0) return;
    if (sfxDragRef.current) return;
    const lanePps = sfxLanePxPerSec();
    if (lanePps <= 0) return;
    const inSelection = sfxSelectedIds.includes(record.id);
    if (event.altKey) {
      if (!inSelection) setSfxSelectedIds([record.id]);
      event.currentTarget.setPointerCapture(event.pointerId);
      sfxDragRef.current = {
        kind: 'dup', id: record.id, pointerId: event.pointerId, startX: event.clientX,
        pxPerSec0: lanePps, offsetSec0: record.offsetSec,
        ids: inSelection ? sfxSelectedIds : [record.id], altKey: true, moved: false,
      };
      return;
    }
    if (inSelection && sfxSelectedIds.length > 1) {
      const offsets = Object.fromEntries(sfxSelectedIds.map((id) => {
        const found = sfxClips.find((r) => r.id === id);
        return [id, found ? found.offsetSec : 0];
      }));
      event.currentTarget.setPointerCapture(event.pointerId);
      sfxDragRef.current = {
        kind: 'block', id: record.id, pointerId: event.pointerId, startX: event.clientX,
        pxPerSec0: lanePps, offsetSec0: record.offsetSec,
        ids: sfxSelectedIds, offsets, moved: false,
      };
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    sfxDragRef.current = { kind: 'block', id: record.id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, offsetSec0: record.offsetSec, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0), moved: false };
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
    if (drag.ids && drag.ids.length > 1) {
      const delta = groupMoveDelta({ records: sfxClips, ids: drag.ids, deltaSec: raw - drag.offsetSec0 });
      const deltas = {};
      for (const id of drag.ids) deltas[id] = delta * drag.pxPerSec0;
      setSfxPreview({ kind: 'block', deltas });
      return;
    }
    // Use edgeCropMove for drag-out crop (left edge)
    const record = sfxClips.find((r) => r.id === drag.id);
    const crop = edgeCropMove({ offset0: drag.offsetSec0, trimStart0: record?.trimStartSec || 0, trimEnd0: record?.trimEndSec || 0, dSec: raw - drag.offsetSec0, minTrim: MIN_TRIM_SECONDS });
    const croppedOffset = crop.offsetSec;
    // Check if the move would exceed 2 rows using fitMove
    const fit = fitMove({ records: sfxClips, id: drag.id, offsetSec: croppedOffset, durationSec: mixSec });
    const previewOffset = fit.ok ? croppedOffset : drag.offsetSec0;
    const showDanger = !fit.ok;
    setSfxPreview({ id: drag.id, offsetSec: previewOffset, danger: showDanger });
  };

  const onSfxBlockUp = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (drag.moved) suppressBlockClickRef.current = true;
    if (!drag.moved) return;
    if (drag.kind === 'dup') {
      const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
      if (!Number.isFinite(raw)) return;
      const delta = Math.max(0, round3(raw - drag.offsetSec0));
      const newIds = drag.ids.map(() => {
        sfxIdRef.current += 1;
        return 'sfx-' + sfxIdRef.current;
      });
      const copies = duplicateRecords({ records: sfxClips, ids: drag.ids, deltaSec: delta, newIds });
      const candidate = [...sfxClips, ...copies];
      const limitReason = 'Effects limit reached (' + MAX_SFX_CLIPS + ').';
      if (candidate.length > MAX_SFX_CLIPS) {
        showStatus(limitReason, true);
        return;
      }
      const { rowCount } = packRows(candidate);
      if (rowCount > SFX_MAX_ROWS) {
        showStatus('Only 2 effect rows fit. Move it to a free place.', true);
        return;
      }
      const reason = checkEffectAdd({ records: candidate, name: copies[0]?.name, seconds: 0 });
      if (reason) {
        setSfxWarning(reason);
        showStatus(reason, true);
        return;
      }
      for (let index = 0; index < drag.ids.length; index += 1) {
        const entry = sfxBuffersRef.current.get(drag.ids[index]);
        if (entry) sfxBuffersRef.current.set(copies[index].id, entry);
      }
      commitSfx(candidate);
      setSfxSelectedIds(copies.map((copy) => copy.id));
      setMusicSelected(false);
      pruneSfxBuffers(candidate);
      return;
    }
    if (drag.kind !== 'block') return;
    if (drag.ids && drag.ids.length > 1) {
      const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
      if (!Number.isFinite(raw)) return;
      const delta = groupMoveDelta({ records: sfxClips, ids: drag.ids, deltaSec: raw - drag.offsetSec0 });
      const candidate = sfxClips.map((record) => drag.ids.includes(record.id)
        ? { ...record, offsetSec: Math.max(0, round3((drag.offsets[record.id] ?? record.offsetSec) + delta)) }
        : record);
      const { rowCount } = packRows(candidate);
      if (rowCount > SFX_MAX_ROWS) {
        showStatus('Only 2 effect rows fit. Move it to a free place.', true);
        return;
      }
      commitSfx(candidate);
      return;
    }
    const raw = drag.offsetSec0 + pxToSec(event.clientX - drag.startX, drag.pxPerSec0);
    if (!Number.isFinite(raw)) return;
    const record = sfxClips.find((r) => r.id === drag.id);
    const crop = edgeCropMove({ offset0: drag.offsetSec0, trimStart0: record?.trimStartSec || 0, trimEnd0: record?.trimEndSec || 0, dSec: raw - drag.offsetSec0, minTrim: MIN_TRIM_SECONDS });
    const croppedOffset = crop.offsetSec;
    const fit = fitMove({ records: sfxClips, id: drag.id, offsetSec: croppedOffset, durationSec: mixSec });
    if (!fit.ok) return;
    commitSfxRecord(drag.id, { offsetSec: fit.offsetSec, trimStartSec: crop.trimStartSec });
  };

  const onSfxBlockCancel = (event) => {
    const drag = sfxDragRef.current;
    if (!drag || (drag.kind !== 'block' && drag.kind !== 'dup') || drag.pointerId !== event.pointerId) return;
    sfxDragRef.current = null;
    setSfxPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onSfxTrimDown = (side, id) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const record = sfxClips.find((r) => r.id === id);
    if (!record) return;
    const lanePps = sfxLanePxPerSec();
    if (lanePps <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const entry = sfxBuffersRef.current.get(id);
    sfxDragRef.current = { kind: side === 'left' ? 'trim-start' : 'trim-end', side, id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, startSec0: record.trimStartSec, endSec0: record.trimEndSec, offsetSec0: record.offsetSec, fullSec: entry ? entry.seconds : record.trimEndSec, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0), moved: false };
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
    const record = sfxClips.find((r) => r.id === drag.id);
    if (!record) return;
    if (nextTrim.startSec === record.trimStartSec && nextTrim.endSec === record.trimEndSec && preview.offsetSec === record.offsetSec) return;
    commitSfxRecord(drag.id, drag.side === 'left'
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
    const record = sfxClips.find((r) => r.id === id);
    if (!record) return;
    const entry = sfxBuffersRef.current.get(id);
    const fullSec = entry ? entry.seconds : record.trimEndSec;
    const next = side === 'left'
      ? clampTrim({ startSec: 0, endSec: record.trimEndSec, totalSec: fullSec })
      : clampTrim({ startSec: record.trimStartSec, endSec: fullSec, totalSec: fullSec });
    if (next.startSec === record.trimStartSec && next.endSec === record.trimEndSec) return;
    commitSfxRecord(id, { trimStartSec: next.startSec, trimEndSec: next.endSec });
  };

  const onSfxFadeDown = (side, id) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const record = sfxClips.find((r) => r.id === id);
    if (!record) return;
    const lanePps = sfxLanePxPerSec();
    if (lanePps <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    sfxDragRef.current = { kind: side === 'in' ? 'fade-in' : 'fade-out', edge: side, id, pointerId: event.pointerId, startX: event.clientX, pxPerSec0: lanePps, fadeSec0: side === 'in' ? record.fadeInSec : record.fadeOutSec, otherFadeSec: side === 'in' ? record.fadeOutSec : record.fadeInSec, clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0), moved: false };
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
    const record = sfxClips.find((r) => r.id === drag.id);
    if (!record) return;
    if (drag.edge === 'in' && value !== record.fadeInSec) commitSfxRecord(drag.id, { fadeInSec: value });
    if (drag.edge === 'out' && value !== record.fadeOutSec) commitSfxRecord(drag.id, { fadeOutSec: value });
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
    const record = sfxClips.find((r) => r.id === id);
    if (!record) return;
    if (side === 'in' && record.fadeInSec !== 0) commitSfxRecord(id, { fadeInSec: 0 });
    if (side === 'out' && record.fadeOutSec !== 0) commitSfxRecord(id, { fadeOutSec: 0 });
  };

  const onSfxDragEnter = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    sfxDragDepthRef.current += 1;
    setSfxDropActive(true);
  };

  const onSfxDragOver = (event) => { if (!isFileDrag(event)) return; event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; };

  const onSfxDragLeave = (event) => {
    if (!isFileDrag(event)) return;
    sfxDragDepthRef.current = Math.max(0, sfxDragDepthRef.current - 1);
    if (sfxDragDepthRef.current === 0) setSfxDropActive(false);
  };

  const onSfxDrop = async (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    sfxDragDepthRef.current = 0;
    setSfxDropActive(false);
    resetPanelDrop();
    if (isBrowserDrag(event)) {
      const handles = browserDragRef.current ? browserDragRef.current.handles : [];
      const files = await browserFiles(handles);
      if (files.length > 0) applyEffectFiles(files);
      return;
    }
    applyEffectFiles(event.dataTransfer.files);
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
      if (!event.ctrlKey && (event.key === 'f' || event.key === 'F')) {
        event.preventDefault();
        setBrowserOpen((open) => !open);
        requestAnimationFrame(() => {
          const root = document.querySelector('.mixer-browser');
          const target = root?.querySelector('input') || root?.querySelector('button');
          target?.focus();
        });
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
      if (sfxSelectedIds.length > 0) {
        removeSfxByIds(sfxSelectedIds);
        logEvent('Mixer ' + sfxSelectedIds.length + ' sound effect(s) removed');
      }
      if (musicSelected) {
        setMusicSelected(false);
        removeMusic();
      }
    };
    window.addEventListener('keydown', onMixerKeyDown);
    return () => window.removeEventListener('keydown', onMixerKeyDown);
  }, [sfxClips, sfxSelectedIds, musicSelected, voiceInfo]);

  // Open: select the first scope and load it, once. scopeOptions can be empty on
  // the first render (no chunk ready yet), so re-check on every change until it fills.
  useEffect(() => {
    if (restoredSnapshot) return undefined;
    if (autoScopeRef.current !== null) return undefined;
    const first = scope || scopeOptions[0]?.value || '';
    if (!first) return undefined;
    autoScopeRef.current = first;
    setScope(first);
    loadVoiceInto(first);
    return undefined;
  }, [scopeOptions]);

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

  // Create the engine only when a voice is loaded; close it when the voice goes away or the panel unmounts.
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
        music: getMixMusic(),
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
  }, [voiceInfo, musicInfo, redraw]);

  // Push the committed effects into the engine. Sliced channels are cached
  // by id+trim so a gain or fade change keeps channel identity and the
  // engine does not rebuild buffers. Declared after the engine effect so
  // it runs after the engine exists and again when the engine is recreated.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !voiceInfo) return;
    let fxDuckEnv = null;
    if (sfxDuck && voiceRef.current && voiceRef.current.samples) {
      const cachedFx = duckEnvRef.current;
      if (cachedFx && cachedFx.samples === voiceRef.current.samples && cachedFx.rate === voiceInfo.rate) fxDuckEnv = cachedFx.env;
      else { fxDuckEnv = duckEnvelope(voiceRef.current.samples, voiceInfo.rate); duckEnvRef.current = { samples: voiceRef.current.samples, rate: voiceInfo.rate, env: fxDuckEnv }; }
    }
    const list = [];
    for (const record of sfxClips) {
      const entry = sfxBuffersRef.current.get(record.id);
      if (!entry || entry.rate !== voiceInfo.rate) continue;
      const key = record.id + ':' + record.trimStartSec + ':' + record.trimEndSec;
      let cached = sfxSlicedRef.current.get(key);
      if (!cached) { cached = { channels: entry.channels.map((channel) => sliceTrim(channel, entry.rate, record.trimStartSec, record.trimEndSec)) }; sfxSlicedRef.current.set(key, cached); }
      list.push({ id: record.id, channels: cached.channels, rate: entry.rate, offsetSec: record.offsetSec, gain: record.gain * sfxMasterGain, fadeInSec: record.fadeInSec, fadeOutSec: record.fadeOutSec, loop: record.loop, duckEnv: fxDuckEnv });
    }
    try {
      engine.setSfx(list);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer effects failed: ' + e.message);
    }
  }, [sfxClips, voiceInfo, musicInfo, redraw, sfxMasterGain, sfxDuck]);

  // One params state drives the plan on every change.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !voiceInfo) return;
    const mixMusic = getMixMusic();
    // Duck needs the envelope from the voice samples; cache it by identity so
    // unrelated param changes do not recompute it or rebuild the music source.
    let duck = null;
    const voice = voiceRef.current;
    if (params.duck && voice && voice.samples) {
      const cached = duckEnvRef.current;
      if (cached && cached.samples === voice.samples && cached.rate === voiceInfo.rate) {
        duck = cached.env;
      } else {
        duck = duckEnvelope(voice.samples, voiceInfo.rate);
        duckEnvRef.current = { samples: voice.samples, rate: voiceInfo.rate, env: duck };
      }
    }
    const plan = buildMixPlan({
      voiceLength: voiceInfo.total,
      musicLength: mixMusic && mixMusic.channels.length > 0 ? mixMusic.channels[0].length : 0,
      rate: voiceInfo.rate,
      params,
      duck,
    });
    try {
      engine.setPlan(plan);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer plan failed: ' + e.message);
    }
  }, [params, voiceInfo, musicInfo]);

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
  const musicEndSec = musicInfo && params.musicStartSec >= 0 && !params.loop
    ? clipEndSec({ offsetSec: params.musicStartSec, trimmedSec: musicInfo.total / musicInfo.rate, loop: false })
    : 0;
  const sfxEndsSec = sfxClips.map((record) => {
    const eff = sfxRecordNow(record);
    if (eff.loop) return 0;
    return clipEndSec({ offsetSec: eff.offsetSec, trimmedSec: eff.trimEndSec - eff.trimStartSec, loop: false });
  });
  const videoEndSec = videoUrl && videoDuration > 0 ? videoOffset + videoDuration : 0;
  // The video is another timeline lane: mixSeconds only needs the lane ends,
  // so the video end joins the same list. The export below uses this same mixSec.
  const laneEndsSec = videoEndSec > 0 ? [...sfxEndsSec, videoEndSec] : sfxEndsSec;
  const mixSec = mixSeconds({ voiceSec: durationSec, musicEndSec, sfxEndsSec: laneEndsSec });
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
  const dockSizeMin = portraitVideo ? VIDEO_PANEL_MIN_WIDTH_PX : 320;
  const dockSizeMax = portraitVideo ? Math.max(dockSizeMin, portraitPanelWidth || dockSizeMin) : 560;
  const dockSizeValue = Math.min(Math.max(videoDockWidth, dockSizeMin), dockSizeMax);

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
  const liveMusic = musicRef.current ? { channels: musicRef.current.channels, sampleRate: musicRef.current.sampleRate, name: musicRef.current.name, seconds: musicRef.current.seconds } : null;
  liveRef.current = {
    scope, voiceInfo, musicInfo, musicTrim, params, history: historyRef.current,
    sfxClips, sfxBuffers: sfxBuffersRef.current,
    voice: liveVoice,
    music: liveMusic,
    musicFile: musicFileRef.current, range, loopPlay, browserOpen, mixView,
    sfxMasterGain, sfxDuck,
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

  // The trim and offset the strip shows: preview while a handle drags, else the
  // committed clip. A left-trim preview moves the offset with its start; a
  // strip drag previews through dragOffset (an absolute offset).
  const musicTrimNow = () => trimPreview || musicTrim || { startSec: 0, endSec: fullMusicSeconds() };
  const musicOffsetNow = () => {
    if (trimPreview && musicTrim) return params.musicStartSec + (trimPreview.startSec - musicTrim.startSec);
    if (dragOffset !== null) return dragOffset;
    return params.musicStartSec;
  };

  // Draw both lanes like ClipEditor draws its waveform canvas.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const styles = getComputedStyle(root);
    const accent = styles.getPropertyValue('--accent').trim();
    const line = styles.getPropertyValue('--line').trim();
    const muted = styles.getPropertyValue('--muted').trim();
    const panel = styles.getPropertyValue('--panel').trim();
    const dpr = window.devicePixelRatio || 1;

    const draw = (canvas, info, viewStart, viewSpan) => {
      if (!canvas) return;
      const css = canvas.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (!info) {
        ctx.clearRect(0, 0, deviceWidth, deviceHeight);
        return;
      }
      const centre = deviceHeight / 2;
      ctx.fillStyle = panel;
      ctx.fillRect(0, 0, deviceWidth, deviceHeight);
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(0, centre);
      ctx.lineTo(deviceWidth, centre);
      ctx.stroke();
      // Voice peaks only in the part of the view they occupy (left fraction
      // voiceSec/mixSec of a full view), never stretched over the whole lane.
      const voiceStart = Math.max(viewStart, 0);
      const voiceEnd = Math.min(viewStart + viewSpan, info.total);
      if (viewSpan > 0 && voiceEnd > voiceStart) {
        const x0 = Math.round(((voiceStart - viewStart) / viewSpan) * deviceWidth);
        const voiceWidth = Math.max(1, Math.round(((voiceEnd - voiceStart) / viewSpan) * deviceWidth));
        const { min, max } = peaksForRange(info.peaks, info.samples, voiceStart, voiceEnd, voiceWidth);
        ctx.strokeStyle = accent;
        ctx.beginPath();
        for (let x = 0; x < voiceWidth; x += 1) {
          ctx.moveTo(x0 + x + 0.5, centre - max[x] * centre);
          ctx.lineTo(x0 + x + 0.5, centre - min[x] * centre);
        }
        ctx.stroke();
      }
    };

    const view = mixView || fullView(mixSamples);
    draw(voiceCanvasRef.current, voiceInfo, view.start, view.span);

    // Music: only the cropped clip's peaks, inside its block on the timeline.
    const drawMusic = () => {
      const canvas = musicCanvasRef.current;
      if (!canvas) return;
      const css = canvas.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, deviceWidth, deviceHeight);
      if (!musicInfo) return;
      const centre = deviceHeight / 2;
      ctx.fillStyle = panel;
      ctx.fillRect(0, 0, deviceWidth, deviceHeight);
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(0, centre);
      ctx.lineTo(deviceWidth, centre);
      ctx.stroke();
      const trim = musicTrimNow();
      const win = peakWindow({
        offsetSec: musicOffsetNow() - viewSec().startSec,
        startSec: trim.startSec,
        endSec: trim.endSec,
        durationSec: viewSec().spanSec,
        rate: musicInfo.rate,
        columns: deviceWidth,
      });
      if (!win) return;
      const { min, max } = peaksForRange(musicInfo.peaks, musicInfo.samples, win.sampleStart, win.sampleEnd, win.width);
      ctx.strokeStyle = accent;
      ctx.beginPath();
      for (let x = 0; x < win.width; x += 1) {
        ctx.moveTo(win.x + x + 0.5, centre - max[x] * centre);
        ctx.lineTo(win.x + x + 0.5, centre - min[x] * centre);
      }
      ctx.stroke();
    };
    drawMusic();

    // Ruler: ticks and m:ss labels across the lane width, like the editor ruler.
    const ruler = rulerCanvasRef.current;
    if (ruler && voiceInfo && mixSec > 0) {
      const css = ruler.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      ruler.width = deviceWidth;
      ruler.height = deviceHeight;
      const ctx = ruler.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, deviceWidth, deviceHeight);
        ctx.fillStyle = muted;
        ctx.strokeStyle = line;
        ctx.font = '11px monospace';
        const ticks = rulerTicks({ viewStartSec: viewSec().startSec, viewSpanSec: viewSec().spanSec, widthPx: deviceWidth });
        for (const tick of ticks) {
          const x = Math.round(tick.x) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, deviceHeight - 6);
          ctx.lineTo(x, deviceHeight);
          ctx.stroke();
          ctx.fillText(tick.label, x + 3, deviceHeight - 8);
        }
      }
    }
  }, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView, browserOpen]);

  // Draw each effects block's own canvas from its committed trim peaks.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const styles = getComputedStyle(root);
    const accent = styles.getPropertyValue('--accent').trim();
    const line = styles.getPropertyValue('--line').trim();
    const panel = styles.getPropertyValue('--panel').trim();
    const dpr = window.devicePixelRatio || 1;
    for (const record of sfxClips) {
      const canvas = sfxCanvasRefs.current.get(record.id);
      if (!canvas) continue;
      const entry = sfxBuffersRef.current.get(record.id);
      const deviceWidth = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const deviceHeight = Math.max(1, Math.round(canvas.clientHeight * dpr));
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.clearRect(0, 0, deviceWidth, deviceHeight);
      if (!entry) continue;
      const centre = deviceHeight / 2;
      ctx.fillStyle = panel;
      ctx.fillRect(0, 0, deviceWidth, deviceHeight);
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(0, centre);
      ctx.lineTo(deviceWidth, centre);
      ctx.stroke();
      const startSample = Math.round(record.trimStartSec * entry.rate);
      const endSample = Math.round(record.trimEndSec * entry.rate);
      const { min, max } = peaksForRange(entry.peaks, entry.channels[0], startSample, endSample, deviceWidth);
      ctx.strokeStyle = accent;
      ctx.beginPath();
      for (let x = 0; x < deviceWidth; x += 1) {
        ctx.moveTo(x + 0.5, centre - max[x] * centre);
        ctx.lineTo(x + 0.5, centre - min[x] * centre);
      }
      ctx.stroke();
    }
  }, [sfxClips, voiceInfo, mixView, mixSamples, redraw, browserOpen]);

  const applyOffset = (seconds) => {
    commitMusicClip({ musicStartSec: clampMusicOffset(seconds) });
  };

  // The drawn music block: the cropped clip placed at its offset on the
  // timeline box, via clipLayout (left edge is the offset, never the trim start).
  const musicBlock = () => {
    const total = fullMusicSeconds();
    if (!musicInfo || total <= 0) return null;
    const trim = musicTrimNow();
    const layout = clipLayout({
      offsetSec: musicOffsetNow() - viewSec().startSec,
      startSec: trim.startSec,
      endSec: trim.endSec,
      durationSec: viewSec().spanSec,
    });
    const fadeIn = fadePreview ? fadePreview.fadeInSec : params.fadeInSec;
    const fadeOut = fadePreview ? fadePreview.fadeOutSec : params.fadeOutSec;
    if (layout.widthPct <= 0 || layout.leftPct >= 100 || layout.leftPct + layout.widthPct <= 0) return null;
    return {
      left: layout.leftPct,
      width: layout.widthPct,
      fadeIn: layout.lengthSec > 0 ? Math.min(fadeIn / layout.lengthSec, 1) * 100 : 0,
      fadeOut: layout.lengthSec > 0 ? Math.min(fadeOut / layout.lengthSec, 1) * 100 : 0,
    };
  };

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

  const onFadeHandleDown = (side) => (event) => {
    if (!musicInfo || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    const lane = musicLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    const length = musicTrim ? trimmedSeconds(musicTrim.startSec, musicTrim.endSec) : fullMusicSeconds();
    const base = { fadeInSec: params.fadeInSec, fadeOutSec: params.fadeOutSec };
    const lanePps = pxPerSec(rect.width);
    if (lanePps <= 0) return;
    // Snapshot at pointer down
    fadeDragSnapshotRef.current = {
      fadeSec0: side === 'in' ? base.fadeInSec : base.fadeOutSec,
      otherFadeSec: side === 'in' ? base.fadeOutSec : base.fadeInSec,
      clipSec: length,
      x0: event.clientX,
      pxPerSec0: lanePps,
      edge: side,
      pointerId: event.pointerId,
    };
    setFadePreview(base);
    dragRef.current = {
      kind: 'fade',
      side,
      pointerId: event.pointerId,
      moved: false,
    };
  };

  const onFadeHandleMove = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    const value = fadeDrag({
      edge: snap.edge,
      fadeSec0: snap.fadeSec0,
      dSec,
      clipSec: snap.clipSec,
      otherFadeSec: snap.otherFadeSec,
    });
    if (value === (snap.edge === 'in' ? snap.fadeSec0 : snap.fadeSec0)) return;
    setFadePreview(snap.edge === 'in'
      ? { fadeInSec: value, fadeOutSec: snap.otherFadeSec }
      : { fadeInSec: snap.otherFadeSec, fadeOutSec: value });
  };

  const onFadeHandleUp = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    fadeDragSnapshotRef.current = null;
    setFadePreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) return;
    // Commit the last preview
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    const value = fadeDrag({
      edge: snap.edge,
      fadeSec0: snap.fadeSec0,
      dSec,
      clipSec: snap.clipSec,
      otherFadeSec: snap.otherFadeSec,
    });
    commitMusicClip(snap.edge === 'in'
      ? { fadeInSec: value }
      : { fadeOutSec: value });
  };

  const onFadeHandleCancel = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    fadeDragSnapshotRef.current = null;
    setFadePreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onFadeHandleDoubleClick = (side) => (event) => {
    if (!musicInfo) return;
    event.stopPropagation();
    event.preventDefault();
    setFadePreview(null);
    commitMusicClip(side === 'in' ? { fadeInSec: 0 } : { fadeOutSec: 0 });
  };

  const onTrimHandleDown = (side) => (event) => {
    if (!musicInfo || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    const lane = musicLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    const total = fullMusicSeconds();
    const base = musicTrim || { startSec: 0, endSec: total };
    const lanePps = pxPerSec(rect.width);
    if (lanePps <= 0) return;
    // Snapshot at pointer down: committed values + pointer position + pxPerSec
    trimDragSnapshotRef.current = {
      startSec0: base.startSec,
      endSec0: base.endSec,
      offsetSec0: params.musicStartSec,
      x0: event.clientX,
      pxPerSec0: lanePps,
      lanePx: rect.width,
      side,
      pointerId: event.pointerId,
    };
    setTrimPreview(base);
    dragRef.current = {
      kind: 'trim',
      side,
      pointerId: event.pointerId,
      moved: false,
    };
  };

  const onTrimHandleMove = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    let preview;
    let snapActive = false;
    const bounds = offsetBounds();
    if (snap.side === 'left') {
      preview = trimDragLeft({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        offsetMin: 0,
        offsetMax: bounds.max,
      });
      if (event.ctrlKey && snap.lanePx > 0) {
        const thresholdSec = SNAP_PX / snap.pxPerSec0;
        const edgeSec = preview.offsetSec;
        const snappedEdge = snapSeconds(edgeSec, [0], thresholdSec);
        if (snappedEdge.snapped) {
          preview = trimDragLeft({
            startSec0: snap.startSec0,
            endSec0: snap.endSec0,
            offsetSec0: snap.offsetSec0,
            dSec: dSec + (snappedEdge.value - edgeSec),
            offsetMin: 0,
            offsetMax: bounds.max,
          });
          snapActive = preview.offsetSec === snappedEdge.value;
        }
      }
    } else {
      preview = trimDragRight({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        totalSec: fullMusicSeconds(),
      });
      if (event.ctrlKey && snap.lanePx > 0) {
        const thresholdSec = SNAP_PX / snap.pxPerSec0;
        const edgeSec = preview.offsetSec + (preview.endSec - preview.startSec);
        const snappedEdge = snapSeconds(edgeSec, [durationSec], thresholdSec);
        if (snappedEdge.snapped) {
          preview = trimDragRight({
            startSec0: snap.startSec0,
            endSec0: snap.endSec0,
            offsetSec0: snap.offsetSec0,
            dSec: dSec + (snappedEdge.value - edgeSec),
            totalSec: fullMusicSeconds(),
          });
          snapActive = preview.offsetSec + (preview.endSec - preview.startSec) === snappedEdge.value;
        }
      }
    }
    setSnapping(snapActive);
    setTrimPreview({ startSec: preview.startSec, endSec: preview.endSec });
    if (snap.side === 'left') {
      setDragOffset(preview.offsetSec - params.musicStartSec);
    }
  };

  const onTrimHandleUp = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    trimDragSnapshotRef.current = null;
    setTrimPreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) return;
    // Commit the LAST preview (from the snapshot ref), not a recomputation from the event
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    let preview;
    if (snap.side === 'left') {
      preview = trimDragLeft({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        offsetMin: offsetBounds().min,
        offsetMax: offsetBounds().max,
      });
    } else {
      preview = trimDragRight({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        totalSec: fullMusicSeconds(),
      });
    }
    const next = clampTrim({ startSec: preview.startSec, endSec: preview.endSec, totalSec: fullMusicSeconds() });
    commitMusicClip({ trimStartSec: next.startSec, trimEndSec: next.endSec, musicStartSec: preview.offsetSec });
    reloadMusicEngine();
  };

  const onTrimHandleCancel = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    trimDragSnapshotRef.current = null;
    setTrimPreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onTrimHandleDoubleClick = (side) => (event) => {
    if (!musicInfo) return;
    event.stopPropagation();
    event.preventDefault();
    const total = fullMusicSeconds();
    const base = musicTrim || { startSec: 0, endSec: total };
    const next = side === 'left'
      ? clampTrim({ startSec: 0, endSec: base.endSec, totalSec: total })
      : clampTrim({ startSec: base.startSec, endSec: total, totalSec: total });
    setTrimPreview(null);
    commitMusicClip({ trimStartSec: next.startSec, trimEndSec: next.endSec });
    reloadMusicEngine();
  };

  const onMusicSeek = (event) => {
    const rect = laneBox();
    if (!rect) return;
    const at = timeFromX(event.clientX, rect.left, rect.width, viewSec().startSec, viewSec().spanSec);
    try {
      engineRef.current?.seek(at);
      setPosition(at);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer seek failed: ' + e.message);
    }
  };

  const onPanDown = (event, fromMusic = false) => {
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
      fromMusic: Boolean(fromMusic),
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
      if (!pan.fromMusic) suppressSeekRef.current = true;
      return;
    }
    if (pan.fromMusic && musicInfo) onMusicSeek(event);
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

  const playheadTimeAt = (clientX, rect = laneBox()) => {
    if (!rect || rect.width <= 0) return null;
    return timeFromX(clientX, rect.left, rect.width, viewSec().startSec, viewSec().spanSec);
  };

  const seekEngineAt = (at, commit) => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      engine.seek(at);
      if (commit) setPosition(at);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer scrub failed: ' + e.message);
    }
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

  const onPlayheadPointerDown = (event, fromLane = false) => {
    if (event.button !== 0 || !voiceInfo || mixSec <= 0 || !engineRef.current) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
    playheadDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      pendingX: event.clientX,
      raf: 0,
      wasPlaying: playing,
      moved: false,
      settled: false,
      fromLane,
    };
  };

  const onPlayheadPointerMove = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !voiceInfo) return;
    drag.pendingX = event.clientX;
    if (drag.raf) return;
    drag.raf = requestAnimationFrame(() => {
      drag.raf = 0;
      if (drag.settled) return;
      const rect = timelineRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const at = playheadTimeAt(drag.pendingX, rect);
      if (at === null) return;
      paintPlayhead(at);
      if (!drag.moved && Math.abs(drag.pendingX - drag.startX) < PLAYHEAD_MOVE_PX) return;
      if (!drag.moved) {
        drag.moved = true;
        if (drag.wasPlaying) {
          try { engineRef.current?.pause(); setPlaying(false); } catch (e) { showStatus(e.message, true); }
        }
      }
      seekEngineAt(at, false);
    });
  };

  const onPlayheadPointerUp = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    const rect = timelineRef.current?.getBoundingClientRect();
    const at = playheadTimeAt(event.clientX, rect);
    const moved = drag.moved || (at !== null && Math.abs(event.clientX - drag.startX) >= PLAYHEAD_MOVE_PX);
    if (at !== null) {
      paintPlayhead(at);
      if (moved && drag.wasPlaying) {
        try { engineRef.current?.pause(); } catch (e) { showStatus(e.message, true); }
        seekEngineAt(at, true);
        try { if (engineRef.current?.play()) setPlaying(true); } catch (e) { showStatus(e.message, true); logEvent('Mixer resume failed: ' + e.message); }
      } else {
        seekEngineAt(at, true);
      }
    }
    drag.settled = true;
    if (drag.fromLane) suppressNextClick();
  };

  const onPlayheadPointerCancel = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    const rect = timelineRef.current?.getBoundingClientRect();
    const at = playheadTimeAt(event.clientX, rect);
    const moved = drag.moved || (at !== null && Math.abs(event.clientX - drag.startX) >= PLAYHEAD_MOVE_PX);
    if (at !== null) {
      paintPlayhead(at);
      if (moved && drag.wasPlaying) {
        try { engineRef.current?.pause(); } catch (e) { showStatus(e.message, true); }
        seekEngineAt(at, true);
        try { if (engineRef.current?.play()) setPlaying(true); } catch (e) { showStatus(e.message, true); }
      } else {
        seekEngineAt(at, true);
      }
    }
    drag.settled = true;
  };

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
    if (target.closest('.mixer-track-controls, .mixer-range-handle, .mixer-trim-handle, .mixer-fade-handle, .mixer-fade-strip, button, input, select, textarea, [role="slider"]')) return false;
    return true;
  };

  const hasActiveMixerDrag = () => Boolean(panRef.current || dragRef.current || sfxDragRef.current || rangeDragRef.current || rangeHandleDragRef.current || midPanRef.current || playheadDragRef.current);

  const onLanesPointerDownCapture = (event) => {
    if (event.button !== 0 || !event.shiftKey) return false;
    if (playheadDragRef.current && playheadDragRef.current.settled) playheadDragRef.current = null;
    if (hasActiveMixerDrag() || !isScrubTarget(event.target)) return false;
    if (!voiceInfo || mixSec <= 0 || !engineRef.current) return false;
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

  const onMusicPointerDown = (event) => {
    if (event.button !== 0) return;
    if (dragRef.current) return;
    const box = event.currentTarget;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0) return;
    const blockNow = musicInfo ? musicBlock() : null;
    const fx = ((event.clientX - rect.left) / rect.width) * 100;
    const insideBlock = Boolean(blockNow) && fx >= blockNow.left && fx <= blockNow.left + blockNow.width;
    if (!insideBlock) return;
    box.setPointerCapture(event.pointerId);
    const trimNow = musicTrimNow();
    dragRef.current = {
      kind: 'block',
      pointerId: event.pointerId,
      startX: event.clientX,
      base: params.musicStartSec,
      width: rect.width,
      pxPerSec0: pxPerSec(rect.width),
      moved: false,
      lastCommit: 0,
      raf: 0,
      pending: null,
      trimStart0: trimNow.startSec,
      trimEnd0: trimNow.endSec,
    };
  };

  // Apply the latest music-drag preview in one animation frame: the three
  // setters batch into one render and the commit uses the newest crop, so a
  // fast drag loses no movement and React gets one update per frame.
  const flushMusicDrag = (drag) => {
    drag.raf = 0;
    const pending = drag.pending;
    drag.pending = null;
    if (!pending) return;
    setSnapping(pending.snapping);
    setTrimPreview(pending.trimPreview);
    setDragOffset(pending.dragOffset);
    const now = Date.now();
    if (now - drag.lastCommit >= DRAG_COMMIT_MS) {
      drag.lastCommit = now;
      // Commit both offsetSec and trimStartSec in one commit
      commitMusicClip(pending.commit);
    }
  };

  const onMusicPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.kind !== 'block' || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const raw = drag.pxPerSec0 > 0 ? drag.base + dx / drag.pxPerSec0 : drag.base;
    // Use edgeCropMove for drag-out crop (left edge)
    const crop = edgeCropMove({
      offset0: drag.base,
      trimStart0: drag.trimStart0,
      trimEnd0: drag.trimEnd0,
      dSec: raw - drag.base,
      minTrim: MIN_TRIM_SECONDS,
    });
    const croppedOffset = crop.offsetSec;
    let snapActive = false;
    if (event.ctrlKey && drag.width > 0) {
      const thresholdSec = drag.pxPerSec0 > 0 ? SNAP_PX / drag.pxPerSec0 : 0;
      const snappedEdge = snapSeconds(croppedOffset, [0], thresholdSec);
      if (snappedEdge.snapped) {
        // Recompute crop with snapped offset
        const snapCrop = edgeCropMove({
          offset0: drag.base,
          trimStart0: drag.trimStart0,
          trimEnd0: drag.trimEnd0,
          dSec: snappedEdge.value - drag.base,
          minTrim: MIN_TRIM_SECONDS,
        });
        crop.offsetSec = snapCrop.offsetSec;
        crop.trimStartSec = snapCrop.trimStartSec;
        snapActive = true;
      }
    }
    // Show preview with both offset and trimStart; also show crop readout
    const preview = { offsetSec: Math.round(crop.offsetSec * 1000) / 1000, trimStartSec: Math.round(crop.trimStartSec * 1000) / 1000 };
    const liveX = drag.base + dx / drag.pxPerSec0;
    drag.pending = {
      snapping: snapActive,
      trimPreview: { startSec: preview.trimStartSec, endSec: drag.trimEnd0 },
      dragOffset: liveX < 0 ? `crop ${(drag.trimStart0 - liveX).toFixed(2)} s` : preview.offsetSec,
      commit: { musicStartSec: crop.offsetSec, trimStartSec: crop.trimStartSec },
    };
    if (!drag.raf) drag.raf = requestAnimationFrame(() => flushMusicDrag(drag));
  };

  const onMusicPointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.kind !== 'block' || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    drag.pending = null;
    dragRef.current = null;
    setDragOffset(null);
    setSnapping(false);
    setTrimPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) {
      onMusicSeek(event);
      return;
    }
    const dx = event.clientX - drag.startX;
    const raw = drag.pxPerSec0 > 0 ? drag.base + dx / drag.pxPerSec0 : drag.base;
    // Use edgeCropMove for final commit
    const crop = edgeCropMove({
      offset0: drag.base,
      trimStart0: drag.trimStart0,
      trimEnd0: drag.trimEnd0,
      dSec: raw - drag.base,
      minTrim: MIN_TRIM_SECONDS,
    });
    // Commit both offsetSec and trimStartSec in one commit
    commitMusicClip({ musicStartSec: crop.offsetSec, trimStartSec: crop.trimStartSec });
  };

  const onMusicPointerCancel = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.kind !== 'block' || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    drag.pending = null;
    dragRef.current = null;
    setDragOffset(null);
    setSnapping(false);
    setTrimPreview(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  const onMusicDoubleClick = (event) => {
    if (dragRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const blockNow = musicInfo ? musicBlock() : null;
    const fx = rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * 100 : -1;
    const insideBlock = Boolean(blockNow) && fx >= blockNow.left && fx <= blockNow.left + blockNow.width;
    if (insideBlock) {
      applyOffset(0);
      return;
    }
    showFullView();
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

  const pct = (value) => Math.round(value * 100) + '%';
  const musicHint = 'Click or drop a music file (' + MUSIC_EXTENSIONS.join(', ')
    + '; up to ' + Math.round(MAX_MUSIC_BYTES / (1024 * 1024)) + ' MB and '
    + formatTime(MAX_MUSIC_SECONDS * 1000, 1000).slice(0, -4) + ')';
  const sfxHint = 'Click or drop sound effects here (' + MUSIC_EXTENSIONS.join(' ')
    + ', up to ' + MAX_SFX_CLIP_SECONDS + ' s each, ' + MAX_SFX_CLIPS + ' clips)';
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
  const musicBlockNow = musicBlock();
  const fadeInHandlePct = musicBlockNow ? musicBlockNow.left + (musicBlockNow.width * musicBlockNow.fadeIn) / 100 : 0;
  const fadeOutHandlePct = musicBlockNow ? musicBlockNow.left + musicBlockNow.width - (musicBlockNow.width * musicBlockNow.fadeOut) / 100 : 0;
  const fadeDragSide = fadePreview && dragRef.current && dragRef.current.kind === 'fade' ? dragRef.current.side : null;
  const fadeInLabelMs = fadePreview ? Math.round(fadePreview.fadeInSec * 10000) / 10 : 0;
  const fadeOutLabelMs = fadePreview ? Math.round(fadePreview.fadeOutSec * 10000) / 10 : 0;
  const sfxRows = packRows(sfxClips);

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

  const buildSavedRecord = () => ({
    ...toSavedMix(takeSnapshot(liveRef.current)),
    musicFile: musicFileRef.current || null,
    hadVideo: Boolean(videoFileRef.current),
    hadEffects: sfxClips.length > 0,
    pushedClips: pushedClips && pushedClips.length > 0
      ? { scopeValue: pushedClipsScope, rate: pushedClipsRate, clips: pushedClips }
      : null,
  });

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
      await getMixStore().put(id, buildSavedRecord());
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
  }, [scope, voiceInfo, musicInfo, musicTrim, params, sfxClips, range, loopPlay, browserOpen,
    mixView, sfxMasterGain, sfxDuck, videoName, videoDuration, videoOffset, videoMuted,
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
    getMixStore().get(projectIdRef.current).then((raw) => {
      if (cancelled || !raw) return;
      const values = fromSavedMix(raw);
      if (!values) return;
      const saved = {
        values,
        musicFile: raw.musicFile || null,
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
    }).catch((e) => {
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
        setScope('clips');
        loadClipsVoice();
        return false;
      }
    } else if (values.scope && scopeOptions.some((option) => option.value === values.scope) && values.scope !== scope) {
      setScope(values.scope);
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
    setSfxMasterGain(Number.isFinite(values.sfxMasterGain) ? values.sfxMasterGain : 1);
    setSfxDuck(Boolean(values.sfxDuck));
    if (saved.musicFile && saved.musicFile.size > 0) {
      try {
        const music = await loadMusicFile({
          name: saved.musicFile.name || 'saved music',
          size: saved.musicFile.size,
          readBytes: async () => saved.musicFile.arrayBuffer(),
          decode: decodeAudio,
          rate,
        });
        musicRef.current = music;
        musicFileRef.current = saved.musicFile;
        resetMusicTrim(music);
        if (values.musicTrim && Number.isFinite(values.musicTrim.startSec) && Number.isFinite(values.musicTrim.endSec)) {
          const trim = {
            startSec: Math.min(Math.max(0, values.musicTrim.startSec), music.seconds),
            endSec: Math.min(Math.max(0, values.musicTrim.endSec), music.seconds),
          };
          if (trim.endSec > trim.startSec) {
            musicTrimRef.current = trim;
            setMusicTrim(trim);
          }
        }
        setMusicInfo({ name: music.name, peaks: buildPeaks(music.channels[0]), samples: music.channels[0], total: music.channels[0].length, rate: music.sampleRate });
        setMusicWarning('');
        logEvent('Mixer restored music: ' + music.name);
      } catch (e) {
        const msg = e && e.message ? e.message : 'error';
        setMusicWarning(msg);
        showStatus(msg, true);
        logEvent('Mixer restore music failed: ' + msg);
      }
    }
    if ((saved.hadVideo || saved.hadEffects) && !videoFileRef.current && sfxClips.length === 0) {
      showStatus('Video and sound effects were not saved. Choose them again.', false);
      logEvent('Mixer: video and sound effects were not saved');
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
    historyRef.current = push(historyRef.current, { ...mixerPresent(musicClipState(), sfxClips, rangeRef.current), blockOffsets: next });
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
    <div className="mixer-panel" ref={rootRef} onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      {headSlot ? createPortal(
        <>
          <span className="studio-head-group mixer-head-group">
            <select className="editor-scope-select" aria-label="Voice source" value={scope} disabled={scopeOptions.length <= 1} title={scopeOptions.length <= 1 ? 'Only one voice source is available.' : ''} onChange={(e) => onScopeChange(e.target.value)}>
              {scopeOptions.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
              {pushedClips.length > 0 ? <option value="clips">Clips ({pushedClips.length})</option> : null}
            </select>
            <button type="button" disabled={Boolean(mixExportDisabledReason)} title={mixExportDisabledReason || (range ? (mixFormat === 'wav' ? 'Download the selected range as WAV' : 'Download the selected range as MP3') : (mixFormat === 'wav' ? 'Download the mix as WAV' : 'Download the mix as MP3'))} onClick={onDownloadMix}>Download</button>
            <button type="button" disabled={srtReason !== ''} title={srtReason !== '' ? srtReason : 'Export the voice captions as an SRT file'} onClick={onExportVideoSrt}>Export SRT</button>
          </span>
        </>
      , headSlot) : null}
      <input ref={fileRef} type="file" accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => onMusicChosen(e.target.files && e.target.files[0])} />
      <input ref={sfxFileRef} type="file" multiple accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => { applyEffectFiles(e.target.files); e.target.value = ''; }} />
      <div className="mixer-body">
        <div className="mixer-timeline-column">
          {browserOpen ? <MixerBrowser logEvent={logEvent} dragRef={browserDragRef} onUseAsMusic={onUseAsMusic} onUseAsVideo={applyVideoFile} onAddEffect={onAddEffect} onError={(message) => showStatus(message, true)} musicName={musicInfo ? musicInfo.name : ''} effectNames={sfxClips.map((c) => c.name)} /> : null}
          <div className="mixer-timeline-headers">
                <div className="mixer-rows-area">
                <div className="mixer-timeline-rows" ref={timelineRef}>
                  <div className="mixer-chip-row">
                    <span className="mixer-chip-spacer" aria-hidden="true" />
                    <div className="clip-time-row">
                      <span className="clip-time" ref={readoutRef}>{formatTime(Math.round(position * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)} / {voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000'}</span>
                    </div>
                  </div>
                  <div className="mixer-lanes-wrap" ref={lanesWrapRef} onPointerDownCapture={onMidPanDown} onPointerMove={onMidPanMove} onPointerUp={onMidPanUp} onPointerCancel={onMidPanCancel} onMouseDown={onMidMouseDown} onAuxClick={onMidAuxClick}>
                    <div className="mixer-ruler-row">
                      <span className="mixer-ruler-spacer">{rangeBand ? <span className="mixer-range-times">{rangeTimeText}</span> : null}</span>
                      <div className="mixer-ruler" data-no-box onClick={seekAt} onPointerDown={onRulerDown} onPointerMove={onRulerMove} onPointerUp={onRulerUp} onPointerCancel={onRulerCancel} onDoubleClick={showFullView}>
                        <canvas className="mixer-ruler-canvas" ref={rulerCanvasRef} />
                        {rangeBand ? <div className="mixer-range-band" style={{ left: rangeBand.left + '%', width: rangeBand.width + '%' }} aria-hidden="true" /> : null}
                        {rangeBand ? <span className="mixer-range-handle mixer-range-handle-in" style={{ left: rangeBand.left + '%' }} title="Drag to move the range start" onPointerDown={onRangeHandleDown('in')} onPointerMove={onRangeHandleMove} onPointerUp={onRangeHandleUp} onPointerCancel={onRangeHandleCancel} onLostPointerCapture={onRangeHandleCancel} /> : null}
                        {rangeBand ? <span className="mixer-range-handle mixer-range-handle-out" style={{ left: (rangeBand.left + rangeBand.width) + '%' }} title="Drag to move the range end" onPointerDown={onRangeHandleDown('out')} onPointerMove={onRangeHandleMove} onPointerUp={onRangeHandleUp} onPointerCancel={onRangeHandleCancel} onLostPointerCapture={onRangeHandleCancel} /> : null}
                      </div>
                    </div>
                    <div className="mixer-lanes" ref={lanesRef}>
                      <div className={'mixer-track-row' + (params.voiceGain === 0 ? ' mixer-track-muted' : '')}>
                        <div className="mixer-track-head">
                          <span className="mixer-track-head-name">VOICE</span>
                          <div className="mixer-head-row">
                            <button
                              type="button"
                              className={'icon-btn' + (params.voiceGain === 0 ? ' play-active' : '')}
                              aria-label={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}
                              aria-pressed={params.voiceGain === 0}
                              title={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}
                              onClick={() => { if (params.voiceGain === 0) setParams((prev) => normalizeParams({ ...prev, voiceGain: voiceLastGainRef.current })); else { voiceLastGainRef.current = params.voiceGain; setParams((prev) => normalizeParams({ ...prev, voiceGain: 0 })); } }}
                            >{params.voiceGain === 0 ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                            <div className={'pill-slider mixer-volume' + (params.voiceGain === 0 ? ' mixer-volume-muted' : '')} style={{ '--val': (params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain) / 1.5 }}>
                              <input type="range" min="0" max="1.5" step="0.01" value={params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain} disabled={params.voiceGain === 0} onChange={(e) => { const value = Number(e.target.value); if (value > 0) voiceLastGainRef.current = value; setParams((prev) => normalizeParams({ ...prev, voiceGain: value })); }} aria-label="Voice volume" />
                              <span className="slider-bubble">{pct(params.voiceGain === 0 ? voiceLastGainRef.current : params.voiceGain)}</span>
                            </div>
                          </div>
                          {voiceText ? <span className="mixer-voice-length" title="Voice length">{voiceText}</span> : null}
                        </div>
                        <div className="mixer-lane" onClick={seekAt} onDoubleClick={showFullView}>
                          <canvas className="mixer-lane-canvas" ref={voiceCanvasRef} />
                          {pushedClips.length > 0 ? <MixerBlocks blocks={blockBlocks} mixSec={mixSec} onMove={(id, offset) => commitBlockMove(Number(id), offset)} onReset={(id) => commitBlockMove(Number(id), clipsDefaultRef[Number(id)] || 0)} /> : null}
                          {blockBlocks.some((block) => block.overlap) ? <div className="mixer-blocks-message">Blocks overlap: they are summed.</div> : null}
                          {voiceInfo ? null : <div className="mixer-lane-empty">No voice loaded.</div>}
                        </div>
                      </div>
                      <div className={'mixer-track-row mixer-sfx-track' + (sfxMasterGain === 0 ? ' mixer-track-muted' : '')}>
                        <div className={'mixer-track-head' + (sfxClips.length === 0 ? ' is-short' : '')}>
                          <span className="mixer-track-head-name">SFX</span>
                          <div className="mixer-head-row">
                            <button
                              type="button"
                              className={'icon-btn' + (sfxMasterGain === 0 ? ' play-active' : '')}
                              aria-label={sfxMasterGain === 0 ? 'Unmute SFX' : 'Mute SFX'}
                              aria-pressed={sfxMasterGain === 0}
                              title={sfxMasterGain === 0 ? 'Unmute SFX' : 'Mute SFX'}
                              onClick={() => { if (sfxMasterGain === 0) setSfxMasterGain(sfxLastGainRef.current || 1); else { sfxLastGainRef.current = sfxMasterGain; setSfxMasterGain(0); } }}
                            >{sfxMasterGain === 0 ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                            <div className={'pill-slider mixer-volume' + (sfxMasterGain === 0 ? ' mixer-volume-muted' : '')} style={{ '--val': (sfxMasterGain === 0 ? sfxLastGainRef.current : sfxMasterGain) / 1.5 }}>
                              <input type="range" min="0" max="1.5" step="0.01" value={sfxMasterGain === 0 ? sfxLastGainRef.current : sfxMasterGain} disabled={sfxMasterGain === 0} onChange={(e) => { const v = Number(e.target.value); if (v > 0) sfxLastGainRef.current = v; setSfxMasterGain(v); }} aria-label="SFX volume" />
                              <span className="slider-bubble">{pct(sfxMasterGain === 0 ? sfxLastGainRef.current : sfxMasterGain)}</span>
                            </div>
                          </div>
                          <div className="mixer-head-actions">
                            <button type="button" className="icon-btn mixer-remove mixer-sfx-remove" aria-label="Remove effects" title={sfxClips.length > 0 ? 'Remove effects' : 'No effects loaded.'} disabled={sfxClips.length === 0} onClick={removeAllSfx}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                            <button
                              type="button"
                              className={'icon-btn' + (sfxDuck ? ' play-active' : '')}
                              aria-label="Duck the effects under the voice"
                              aria-pressed={Boolean(sfxDuck)}
                              title="Duck the effects under the voice"
                              onClick={() => setSfxDuck(!sfxDuck)}
                            ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19h14"/></svg></button>
                          </div>
                        </div>
                        <div ref={sfxLaneRef} className={'mixer-lane mixer-sfx-lane mixer-lane-choose' + (sfxDropActive ? ' mixer-drop-active' : '') + (sfxClips.length === 0 ? ' mixer-lane-collapsed' : '')} onDragEnter={onSfxDragEnter} onDragOver={onSfxDragOver} onDragLeave={onSfxDragLeave} onDrop={onSfxDrop} onClick={openSfxPicker}>
                          <div className="mixer-sfx-content" style={{ height: SFX_MAX_ROWS * SFX_ROW_HEIGHT + 'px' }}>
                            {sfxClips.map((record, index) => {
                              const eff = sfxRecordNow(record);
                              const block = getSfxBlock(eff);
                              if (!block) return null;
                              const selected = sfxSelectedIds.includes(record.id);
                              const fadeInPct = block.clipSec > 0 ? (eff.fadeInSec / block.clipSec) * 100 : 0;
                              const fadeOutPct = block.clipSec > 0 ? (eff.fadeOutSec / block.clipSec) * 100 : 0;
                              const sfxDragKind = sfxDragRef.current && sfxDragRef.current.id === record.id ? sfxDragRef.current.kind : null;
                              const blockWidthPx = block.width / 100 * (sfxLaneRef.current?.clientWidth || 0);
                              const showTrimHandles = blockWidthPx > 24;
                              const isPreview = sfxPreview && sfxPreview.id === record.id;
                              const previewDelta = sfxPreview && sfxPreview.kind === 'block' ? sfxPreview.deltas?.[record.id] : 0;
                              const danger = isPreview && sfxPreview.danger;
                              return (
                                <div key={record.id} data-id={record.id} className={'mixer-sfx-block' + (selected ? ' mixer-sfx-block-selected' : '') + (eff.loop ? ' mixer-sfx-block-loop' : '') + (danger ? ' mixer-sfx-block-danger' : '')} style={{ left: block.left + '%', width: block.width + '%', top: getSfxRowTop(sfxRows.rows[index]) + 'px', transform: previewDelta ? `translateX(${previewDelta}px)` : undefined }} title={record.name} onClick={(event) => { event.stopPropagation(); if (suppressBlockClickRef.current) { suppressBlockClickRef.current = false; return; } if (event.target.closest('.mixer-trim-handle, .mixer-fade-handle')) return; setSfxSelectedIds([record.id]); setMusicSelected(false); }} onPointerDown={(event) => onSfxBlockDown(event, record)} onPointerMove={onSfxBlockMove} onPointerUp={onSfxBlockUp} onPointerCancel={onSfxBlockCancel} onLostPointerCapture={onSfxBlockCancel}>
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
                                      <span className="mixer-trim-handle mixer-trim-start mixer-sfx-trim-handle" title="Drag to crop the effect" onPointerDown={onSfxTrimDown('left', record.id)} onPointerMove={onSfxTrimMove} onPointerUp={onSfxTrimUp} onPointerCancel={onSfxTrimCancel} onLostPointerCapture={onSfxTrimCancel} onDoubleClick={onSfxTrimDoubleClick('left', record.id)} />
                                      <span className="mixer-trim-handle mixer-trim-end mixer-sfx-trim-handle" title="Drag to crop the effect" onPointerDown={onSfxTrimDown('right', record.id)} onPointerMove={onSfxTrimMove} onPointerUp={onSfxTrimUp} onPointerCancel={onSfxTrimCancel} onLostPointerCapture={onSfxTrimCancel} onDoubleClick={onSfxTrimDoubleClick('right', record.id)} />
                                    </>
                                  ) : null}
                                  <span className="mixer-fade-handle mixer-fade-in mixer-sfx-fade-handle" style={{ left: fadeInPct + '%' }} title="Drag to set the fade in" onPointerDown={onSfxFadeDown('in', record.id)} onPointerMove={onSfxFadeMove} onPointerUp={onSfxFadeUp} onPointerCancel={onSfxFadeCancel} onLostPointerCapture={onSfxFadeCancel} onDoubleClick={onSfxFadeDoubleClick('in', record.id)} />
                                  <span className="mixer-fade-handle mixer-fade-out mixer-sfx-fade-handle" style={{ left: (100 - fadeOutPct) + '%' }} title="Drag to set the fade out" onPointerDown={onSfxFadeDown('out', record.id)} onPointerMove={onSfxFadeMove} onPointerUp={onSfxFadeUp} onPointerCancel={onSfxFadeCancel} onLostPointerCapture={onSfxFadeCancel} onDoubleClick={onSfxFadeDoubleClick('out', record.id)} />
                                  {sfxDragKind === 'fade-in' ? <span className="mixer-fade-label mixer-sfx-fade-label" style={{ left: 'calc(' + fadeInPct + '% + 14px)' }}>{'in ' + Math.round(eff.fadeInSec * 10000) / 10 + ' ms'}</span> : null}
                                  {sfxDragKind === 'fade-out' ? <span className="mixer-fade-label mixer-sfx-fade-label" style={{ left: 'calc(' + (100 - fadeOutPct) + '% + 14px)' }}>{'out ' + Math.round(eff.fadeOutSec * 10000) / 10 + ' ms'}</span> : null}
                                  {sfxDragKind === 'block' ? <span className="mixer-offset-readout mixer-sfx-offset-readout">{signedOffsetText(eff.offsetSec)}</span> : null}
                                </div>
                              );
                            })}
                            {sfxDragRef.current && sfxDragRef.current.kind === 'dup' && sfxPreview ? sfxDragRef.current.ids.map((id) => {
                              const source = sfxClips.find((record) => record.id === id);
                              if (!source) return null;
                              const ghostRecord = { ...source, offsetSec: Math.max(0, sfxPreview.offsetSec) };
                              const ghostBlock = getSfxBlock(ghostRecord);
                              if (!ghostBlock) return null;
                              const rowIndex = sfxClips.findIndex((record) => record.id === id);
                              return <div key={id} className="mixer-sfx-block-dup-preview" style={{ left: ghostBlock.left + '%', width: ghostBlock.width + '%', top: getSfxRowTop(sfxRows.rows[rowIndex]) + 'px' }} />;
                            }) : null}
                            {sfxClips.length === 0 ? <div className="mixer-lane-empty">{sfxHint}</div> : null}
                          </div>
                        </div>
                      </div>
                      {sfxWarning ? <div className="mixer-warning mixer-sfx-warning" role="alert">{sfxWarning}</div> : null}
                      <div className={'mixer-track-row' + (params.musicGain === 0 ? ' mixer-track-muted' : '')}>
                        <div className={'mixer-track-head' + (musicInfo ? '' : ' is-short')}>
                          <span className="mixer-track-head-name">MUSIC</span>
                          <div className="mixer-head-row">
                            <button
                              type="button"
                              className={'icon-btn' + (params.musicGain === 0 ? ' play-active' : '')}
                              aria-label={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}
                              aria-pressed={params.musicGain === 0}
                              title={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}
                              onClick={() => { if (params.musicGain === 0) setParams((prev) => normalizeParams({ ...prev, musicGain: musicLastGainRef.current })); else { musicLastGainRef.current = params.musicGain; setParams((prev) => normalizeParams({ ...prev, musicGain: 0 })); } }}
                            >{params.musicGain === 0 ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                            <div className={'pill-slider mixer-volume' + (params.musicGain === 0 ? ' mixer-volume-muted' : '')} style={{ '--val': (params.musicGain === 0 ? musicLastGainRef.current : params.musicGain) / 1.5 }}>
                              <input type="range" min="0" max="1.5" step="0.01" value={params.musicGain === 0 ? musicLastGainRef.current : params.musicGain} disabled={params.musicGain === 0} onChange={(e) => { const value = Number(e.target.value); if (value > 0) musicLastGainRef.current = value; setParams((prev) => normalizeParams({ ...prev, musicGain: value })); }} aria-label="Music volume" />
                              <span className="slider-bubble">{pct(params.musicGain === 0 ? musicLastGainRef.current : params.musicGain)}</span>
                            </div>
                          </div>
                          <div className="mixer-head-actions">
                            <button type="button" className="icon-btn mixer-remove" aria-label="Remove music" title={musicInfo ? 'Remove music' : 'No music loaded.'} disabled={!musicInfo} onClick={removeMusic}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                            <button
                              type="button"
                              className={'icon-btn' + (params.duck ? ' play-active' : '')}
                              aria-label="Duck the music under the voice"
                              aria-pressed={Boolean(params.duck)}
                              title="Duck the music under the voice"
                              onClick={() => setParams((prev) => normalizeParams({ ...prev, duck: !prev.duck }))}
                            ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v11" /><path d="M7.5 10.5L12 15l4.5-4.5" /><path d="M5 19h14" /></svg></button>
                            <button
                              type="button"
                              className={'icon-btn' + (params.loop ? ' play-active' : '')}
                              aria-label="Loop the music until the end of the voice"
                              aria-pressed={Boolean(params.loop)}
                              title="Loop the music until the end of the voice"
                              onClick={() => setParams((prev) => normalizeParams({ ...prev, loop: !prev.loop }))}
                            ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg></button>
                          </div>
                        </div>
                        <div
                          ref={musicLaneRef}
                          className={'mixer-lane mixer-lane-music' + (dropActive && !sfxDropActive ? ' mixer-drop-active' : '') + (musicInfo ? ' mixer-lane-draggable' : ' mixer-lane-choose') + (dragOffset !== null ? ' mixer-lane-dragging' : '') + (snapping ? ' mixer-snapping' : '') + (!musicInfo ? ' mixer-lane-collapsed' : '')}
                          title="Drag to move the music: right starts it later, left starts it earlier. Double-click to reset."
                          onClick={musicInfo ? undefined : openMusicPicker}
                          onDoubleClick={onMusicDoubleClick}
                          onPointerDown={(event) => onMusicPointerDown(event)}
                          onPointerMove={(event) => onMusicPointerMove(event)}
                          onPointerUp={(event) => onMusicPointerUp(event)}
                          onPointerCancel={(event) => onMusicPointerCancel(event)}
                          onLostPointerCapture={(event) => onMusicPointerCancel(event)}
                        >
                          <div className="mixer-fade-strip">
                            {musicBlockNow && fadeInHandlePct >= 0 && fadeInHandlePct <= 100 ? (
                              <span
                                className="mixer-fade-handle mixer-fade-in"
                                style={{ left: fadeInHandlePct + '%' }}
                                title="Drag to set the fade in"
                                onPointerDown={onFadeHandleDown('in')}
                                onPointerMove={onFadeHandleMove}
                                onPointerUp={onFadeHandleUp}
                                onPointerCancel={onFadeHandleCancel}
                                onLostPointerCapture={onFadeHandleCancel}
                                onDoubleClick={onFadeHandleDoubleClick('in')}
                              />
                            ) : null}
                            {fadeDragSide === 'in' && fadePreview ? <span className="mixer-fade-label" style={{ left: 'calc(' + fadeInHandlePct + '% + 14px)' }}>{'in ' + fadeInLabelMs + ' ms'}</span> : null}
                            {musicBlockNow && fadeOutHandlePct >= 0 && fadeOutHandlePct <= 100 ? (
                              <span
                                className="mixer-fade-handle mixer-fade-out"
                                style={{ left: fadeOutHandlePct + '%' }}
                                title="Drag to set the fade out"
                                onPointerDown={onFadeHandleDown('out')}
                                onPointerMove={onFadeHandleMove}
                                onPointerUp={onFadeHandleUp}
                                onPointerCancel={onFadeHandleCancel}
                                onLostPointerCapture={onFadeHandleCancel}
                                onDoubleClick={onFadeHandleDoubleClick('out')}
                              />
                            ) : null}
                            {fadeDragSide === 'out' && fadePreview ? <span className="mixer-fade-label" style={{ left: 'calc(' + fadeOutHandlePct + '% + 14px)' }}>{'out ' + fadeOutLabelMs + ' ms'}</span> : null}
                          </div>
                          <div className="mixer-wave-box">
                            <canvas className="mixer-lane-canvas" ref={musicCanvasRef} />
                            {musicInfo ? null : <div className="mixer-lane-empty">{musicHint}</div>}
                            {musicBlockNow ? (
                              <>
                                <div
                                  className={'mixer-music-block' + (musicSelected ? ' mixer-music-block-selected' : '')}
                                  style={{ left: musicBlockNow.left + '%', width: musicBlockNow.width + '%' }}
                                  title="Drag to move the music: right starts it later, left starts it earlier. Double-click to reset."
                                >
                                  <span
                                    className="mixer-trim-handle mixer-trim-start"
                                    title="Drag to crop the music"
                                    onPointerDown={onTrimHandleDown('left')}
                                    onPointerMove={onTrimHandleMove}
                                    onPointerUp={onTrimHandleUp}
                                    onPointerCancel={onTrimHandleCancel}
                                    onLostPointerCapture={onTrimHandleCancel}
                                    onDoubleClick={onTrimHandleDoubleClick('left')}
                                  />
                                  <span
                                    className="mixer-trim-handle mixer-trim-end"
                                    title="Drag to crop the music"
                                    onPointerDown={onTrimHandleDown('right')}
                                    onPointerMove={onTrimHandleMove}
                                    onPointerUp={onTrimHandleUp}
                                    onPointerCancel={onTrimHandleCancel}
                                    onLostPointerCapture={onTrimHandleCancel}
                                    onDoubleClick={onTrimHandleDoubleClick('right')}
                                  />
                                </div>
                                <svg className="mixer-fade-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                                  {musicBlockNow.fadeIn > 0 ? (
                                    <>
                                      <polygon className="mixer-fade-fill" points={musicBlockNow.left + ',0 ' + fadeInHandlePct + ',0 ' + musicBlockNow.left + ',100'} />
                                      <line className="mixer-fade-line" x1={musicBlockNow.left} y1="100" x2={fadeInHandlePct} y2="0" />
                                    </>
                                  ) : null}
                                  {musicBlockNow.fadeOut > 0 ? (
                                    <>
                                      <polygon className="mixer-fade-fill" points={fadeOutHandlePct + ',0 ' + (musicBlockNow.left + musicBlockNow.width) + ',0 ' + (musicBlockNow.left + musicBlockNow.width) + ',100'} />
                                      <line className="mixer-fade-line" x1={fadeOutHandlePct} y1="0" x2={musicBlockNow.left + musicBlockNow.width} y2="100" />
                                    </>
                                  ) : null}
                                </svg>
                              </>
                            ) : null}
                            {dragOffset !== null ? <span className="mixer-offset-readout">{signedOffsetText(dragOffset)}</span> : null}
                          </div>
                        </div>
                          <div className="mixer-lane-caption">
                            <span className="mixer-lane-caption-name" title={musicInfo ? musicInfo.name : ''}>{musicInfo ? musicInfo.name : ''}</span>
                            <span className="mixer-lane-caption-length">{musicInfo ? formatTime(musicInfo.total, musicInfo.rate) : ''}</span>
                          </div>
                      </div>
                      {musicWarning ? <div className="mixer-warning" role="alert">{musicWarning}</div> : null}
                      {videoUrl ? (
                        <div className={'mixer-track-row mixer-video-track' + (videoMuted ? ' mixer-track-muted' : '')}>
                          <div className="mixer-track-head">
                            <span className="mixer-track-head-name">VIDEO</span>
                            <div className="mixer-head-row">
                              <button
                                type="button"
                                className={'icon-btn' + (videoMuted ? ' play-active' : '')}
                                aria-label={videoMuted ? 'Unmute video audio' : 'Mute video audio'}
                                aria-pressed={videoMuted}
                                title={videoMuted ? 'Unmute video audio' : 'Mute video audio'}
                                onClick={toggleVideoMute}
                              >{videoMuted ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                              <div className={'pill-slider mixer-volume' + (videoMuted ? ' mixer-volume-muted' : '')} style={{ '--val': videoVolume / 1.5 }}>
                                <input type="range" min="0" max="1.5" step="0.01" value={videoVolume} disabled={videoMuted} onChange={(e) => setVideoAudioVolume(Number(e.target.value))} aria-label="Video volume" />
                                <span className="slider-bubble">{pct(videoVolume)}</span>
                              </div>
                            </div>
                            <div className="mixer-head-actions">
                              <button type="button" className="icon-btn mixer-remove" aria-label="Remove video" title="Remove video" onClick={handleRemoveVideo}>&times;</button>
                              <button type="button" className="icon-btn" aria-label="Duck the video audio under the voice" aria-pressed={false} title="Video duck is not available yet." disabled>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v11" /><path d="M7.5 10.5L12 15l4.5-4.5" /><path d="M5 19h14" /></svg>
                              </button>
                              <button
                                type="button"
                                className={'icon-btn' + (videoLoop ? ' play-active' : '')}
                                aria-label="Loop the video until the end of the mix"
                                aria-pressed={videoLoop}
                                title={videoLoop ? 'Turn off the video loop' : 'Loop the video until the end of the mix'}
                                onClick={() => setVideoLoop(!videoLoop)}
                              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg></button>
                              <button type="button" className="icon-btn" aria-label="Replace video" title="Replace video" onClick={openVideoDockPicker}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" /></svg>
                              </button>
                            </div>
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
                            dragActive={videoDragRef.current !== null}
                            onPointerDown={beginVideoDrag}
                            onPointerMove={moveVideoDrag}
                            onPointerUp={endVideoDrag}
                            onPointerCancel={endVideoDrag}
                            onDoubleClick={resetVideoOffset}
                          />
                          <div className="mixer-lane-caption">
                            <span className="mixer-lane-caption-name" title={videoName}>{videoName}</span>
                            <span className="mixer-lane-caption-length">{formatTime(videoDuration, 1)}</span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <div className="mixer-playhead-layer" style={{ left: '208px', right: 0, top: 0, bottom: playheadBottom === null ? undefined : playheadBottom + 'px', pointerEvents: 'none' }}>
                      {playheadVisible ? <div className="mixer-playhead" ref={playheadRef} style={{ left: playheadLeft, top: 0, bottom: 0 }} aria-hidden="true" /> : null}
                    </div>
                    {rangeBand ? (
                      <div className="mixer-range-area">
                        <div className="mixer-range-tint" style={{ left: rangeBand.left + '%', width: rangeBand.width + '%', top: rangeArea ? rangeArea.top + 'px' : undefined, bottom: rangeArea ? rangeArea.bottom + 'px' : undefined }} aria-hidden="true" />
                        <button type="button" className="mixer-range-zoom" style={{ left: (rangeBand.left + rangeBand.width) + '%', bottom: rangeArea ? rangeArea.bottom + 'px' : undefined, transform: 'translateX(calc(-100% - 22px))' }} title="Zoom to the range" aria-label="Zoom to the range" onClick={onZoomRangeClick} onPointerDown={(event) => event.stopPropagation()}>Zoom</button>
                      </div>
                    ) : null}
                  </div>
                  <div className="mixer-mix-row">
                  <button
                    type="button"
                    className={'icon-btn' + (browserOpen ? ' active' : '')}
                    aria-label="Folder panel"
                    aria-pressed={browserOpen}
                    title={browserOpen ? 'Hide the folder panel' : 'Show the folder panel'}
                    onClick={() => setBrowserOpen(!browserOpen)}
                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg></button>
                  <button
                    type="button"
                    className={'icon-btn' + (loopPlay ? ' play-active' : '')}
                    aria-label="Loop playback"
                    aria-pressed={loopPlay}
                    title={range ? 'Loop the range' : 'Loop the whole mix'}
                    onClick={() => setLoopPlay(!loopPlay)}
                  ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg></button>
                  <button
                    type="button"
                    className={'icon-btn' + (range ? ' play-active' : '')}
                    aria-label="Toggle the range"
                    aria-pressed={Boolean(range)}
                    title={!voiceInfo ? 'Load a voice first.' : (range ? 'Turn the range off' : 'Turn the range on')}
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
            className={'mixer-video-dock' + (dockDragOver ? ' drag-over' : '')}
            style={{ width: dockSizeValue + 'px' }}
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
            <div className={'mixer-video-stage' + (portraitVideo ? ' mixer-video-stage-portrait' : '')}>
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
                <button type="button" className="icon-btn mixer-video-fullscreen-btn" aria-label={mixerFullscreen ? 'Exit full screen' : 'Full screen'} title={mixerFullscreen ? 'Exit full screen' : 'Full screen'} onClick={onToggleMixerFullscreen}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={mixerFullscreen ? 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} /></svg>
                </button>
              </MixerVideo>
              {dockDragOver ? <div className="mixer-video-drop-overlay">Drop video here to replace</div> : null}
            </div>
            <div className="mixer-video-dock-size-row">
                <div className="pill-slider mixer-video-dock-size-slider" style={{'--val': (dockSizeValue - dockSizeMin) / Math.max(1, dockSizeMax - dockSizeMin)}}>
                  <input type="range" min={dockSizeMin} max={dockSizeMax} step="1" value={dockSizeValue} onChange={(e) => setVideoDockWidth(Number(e.target.value))} aria-label="Video size" />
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
    </div>
      <div className="mixer-message" role="status">
        <div className={'mixer-status' + (statusError ? ' mixer-status-error' : '')}>{status}</div>
      </div>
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