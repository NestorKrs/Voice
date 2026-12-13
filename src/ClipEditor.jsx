import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildPeaks, peaksForRange } from './waveformPeaks.js';
import { createCuts, addMarker, moveMarker, nudgeMarker, deleteMarker, undo, redo, segments, formatTime, nearestMarkerIndex, msToSamples, neighborMarker } from './clipCuts.js';
import { realignNames, firstSentence } from './clipNames.js';
import { defaultClipName, sliceClip } from './clipSlices.js';
import { buildClipFiles, buildZipEntries, clipFileNames } from './clipExport.js';
import { compensateKeyPress, snapToQuiet } from './clipSnap.js';
import { createMarkerStore } from './clipMarkerStore.js';
import { createClipPlayer } from './clipPlayer.js';
import { fullView, zoomAt, wheelFactor, panByPixels, sampleAtX, xAtSample, ensureVisible, MIN_SPAN, isFullView } from './clipView.js';
import { reorderIds } from './clipOrder.js';
import { createClipTextMapper } from './clipText.js';
import { stripDirectives } from './directives.js';
import { findSilences } from './silenceMap.js';
import { alignTimeMap } from './alignMap.js';
import { sentenceRanges, charWeights } from './highlight.js';
import { createFades, setFade, realignFades, toExportFades, hasAnyFade } from './clipFades.js';
import { createPortal } from 'react-dom';
import { buildSrt } from './srt.js';
import { cutsAtSentences } from './sentenceCuts.js';

const SHORT_CLIP_MS = 100;
const POSITION_COMMIT_MS = 250;

export default function ClipEditor({ audio, loading, error, scopeValue, scopeOptions, onScopeChange, chunkTexts = [], audioKey = null, clipExportDeps, onClipView = null, headSlot = null, speed = 1, volume = 1, transportRef = null, onTransportState = null, onPushClip = null, onSendToMixer = null }) {
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const reorderRef = useRef(null);
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const observerRef = useRef(null);
  const viewRef = useRef(null);
  const dragRef = useRef(null);
  const scrubSampleRef = useRef(null);
  const markerPreviewRef = useRef(null);
  const markerDragRef = useRef(null);
  const fadeDragRef = useRef(null);
  const scrubRef = useRef(null);
  const namesRef = useRef([]);
  const fadesRef = useRef([]);
  const fadeSyncRef = useRef({ time: 0 });
  const fadeAudioRef = useRef(null);
  const clipRangeRef = useRef(null);
  const playerRef = useRef(null);
  const loopOnRef = useRef(false);
  const anchorRef = useRef(null);
  const markerCountRef = useRef(0);
  const cutsRef = useRef(null);
  const storeRef = useRef(null);
  const saveTimerRef = useRef(null);
  const confirmTimerRef = useRef(null);
  const restoringRef = useRef(false);
  const transportSentRef = useRef(0);
  const playheadLineRef = useRef(null);
  const playheadHandleRef = useRef(null);
  const timeRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [view, setView] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [nearPlayhead, setNearPlayhead] = useState(false);
  const [playPos, setPlayPos] = useState(0);
  const [playStatus, setPlayStatus] = useState('idle');
  const [playbackError, setPlaybackError] = useState('');
  const [loopOn, setLoopOn] = useState(false);
  loopOnRef.current = loopOn;
  const [cuts, setCuts] = useState(null);
  const [previewCuts, setPreviewCuts] = useState(null);
  const [names, setNames] = useState([]);
  const [fades, setFades] = useState([]);
  const [fadeLabel, setFadeLabel] = useState(null);
  const [playingClip, setPlayingClip] = useState(null);
  const [sliceMode, setSliceMode] = useState(false);
  const [hoverSample, setHoverSample] = useState(null);
  const [dragPreview, setDragPreview] = useState(null);
  const [shiftDown, setShiftDown] = useState(false);
  const [storeMessage, setStoreMessage] = useState('');
  const [selectedClips, setSelectedClips] = useState([]);
  const [rowOrder, setRowOrder] = useState([]);
  const [dragIndex, setDragIndex] = useState(null);
  const [dropIndex, setDropIndex] = useState(null);
  const [exportMsg, setExportMsg] = useState('');
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  fadesRef.current = fades;

  const total = audio ? audio.samples.length : 0;
  const rate = audio ? audio.sampleRate : 0;
  const displayRate = rate || 1;
  const rateLabel = rate ? String(Math.round(rate / 100) / 10) + ' kHz' : '';
  const peaks = useMemo(() => (audio ? buildPeaks(audio.samples) : null), [audio]);
  const message = loading ? 'Decoding audio...' : playbackError || storeMessage || exportMsg || error || (total === 0 ? 'No ready chunks to edit yet.' : '');
  const current = view || fullView(total);
  // The live player position is the source of truth for playback; the React
  // state below is a throttled copy that the UI and the transport report use.
  const livePosition = () => (playerRef.current ? playerRef.current.getPosition() : playPos);
  const minSpan = Math.min(total, Math.max(MIN_SPAN, Math.round(rate * 0.4)));
  const cutsRefCurrent = cuts && cuts.total === total && cuts.rate === rate ? cuts : null;
  cutsRef.current = cutsRefCurrent;
  const displayCuts = previewCuts && previewCuts.total === total && previewCuts.rate === rate ? previewCuts : cutsRefCurrent;
  const clipSegments = displayCuts ? segments(displayCuts) : [];
  const committedFadeSegments = cutsRefCurrent ? segments(cutsRefCurrent) : [];
  const dragFadeSegments = previewCuts && previewCuts.total === total && previewCuts.rate === rate ? segments(previewCuts) : null;
  const deleteTolerance = Math.max(1, Math.round(rate * 0.25));
  const deleteIndex = cutsRefCurrent
    ? (selectedMarker !== null && selectedMarker < cutsRefCurrent.markers.length
      ? selectedMarker
      : nearestMarkerIndex(cutsRefCurrent.markers, playPos, deleteTolerance))
    : -1;
  const orderedSegments = rowOrder.length === clipSegments.length
    ? rowOrder.map((index) => clipSegments.find((s) => s.index === index))
    : null;
  const shownSegments = orderedSegments && orderedSegments.every(Boolean) && new Set(orderedSegments.map((s) => s.index)).size === clipSegments.length
    ? orderedSegments
    : clipSegments;
  const loopState = playerRef.current ? playerRef.current.getState() : null;
  const nowIndex = audio ? audio.offsets.reduce((last, offset, i) => (offset <= playPos ? i : last), -1) : -1;
  const nowChunk = nowIndex >= 0 ? audio.indexes[nowIndex] : -1;
  const spokenTexts = useMemo(() => (chunkTexts || []).map((t) => stripDirectives(t)), [chunkTexts]);
  const nowText = nowChunk >= 0 && spokenTexts[nowChunk]
    ? spokenTexts[nowChunk].slice(0, 200) + (spokenTexts[nowChunk].length > 200 ? '…' : '')
    : '';

  const textMapper = useMemo(() => {
    try {
      return audio && spokenTexts && spokenTexts.length
        ? createClipTextMapper({ audio, chunkTexts: spokenTexts, deps: { findSilences, alignTimeMap, charWeights, sentenceRanges } })
        : null;
    } catch {
      return null;
    }
  }, [audio, spokenTexts]);
  const clipTexts = useMemo(() => {
    if (!textMapper || !displayCuts || displayCuts.markers.length === 0) return null;
    return segments(displayCuts).map((s) => textMapper.textForRange(s.start, s.end));
  }, [textMapper, displayCuts]);
  const clipTextList = useMemo(
    () => (clipTexts ? clipTexts.map((c) => c.text) : []),
    [clipTexts],
  );
  const rowFileNames = clipExportDeps
    ? clipFileNames(namesRef.current, clipSegments.length, clipExportDeps.format, clipTextList)
    : [];
  const clipList = clipTexts ? segments(displayCuts) : null;
  const nowClipIndex = clipList
    ? clipList.reduce((last, segment, i) => (segment.start <= playPos ? i : last), clipList.length - 1)
    : -1;
  const nowClip = nowClipIndex >= 0 && clipList ? clipList[nowClipIndex] : null;
  const nowClipChunkPos = nowClip && audio
    ? audio.offsets.reduce((last, offset, i) => (offset <= nowClip.start ? i : last), -1)
    : -1;
  const nowClipChunkNo = nowClipChunkPos >= 0 && audio ? audio.indexes[nowClipChunkPos] + 1 : 0;
  const nowClipText = nowClip && clipTexts ? clipTexts[nowClipIndex] : null;
  const viewChunkId = nowClip
    ? (nowClipChunkPos >= 0 && audio ? audio.indexes[nowClipChunkPos] : -1)
    : nowChunk;
  const viewChunkText = viewChunkId >= 0 && spokenTexts[viewChunkId] ? spokenTexts[viewChunkId] : '';
  const clipRange = nowClip && textMapper && nowClipChunkPos >= 0
    ? textMapper.rangeForPosition(nowClip.start, nowClip.end, nowClipChunkPos)
    : null;
  const viewStart = clipRange ? clipRange.start : -1;
  const viewEnd = clipRange ? clipRange.end : -1;
  const hasViewRange = viewStart >= 0 && viewEnd > viewStart;

  // The live player position is the source of truth for playback. The React
  // state below is a throttled copy that the UI and the transport report use.
  const paintPlayhead = (position) => {
    const base = viewRef.current || fullView(total);
    const x = total > 0 && width > 0 ? xAtSample(base, position, width) : -1;
    const visible = x >= 0 && x <= width;
    if (playheadLineRef.current) {
      playheadLineRef.current.style.display = visible ? '' : 'none';
      playheadLineRef.current.style.left = x + 'px';
    }
    if (playheadHandleRef.current) {
      playheadHandleRef.current.style.display = visible ? '' : 'none';
      playheadHandleRef.current.style.left = x + 'px';
    }
  };
  const paintTime = (position) => {
    if (timeRef.current) timeRef.current.textContent = formatTime(position, displayRate) + ' / ' + formatTime(total, displayRate);
  };
  const paintTransport = () => {
    const position = livePosition();
    paintPlayhead(position);
    paintTime(position);
  };
  // Re-apply the painted playhead and timer after any render, so a render that
  // does not go through the playback loop cannot leave them stale.
  useLayoutEffect(() => {
    paintTransport();
  });

  // Pointer and wheel gestures keep their latest value in a ref and apply it
  // in one animation frame, so a burst of events cannot outrun the render and
  // no movement is dropped. The pending frame is cancelled on unmount and when
  // the audio changes; pointer up commits the final value itself.
  const pendingRef = useRef({});
  const frameRef = useRef(0);
  const requestFrame = (key, flush) => {
    pendingRef.current[key] = flush;
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      const pending = pendingRef.current;
      pendingRef.current = {};
      Object.keys(pending).forEach((name) => pending[name]());
    });
  };
  const flushFrame = (key) => {
    const flush = pendingRef.current[key];
    if (!flush) return;
    delete pendingRef.current[key];
    flush();
  };
  const cancelFrame = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    pendingRef.current = {};
  };

  useEffect(() => {
    if (!onClipView) return;
    const hasCut = !!cuts && cuts.markers.length > 0;
    const playing = playStatus === 'playing' || playStatus === 'paused';
    onClipView(hasCut && playing && viewChunkText && hasViewRange ? { chunkIndex: viewChunkId, text: viewChunkText, start: viewStart, end: viewEnd } : null);
  }, [onClipView, audio, viewChunkText, viewStart, viewEnd, hasViewRange, playStatus, cuts, displayCuts, nowClipIndex]);

  const snapIf = (sample, shiftHeld) => (shiftHeld ? snapToQuiet(audio.samples, rate, sample) : sample);

  const applyCuts = (nextCuts) => {
    const oldMarkers = cutsRef.current ? cutsRef.current.markers : [];
    const newMarkers = nextCuts ? nextCuts.markers : [];
    const nextNames = realignNames(namesRef.current, oldMarkers, newMarkers);
    namesRef.current = nextNames;
    setNames(nextNames);
    const nextFades = realignFades(fadesRef.current, oldMarkers, newMarkers, total);
    fadesRef.current = nextFades;
    setFades(nextFades);
    setCuts(nextCuts);
  };

  const deleteMarkerAt = (index) => {
    const state = cutsRef.current;
    if (!state || index < 0 || index >= state.markers.length) return;
    applyCuts(deleteMarker(state, index));
    setSelectedMarker(null);
  };

  const deleteNearestMarker = () => {
    const state = cutsRef.current;
    if (!state) return;
    const index = selectedMarker !== null && selectedMarker < state.markers.length
      ? selectedMarker
      : nearestMarkerIndex(state.markers, playPos, Math.max(1, Math.round(rate * 0.25)));
    if (index < 0) return;
    deleteMarkerAt(index);
  };

  const cancelConfirm = () => {
    if (confirmTimerRef.current !== null) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
    setConfirmDelete(null);
  };

  const startConfirm = (index) => {
    if (confirmTimerRef.current !== null) clearTimeout(confirmTimerRef.current);
    setConfirmDelete(index);
    confirmTimerRef.current = setTimeout(() => {
      confirmTimerRef.current = null;
      setConfirmDelete(null);
    }, 5000);
  };

  const removeClipCut = (index) => {
    const state = cutsRef.current;
    if (!state) return;
    const markerIndex = index === 0 ? 0 : index - 1;
    if (markerIndex >= state.markers.length) return;
    cancelConfirm();
    deleteMarkerAt(markerIndex);
  };

  useEffect(() => {
    try {
      storeRef.current = createMarkerStore(window.localStorage);
    } catch {
      storeRef.current = null;
    }
  }, []);

  useEffect(() => {
    cancelFrame();
    const next = audio ? fullView(audio.samples.length) : null;
    viewRef.current = next;
    setView(next);
    setSliceMode(false);
    setHoverSample(null);
    setStoreMessage('');
    setNames([]);
    namesRef.current = [];
    const audioFades = createFades(1);
    setFades(audioFades);
    fadesRef.current = audioFades;
    setPlayingClip(null);
    clipRangeRef.current = null;
    setPreviewCuts(null);
    setSelectedClips([]);
    anchorRef.current = null;
    let fresh = audio ? createCuts(audio.samples.length, audio.sampleRate) : null;
    if (audio && audioKey && storeRef.current) {
      const stored = storeRef.current.load(audioKey, audio.samples.length);
      if (stored && stored.markers.length > 0) {
        restoringRef.current = true;
        for (const marker of stored.markers) fresh = addMarker(fresh, marker);
        const nextNames = stored.names.slice();
        namesRef.current = nextNames;
        setNames(nextNames);
        const nextFades = stored.fades.length
          ? realignFades(stored.fades, fresh.markers, fresh.markers, audio.samples.length)
          : realignFades(audioFades, [], fresh.markers, audio.samples.length);
        fadesRef.current = nextFades;
        setFades(nextFades);
      }
    }
    if (fresh) setCuts({ ...fresh, past: [], future: [] });
    else setCuts(null);
  }, [audio, audioKey]);

  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  useEffect(() => {
    if (!cuts || !audioKey || !audio) return undefined;
    if (restoringRef.current) {
      restoringRef.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      const store = storeRef.current;
      if (!store) {
        setStoreMessage('Cannot save cut markers: browser storage is not available.');
        return;
      }
      const ok = store.save(audioKey, total, rate, cuts.markers, namesRef.current, fadesRef.current);
      if (ok) setStoreMessage('');
      else setStoreMessage('Cannot save cut markers: browser storage is full or blocked.');
    }, 400);
    saveTimerRef.current = timer;
    return () => {
      clearTimeout(timer);
      if (saveTimerRef.current === timer) saveTimerRef.current = null;
      // Unmount: the debounce never fires, so flush the pending cut, name and fade save now.
      if (!mountedRef.current && storeRef.current && cuts && audioKey && audio) {
        storeRef.current.save(audioKey, total, rate, cuts.markers, namesRef.current, fadesRef.current);
      }
    };
  }, [cuts, audioKey, audio, names, fades]);

  useEffect(() => {
    const count = cuts && cuts.markers ? cuts.markers.length : 0;
    if (count === markerCountRef.current) return;
    markerCountRef.current = count;
    setSelectedClips([]);
    anchorRef.current = null;
  }, [cuts]);

  useEffect(() => {
    reorderRef.current = null;
    setRowOrder([]);
    setDragIndex(null);
    setDropIndex(null);
  }, [cuts]);

  useEffect(() => {
    cancelConfirm();
  }, [audio, cuts]);

  useEffect(() => () => {
    if (confirmTimerRef.current !== null) clearTimeout(confirmTimerRef.current);
  }, []);

  useEffect(() => {
    if (confirmDelete === null) return undefined;
    const onDown = (event) => {
      if (event.target instanceof Element && event.target.closest('[data-clip-confirm]')) return;
      cancelConfirm();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [confirmDelete, cancelConfirm]);

  useEffect(() => {
    if (!cuts || selectedMarker === null || selectedMarker >= cuts.markers.length) {
      if (selectedMarker !== null) setSelectedMarker(null);
    }
  }, [selectedMarker, cuts]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const state = player.getState();
    if (!state.looping || state.rangeStart === null) return;
    const active = clipRangeRef.current;
    if (!active) return;
    const list = cutsRef.current ? segments(cutsRef.current) : [];
    const clip = list.find((item) => item.index === active.index);
    if (!clip) {
      player.pause();
      clipRangeRef.current = null;
      setPlayingClip(null);
      setPlayStatus('paused');
      return;
    }
    clipRangeRef.current = { index: clip.index, start: clip.start, end: clip.end };
    if (state.status === 'paused') player.seek(clip.start);
    else player.play(clip.start, clip.end, { loop: true });
  }, [cuts]);

  useEffect(() => {
    setPlayPos(0);
    setPlayStatus('idle');
    setPlaybackError('');
    if (!audio) {
      if (playerRef.current) {
        playerRef.current.close();
        playerRef.current = null;
      }
      return;
    }
    try {
      if (!playerRef.current) {
        playerRef.current = createClipPlayer({
          createContext: () => new (window.AudioContext || window.webkitAudioContext)(),
        });
      }
      playerRef.current.setOnEnd(() => {
        clipRangeRef.current = null;
        setPlayingClip(null);
        setPlayStatus('idle');
        const position = audio ? audio.samples.length : 0;
        setPlayPos(position);
        paintPlayhead(position);
        paintTime(position);
      });
      playerRef.current.load(audio.samples, audio.sampleRate);
      playerRef.current.setVolume(volume);
      playerRef.current.setRate(speed);
    } catch (e) {
      if (playerRef.current) {
        playerRef.current.close();
        playerRef.current = null;
      }
      setPlaybackError('Audio playback is not available: ' + (e && e.message ? e.message : String(e)));
    }
  }, [audio]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    if (fadeAudioRef.current !== audio) {
      fadeAudioRef.current = audio;
      player.setFades(null);
    }
    if (Date.now() - fadeSyncRef.current.time >= 30) {
      fadeSyncRef.current.time = Date.now();
      player.setFades({ segments: dragFadeSegments || committedFadeSegments, fades });
    }
  }, [fades, cuts, previewCuts, audio]);

  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.setRate(speed);
      playerRef.current.setVolume(volume);
    }
  }, [speed, volume]);

  useEffect(() => () => {
    cancelFrame();
    if (playerRef.current) {
      playerRef.current.setFades(null);
      playerRef.current.close();
    }
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    observerRef.current = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });
    observerRef.current.observe(wrap);
    return () => {
      observerRef.current.disconnect();
      observerRef.current = null;
    };
  }, [message]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !peaks || width <= 0) return;
    const css = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const deviceWidth = Math.max(1, Math.round(css.width * dpr));
    const deviceHeight = Math.max(1, Math.round(css.height * dpr));
    canvas.width = deviceWidth;
    canvas.height = deviceHeight;

    const ctx = canvas.getContext('2d');
    const styles = getComputedStyle(rootRef.current);
    const accent = styles.getPropertyValue('--accent').trim();
    const line = styles.getPropertyValue('--line').trim();
    const panel = styles.getPropertyValue('--panel').trim();
    const centre = deviceHeight / 2;
    const v = view || fullView(total);

    ctx.fillStyle = panel;
    ctx.fillRect(0, 0, deviceWidth, deviceHeight);
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(0, centre);
    ctx.lineTo(deviceWidth, centre);
    ctx.stroke();

    const { min, max } = peaksForRange(peaks, audio.samples, v.start, v.start + v.span, deviceWidth);
    ctx.strokeStyle = accent;
    ctx.beginPath();
    for (let x = 0; x < deviceWidth; x += 1) {
      ctx.moveTo(x + 0.5, centre - max[x] * centre);
      ctx.lineTo(x + 0.5, centre - min[x] * centre);
    }
    ctx.stroke();

    ctx.strokeStyle = line;
    ctx.beginPath();
    for (let i = 1; i < audio.offsets.length; i += 1) {
      const x = xAtSample(v, audio.offsets[i], deviceWidth);
      if (x < 0 || x > deviceWidth) continue;
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, deviceHeight);
    }
    ctx.stroke();

    if (hasAnyFade(fades) && cuts && cuts.total === total) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.strokeStyle = accent;
      segments(cuts).forEach((clip, i) => {
        const fade = fades[i];
        if (!fade || (fade.inN <= 0 && fade.outN <= 0)) return;
        const x0 = xAtSample(v, clip.start, deviceWidth);
        const x1 = xAtSample(v, clip.end, deviceWidth);
        if (x1 < 0 || x0 > deviceWidth) return;
        if (fade.inN > 0) {
          const xi = xAtSample(v, clip.start + fade.inN, deviceWidth);
          ctx.beginPath();
          ctx.moveTo(x0, 0);
          ctx.lineTo(x0, deviceHeight);
          ctx.lineTo(xi, 0);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x0, deviceHeight);
          ctx.lineTo(xi, 0);
          ctx.stroke();
        }
        if (fade.outN > 0) {
          const xo = xAtSample(v, clip.end - fade.outN, deviceWidth);
          ctx.beginPath();
          ctx.moveTo(xo, 0);
          ctx.lineTo(x1, 0);
          ctx.lineTo(x1, deviceHeight);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(xo, 0);
          ctx.lineTo(x1, deviceHeight);
          ctx.stroke();
        }
      });
    }

    ctx.font = '11px monospace';
    if (cuts && cuts.total === total && cuts.markers.length > 0) {
      ctx.fillStyle = '#ff6f6f';
      ctx.strokeStyle = '#ff6f6f';
      ctx.lineWidth = 2;
      cuts.markers.forEach((marker, i) => {
        if (dragPreview && i === dragPreview.index) return;
        const x = xAtSample(v, marker, deviceWidth);
        if (x < 0 || x > deviceWidth) return;
        const selected = i === selectedMarker;
        ctx.strokeStyle = selected ? accent : '#ff6f6f';
        ctx.fillStyle = selected ? accent : '#ff6f6f';
        ctx.lineWidth = selected ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, deviceHeight);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 5, 0);
        ctx.lineTo(x + 5, 0);
        ctx.lineTo(x, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillText(String(i + 1), x + 4, 20);
      });
      ctx.lineWidth = 1;
    }

    if (dragPreview) {
      const x = xAtSample(v, dragPreview.sample, deviceWidth);
      if (x >= 0 && x <= deviceWidth) {
        ctx.strokeStyle = '#ff6f6f';
        ctx.fillStyle = '#ff6f6f';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, deviceHeight);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x - 5, 0);
        ctx.lineTo(x + 5, 0);
        ctx.lineTo(x, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillText(formatTime(dragPreview.sample, rate), x + 4, 34);
      }
    }

    if (sliceMode && hoverSample !== null) {
      const shown = snapIf(hoverSample, shiftDown);
      const x = xAtSample(v, shown, deviceWidth);
      if (x >= 0 && x <= deviceWidth) {
        ctx.strokeStyle = '#ff6f6f';
        ctx.fillStyle = '#ff6f6f';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, deviceHeight);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText(formatTime(shown, rate), x + 4, 34);
      }
    }
  }, [audio, peaks, total, width, message, view, cuts, selectedMarker, hoverSample, sliceMode, dragPreview, shiftDown, fades]);

  useEffect(() => {
    if (playStatus !== 'playing') return undefined;
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const player = playerRef.current;
      if (!player) return;
      const position = player.getPosition();
      // The playhead and the timer are painted every frame through refs: no
      // canvas redraw and no React render per frame.
      paintPlayhead(position);
      paintTime(position);
      // The React position state is a throttled copy for the transport and the
      // editor's own logic; it never drives the painted playhead.
      if (now - last >= POSITION_COMMIT_MS) {
        last = now;
        setPlayPos((prev) => (prev === position ? prev : position));
      }
      const base = viewRef.current || fullView(total);
      const next = ensureVisible(base, total, position);
      if (next !== base) {
        viewRef.current = next;
        setView(next);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playStatus, total]);

  const turnOffBlade = (event) => {
    if (!sliceMode) return;
    event.preventDefault();
    setSliceMode(false);
    setHoverSample(null);
  };

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    clipRangeRef.current = null;
    setPlayingClip(null);
    if (playStatus === 'playing') {
      player.pause();
      setPlayStatus('paused');
      paintTransport();
    } else if (player.play()) {
      setPlayStatus('playing');
      transportSentRef.current = 0;
      paintTransport();
    }
  };

  const stopPlayback = () => {
    const player = playerRef.current;
    if (!player) return;
    player.pause();
    player.seek(0);
    clipRangeRef.current = null;
    setPlayingClip(null);
    setPlayStatus('idle');
    setPlayPos(0);
    paintPlayhead(0);
    paintTime(0);
    const base = viewRef.current || fullView(total);
    const next = ensureVisible(base, total, 0);
    if (next !== base) {
      viewRef.current = next;
      setView(next);
    }
  };

  useEffect(() => {
    if (!transportRef) return undefined;
    transportRef.current = {
      toggle: togglePlay,
      stop: stopPlayback,
      seekTo: (seconds) => {
        if (!rate) return;
        goToSample(Math.round(seconds * rate));
        transportSentRef.current = Date.now();
        if (onTransportState) onTransportState({ position: seconds, total: total / rate, playing: playStatus === 'playing' });
      },
    };
    return () => { transportRef.current = null; };
  }, [transportRef, togglePlay, stopPlayback]);

  // The bottom bar reads the editor position from here, throttled to 250 ms
  // while playing (the Mixer sends the same shape the same way).
  useEffect(() => {
    if (!onTransportState) return;
    const now = Date.now();
    if (playStatus === 'playing' && now - transportSentRef.current < 250) return;
    transportSentRef.current = now;
    onTransportState({ position: rate ? playPos / rate : 0, total: rate ? total / rate : 0, playing: playStatus === 'playing' });
  }, [onTransportState, playPos, total, rate, playStatus]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || playingClip === null || playStatus !== 'playing') return;
    const row = list.querySelector('[data-clip-row="' + playingClip + '"]');
    if (!row) return;
    const listBox = list.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    let next = list.scrollTop;
    if (rowBox.top < listBox.top) next = list.scrollTop + (rowBox.top - listBox.top);
    else if (rowBox.bottom > listBox.bottom) next = list.scrollTop + (rowBox.bottom - listBox.bottom);
    if (next !== list.scrollTop) list.scrollTop = next;
  }, [playingClip, playStatus]);

  const playClip = (segment) => {
    const player = playerRef.current;
    if (!player) return;
    const active = clipRangeRef.current;
    if (active && active.index === segment.index && playStatus === 'playing') {
      player.pause();
      setPlayStatus('paused');
      return;
    }
    if (active && active.index === segment.index && playStatus === 'paused') {
      if (player.play()) setPlayStatus('playing');
      return;
    }
    if (!player.play(segment.start, segment.end, { loop: loopOnRef.current })) return;
    clipRangeRef.current = { index: segment.index, start: segment.start, end: segment.end };
    setPlayingClip(segment.index);
    setPlayStatus('playing');
    setPlayPos(segment.start);
    paintPlayhead(segment.start);
    paintTime(segment.start);
  };

  const toggleClip = (index) => {
    setSelectedClips((prev) => (prev.includes(index)
      ? prev.filter((i) => i !== index)
      : [...prev, index].sort((a, b) => a - b)));
    anchorRef.current = index;
  };

  const allClipsSelected = clipSegments.length > 0 && selectedClips.length === clipSegments.length;

  const selectedSamples = selectedClips.length > 0
    ? clipSegments.reduce((sum, segment) => (selectedClips.includes(segment.index) ? sum + (segment.end - segment.start) : sum), 0)
    : 0;

  const toggleSelectAll = () => {
    setSelectedClips(allClipsSelected ? [] : clipSegments.map((segment) => segment.index));
    anchorRef.current = null;
  };

  const beginReorder = (event, index) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
    reorderRef.current = { index, id: event.pointerId, target: index };
    setDragIndex(index);
    setDropIndex(index);
  };

  const moveReorder = (event) => {
    const drag = reorderRef.current;
    if (!drag || drag.id !== event.pointerId || !listRef.current) return;
    let closest = null;
    let best = Infinity;
    for (const row of listRef.current.querySelectorAll('.clip-row')) {
      const box = row.getBoundingClientRect();
      const distance = Math.abs(event.clientY - (box.top + box.height / 2));
      if (distance < best) {
        best = distance;
        closest = Number(row.dataset.index);
      }
    }
    if (closest !== null && closest !== drag.target) {
      drag.target = closest;
      setDropIndex(closest);
    }
  };

  const endReorder = (event) => {
    const drag = reorderRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    reorderRef.current = null;
    if (event.currentTarget.hasPointerCapture && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (drag.target !== drag.index) {
      setRowOrder(reorderIds(shownSegments.map((s) => s.index), drag.index, drag.target));
    }
    setDragIndex(null);
    setDropIndex(null);
  };

  const goToSample = (sample) => {
    if (!playerRef.current) return;
    playerRef.current.seek(sample);
    const position = livePosition();
    setPlayPos(position);
    paintPlayhead(position);
    paintTime(position);
    const base = viewRef.current || fullView(total);
    const next = ensureVisible(base, total, sample);
    if (next !== base) {
      viewRef.current = next;
      setView(next);
    }
  };

  const goToStart = () => goToSample(0);

  useEffect(() => {
    const isTyping = (target) => target && (
      target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable
    );
    const onKey = (event) => {
      if (event.key === 'Shift') {
        setShiftDown(event.type === 'keydown');
        return;
      }
      if (isTyping(event.target) || event.repeat) return;
      if (event.code === 'Space') {
        event.preventDefault();
        if (event.type === 'keydown') togglePlay();
        return;
      }
      if (event.code === 'Home') {
        event.preventDefault();
        if (event.type === 'keydown') goToStart();
        return;
      }
      if (event.code === 'Escape') {
        if (event.type === 'keydown') {
          cancelConfirm();
          setSelectedClips([]);
          setSelectedMarker(null);
        }
        return;
      }
      if ((event.code === 'Delete' || event.code === 'Backspace') && event.type === 'keydown') {
        event.preventDefault();
        deleteNearestMarker();
        return;
      }
      if ((event.key === '[' || event.key === ']') && event.type === 'keydown') {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (!cutsRef.current) return;
        const target = neighborMarker(cutsRef.current, livePosition(), event.key === ']' ? 'next' : 'prev');
        if (target === null) return;
        event.preventDefault();
        goToSample(target);
        return;
      }
      if ((event.code === 'ArrowLeft' || event.code === 'ArrowRight') && event.type === 'keydown') {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (!cutsRef.current || selectedMarker === null || selectedMarker >= cutsRef.current.markers.length) return;
        event.preventDefault();
        const stepMs = event.shiftKey ? 10 : 1;
        const direction = event.code === 'ArrowLeft' ? -stepMs : stepMs;
        const deltaSamples = msToSamples(direction, rate);
        applyCuts(nudgeMarker(cutsRef.current, selectedMarker, deltaSamples));
        return;
      }
      if (event.code === 'KeyB') {
        event.preventDefault();
        if (event.type === 'keydown') { setSliceMode((on) => !on); setHoverSample(null); }
        return;
      }
      if (event.type !== 'keydown' || !cutsRef.current) return;
      if (event.code === 'KeyM') {
        event.preventDefault();
        const at = playStatus === 'playing' ? compensateKeyPress(livePosition(), rate) : livePosition();
        applyCuts(addMarker(cutsRef.current, snapIf(at, event.shiftKey)));
      } else if (event.code === 'KeyZ' && event.ctrlKey) {
        event.preventDefault();
        applyCuts(event.shiftKey ? redo(cutsRef.current) : undo(cutsRef.current));
      } else if (event.code === 'KeyY' && event.ctrlKey) {
        event.preventDefault();
        applyCuts(redo(cutsRef.current));
      }
    };
    const onBlur = () => setShiftDown(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKey);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
    };
  }, [playStatus, playPos, rate, selectedMarker]);

  const applySpan = (targetSpan, anchorSample) => {
    const base = viewRef.current || fullView(total);
    const span = Math.min(total, Math.max(minSpan, Math.round(targetSpan)));
    const next = zoomAt(base, total, base.span / span, anchorSample);
    viewRef.current = next;
    setView(next);
  };

  const zoomBy = (factor) => {
    const base = viewRef.current || fullView(total);
    applySpan(base.span / factor, base.start + base.span / 2);
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || total === 0) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const box = wrap.getBoundingClientRect();
      const widthPx = box.width;
      if (widthPx <= 0) return;
      const base = viewRef.current || fullView(total);
      const anchorSample = sampleAtX(base, event.clientX - box.left, widthPx);
      const next = zoomAt(base, total, base.span / wheelFactor(event.deltaY), anchorSample);
      viewRef.current = next;
      requestFrame('zoom', () => setView(viewRef.current));
    };
    wrap.addEventListener('wheel', onWheel, { passive: false });
    return () => wrap.removeEventListener('wheel', onWheel, { passive: false });
  }, [total, rate, message]);

  const seekTo = (sample) => {
    const player = playerRef.current;
    if (!player) return;
    player.seek(sample);
    const position = livePosition();
    setPlayPos(position);
    paintPlayhead(position);
    paintTime(position);
  };

  const beginScrub = (event, sample) => {
    const player = playerRef.current;
    if (!player || total === 0) return;
    const wasPlaying = player.getState().status === 'playing';
    if (wasPlaying) player.pause();
    scrubRef.current = { wasPlaying, id: event.pointerId };
    setNearPlayhead(false);
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
    seekTo(sample);
  };

  const endScrub = (event) => {
    const scrub = scrubRef.current;
    if (!scrub || scrub.id !== event.pointerId) return;
    scrubRef.current = null;
    flushFrame('scrub');
    if (event.currentTarget.hasPointerCapture && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (scrub.wasPlaying && playerRef.current) playerRef.current.play();
  };

  const rulerSeek = (event) => {
    const wrap = wrapRef.current;
    const box = wrap ? wrap.getBoundingClientRect() : null;
    if (!box || box.width <= 0) return;
    const base = viewRef.current || fullView(total);
    scrubSampleRef.current = sampleAtX(base, event.clientX - box.left, box.width);
    requestFrame('scrub', () => {
      const sample = scrubSampleRef.current;
      scrubSampleRef.current = null;
      if (sample !== null) seekTo(sample);
    });
  };

  const onRulerDown = (event) => {
    event.stopPropagation();
    if (event.button !== 0 || total === 0) return;
    const wrap = wrapRef.current;
    const box = wrap ? wrap.getBoundingClientRect() : null;
    if (!box || box.width <= 0) return;
    const base = viewRef.current || fullView(total);
    beginScrub(event, sampleAtX(base, event.clientX - box.left, box.width));
  };

  const onRulerMove = (event) => {
    if (!scrubRef.current || scrubRef.current.id !== event.pointerId) return;
    event.stopPropagation();
    rulerSeek(event);
  };

  const onRulerUp = (event) => {
    event.stopPropagation();
    endScrub(event);
  };

  const onPointerDown = (event) => {
    if (event.button !== 0 || total === 0) return;
    const wrap = wrapRef.current;
    const box = wrap ? wrap.getBoundingClientRect() : null;
    const base = viewRef.current || fullView(total);
    if (box && box.width > 0 && cutsRef.current) {
      const px = event.clientX - box.left;
      const index = cutsRef.current.markers.findIndex((marker) => {
        const x = xAtSample(base, marker, box.width);
        return x >= 0 && x <= box.width && Math.abs(x - px) <= 8;
      });
      if (index !== -1) {
        const sample = cutsRef.current.markers[index];
        setSelectedMarker(index);
        markerDragRef.current = { index, sample, id: event.pointerId, x: event.clientX, moved: 0 };
        setDragPreview({ index, sample });
        setHoverSample(null);
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
    }
    if (box && box.width > 0) {
      const px = event.clientX - box.left;
      const headX = xAtSample(base, livePosition(), box.width);
      if (headX >= 0 && headX <= box.width && Math.abs(headX - px) <= 6) {
        beginScrub(event, sampleAtX(base, px, box.width));
        return;
      }
    }
    dragRef.current = { x: event.clientX, startX: event.clientX, moved: 0, id: event.pointerId };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event) => {
    const scrub = scrubRef.current;
    if (scrub && scrub.id === event.pointerId) {
      rulerSeek(event);
      return;
    }
    const markerDrag = markerDragRef.current;
    if (markerDrag && markerDrag.id === event.pointerId) {
      const wrap = wrapRef.current;
      const box = wrap ? wrap.getBoundingClientRect() : null;
      if (box && box.width > 0) {
        markerDrag.moved += Math.abs(event.clientX - markerDrag.x);
        markerDrag.x = event.clientX;
        const base = viewRef.current || fullView(total);
        markerDrag.sample = sampleAtX(base, event.clientX - box.left, box.width);
        const at = snapIf(markerDrag.sample, event.shiftKey);
        markerPreviewRef.current = { index: markerDrag.index, sample: at };
        requestFrame('marker', () => {
          const preview = markerPreviewRef.current;
          markerPreviewRef.current = null;
          if (!preview) return;
          setDragPreview(preview);
          if (cutsRef.current) setPreviewCuts(moveMarker(cutsRef.current, preview.index, preview.sample));
        });
      }
      return;
    }
    if (sliceMode && audio) {
      const wrap = wrapRef.current;
      const box = wrap ? wrap.getBoundingClientRect() : null;
      if (box && box.width > 0) {
        const base = viewRef.current || fullView(total);
        setHoverSample(sampleAtX(base, event.clientX - box.left, box.width));
      }
    }
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) {
      const wrap = wrapRef.current;
      const box = wrap ? wrap.getBoundingClientRect() : null;
      if (box && box.width > 0 && !sliceMode) {
        const base = viewRef.current || fullView(total);
        const px = event.clientX - box.left;
        const headX = xAtSample(base, livePosition(), box.width);
        const nearMarker = cutsRef.current ? cutsRef.current.markers.some((marker) => {
          const x = xAtSample(base, marker, box.width);
          return x >= 0 && x <= box.width && Math.abs(x - px) <= 8;
        }) : false;
        setNearPlayhead(!nearMarker && headX >= 0 && headX <= box.width && Math.abs(headX - px) <= 6);
      } else {
        setNearPlayhead(false);
      }
      return;
    }
    const dx = event.clientX - drag.x;
    drag.moved += Math.abs(dx);
    drag.x = event.clientX;
    const wrap = wrapRef.current;
    const widthPx = wrap ? wrap.getBoundingClientRect().width : 0;
    if (widthPx <= 0) return;
    const base = viewRef.current || fullView(total);
    const next = panByPixels(base, total, -dx, widthPx);
    viewRef.current = next;
    requestFrame('pan', () => setView(viewRef.current));
  };

  const endDrag = (event) => {
    if (scrubRef.current && scrubRef.current.id === event.pointerId) {
      endScrub(event);
      return;
    }
    const markerDrag = markerDragRef.current;
    if (markerDrag && markerDrag.id === event.pointerId) {
      const dragged = markerDrag.moved >= 4;
      markerDragRef.current = null;
      setDragPreview(null);
      setPreviewCuts(null);
      if (event.type === 'pointerup' && cutsRef.current) {
        applyCuts(moveMarker(cutsRef.current, markerDrag.index, snapIf(markerDrag.sample, event.shiftKey)));
      }
      if (dragged || event.type === 'pointercancel') setSelectedMarker(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    flushFrame('pan');
    setDragging(false);
    if (drag.moved < 4 && event.type === 'pointerup' && audio) {
      const wrap = wrapRef.current;
      const box = wrap ? wrap.getBoundingClientRect() : null;
      if (box && box.width > 0) {
        const base = viewRef.current || fullView(total);
        const sample = sampleAtX(base, event.clientX - box.left, box.width);
        if (sliceMode) {
          if (cutsRef.current) applyCuts(addMarker(cutsRef.current, snapIf(sample, event.shiftKey)));
        } else if (playerRef.current) {
          seekTo(sample);
          clipRangeRef.current = null;
          setPlayingClip(null);
        }
      }
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const fadeSample = (event) => {
    const wrap = wrapRef.current;
    const box = wrap ? wrap.getBoundingClientRect() : null;
    if (!box || box.width <= 0) return 0;
    const base = viewRef.current || fullView(total);
    return sampleAtX(base, event.clientX - box.left, box.width);
  };

  const beginFadeDrag = (event, index, which, start, end) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    fadeDragRef.current = { id: event.pointerId, index, which, start, end };
    if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveFadeDrag = (event) => {
    const drag = fadeDragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    event.stopPropagation();
    const sample = fadeSample(event);
    const value = drag.which === 'in' ? sample - drag.start : drag.end - sample;
    const next = setFade(fadesRef.current, drag.index, drag.which, value, drag.end - drag.start);
    fadesRef.current = next;
    requestFrame('fade', () => {
      setFades(fadesRef.current);
      const base = fadesRef.current[drag.index] || { inN: 0, outN: 0 };
      const samples = drag.which === 'in' ? base.inN : base.outN;
      setFadeLabel({ index: drag.index, which: drag.which, ms: Math.round((samples / rate) * 10000) / 10 });
    });
  };

  const endFadeDrag = (event) => {
    const drag = fadeDragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    event.stopPropagation();
    fadeDragRef.current = null;
    flushFrame('fade');
    setFadeLabel(null);
    if (playerRef.current) {
      playerRef.current.setFades({
        segments: dragFadeSegments || committedFadeSegments,
        fades: fadesRef.current,
      });
      fadeSyncRef.current.time = Date.now();
    }
    if (event.currentTarget.hasPointerCapture && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const resetFade = (event, index, which, start, end) => {
    event.stopPropagation();
    const next = setFade(fadesRef.current, index, which, 0, end - start);
    fadesRef.current = next;
    setFades(next);
  };

  const showAll = () => {
    const next = fullView(total);
    viewRef.current = next;
    setView(next);
  };

  const exportDisabledReason = !audio ? 'No audio loaded'
    : (!cuts ? 'Add at least one cut first' : (!clipExportDeps ? 'Export is not available' : ''));

  const exportArgs = (only) => ({
    samples: audio.samples,
    rate: audio.sampleRate,
    segments: cutsRef.current ? segments(cutsRef.current) : [],
    names: namesRef.current,
    texts: clipTextList,
    fades: toExportFades(fadesRef.current),
    format: clipExportDeps.format,
    encode: clipExportDeps.encode,
    ...(only ? { only } : {}),
  });

  const exportFailed = (ok) => {
    if (ok === false) setExportMsg('Clip export failed. See the notice and status bar for the reason.');
  };

  // SRT text for the chosen clips (all when none are chosen). Clips without
  // text are skipped; the text is already directive-stripped by clipTextList.
  const srtTextFor = (only) => {
    if (!cuts) return '';
    const list = segments(cuts);
    const chosen = only && only.length ? only : null;
    const items = [];
    for (const segment of list) {
      if (chosen && !chosen.includes(segment.index)) continue;
      const text = (clipTextList[segment.index] || '').trim();
      if (text === '') continue;
      items.push({ startSec: segment.start / rate, endSec: segment.end / rate, text });
    }
    return buildSrt(items);
  };

  const srtBase = (only) => {
    const list = cuts ? segments(cuts) : [];
    const chosen = only && only.length ? only : null;
    const first = list.find((segment) => !chosen || chosen.includes(segment.index));
    if (!first) return 'voice-clips';
    const names = clipFileNames(namesRef.current, list.length, clipExportDeps.format, clipTextList);
    return (names[first.index] || 'voice-clips').replace(/\.[^.]+$/, '');
  };

  const srtDisabledReason = !audio ? 'No audio loaded.' : (!cuts || cuts.markers.length === 0) ? 'Cut the audio first.' : '';

  const exportSrt = (only) => {
    setExportMsg('');
    if (!audio) { setExportMsg('No audio loaded.'); return; }
    if (!cuts || cuts.markers.length === 0) { setExportMsg('Cut the audio first.'); return; }
    const text = srtTextFor(only);
    if (text === '') { setExportMsg('No clip has text to write.'); return; }
    clipExportDeps.save(srtBase(only) + '.srt', 'text/srt', async () => new TextEncoder().encode(text)).then(exportFailed);
  };

  // Sentence cuts: align each chunk's spoken text to its audio, turn the
  // sentence ends into samples and add every new cut in one undo step.
  // Estimated (non-aligned) positions are never used.
  const applySentenceCuts = () => {
    setExportMsg('');
    if (!audio || !audio.samples || audio.samples.length === 0) { setExportMsg('No audio loaded.'); return; }
    const current = cuts || createCuts(total, rate);
    const offsets = audio.offsets || [];
    const indexes = audio.indexes || [];
    const gapSamples = Math.round(0.2 * rate);
    const added = [];
    let dropped = 0;
    const skippedChunks = [];
    let firstReason = '';
    for (let position = 0; position < offsets.length; position += 1) {
      const start = offsets[position];
      const end = position + 1 < offsets.length ? offsets[position + 1] : total;
      const text = spokenTexts[indexes[position]];
      if (!text) { skippedChunks.push(position); continue; }
      let alignment;
      try {
        alignment = alignTimeMap(text, findSilences(audio.samples.subarray(start, end), rate), { weightAt: (i) => charWeights(text)[i] });
      } catch (error) {
        alignment = { ok: false, reason: (error && error.message) || 'Alignment failed' };
      }
      if (!alignment || !alignment.ok || typeof alignment.indexToTime !== 'function') {
        skippedChunks.push(position);
        if (!firstReason) firstReason = (alignment && alignment.reason) || 'Alignment is not available.';
        continue;
      }
      const sentenceEnds = sentenceRanges(text).map((range) => range.end);
      const result = cutsAtSentences({ sentenceEnds, indexToTime: alignment.indexToTime, total: end - start, rate, minGapMs: 200 });
      for (const sample of result.cuts) {
        const global = start + sample;
        if (global <= 0 || global >= total) { dropped += 1; continue; }
        if (current.markers.some((marker) => Math.abs(marker - global) < gapSamples)) { dropped += 1; continue; }
        added.push(global);
      }
    }
    if (added.length === 0) {
      setExportMsg(firstReason || 'No sentence cuts to add.');
      return;
    }
    const unique = [...new Set([...current.markers, ...added])].sort((a, b) => a - b);
    const scratch = unique.reduce((state, marker) => addMarker(state, marker), createCuts(total, rate));
    const past = current.past.concat([current.markers]);
    applyCuts({ total: scratch.total, rate: scratch.rate, markers: unique, past: past.slice(-100), future: [] });
    const skipped = dropped + skippedChunks.length;
    setExportMsg('Added ' + added.length + ' cuts, skipped ' + skipped + '.' + (skippedChunks.length > 0 ? ' ' + skippedChunks.length + ' chunk(s) skipped.' : ''));
  };

  // Send the chosen clips (all when none are chosen) to the Mixer as one
  // block list. Does not close the editor.
  const sendToMixer = () => {
    if (!cuts || cuts.markers.length === 0) { setExportMsg('Cut the audio first.'); return; }
    const list = segments(cuts);
    const chosen = selectedClips.length > 0 ? selectedClips : list.map((segment) => segment.index);
    const clips = chosen.map((index) => {
      const segment = list[index];
      const fade = fades[index] || { inN: 0, outN: 0 };
      return {
        index,
        name: names[index] || '',
        startSample: segment.start,
        endSample: segment.end,
        fadeInN: fade.inN,
        fadeOutN: fade.outN,
        text: clipTextList[index] || '',
      };
    });
    if (onSendToMixer) onSendToMixer({ scopeValue, rate, clips });
  };

  const downloadClip = (index) => {
    setExportMsg('');
    const all = exportArgs();
    const name = clipFileNames(namesRef.current, all.segments.length, clipExportDeps.format, clipTextList)[index];
    const mime = clipExportDeps.format === 'wav' ? 'audio/wav' : 'audio/mpeg';
    clipExportDeps.save(name, mime, async () => {
      const { files } = await buildClipFiles({ ...all, only: [index] });
      return files.length > 0 ? files[0].bytes : new Uint8Array(0);
    }).then(exportFailed);
  };

  const pushClip = (segment) => {
    if (!audio || !audio.samples || audio.samples.length === 0) return;
    const fade = fades[segment.index] || { inN: 0, outN: 0 };
    const samples = sliceClip(audio.samples, segment.start, segment.end, fade);
    if (!samples || samples.length === 0) {
      setExportMsg('This clip has no audio.');
      return;
    }
    const error = onPushClip && onPushClip({
      name: names[segment.index] || '',
      rowNumber: segment.index + 1,
      clipId: segment.index,
      samples,
      rate: audio.sampleRate,
    });
    if (error) setExportMsg(error);
  };

  const exportZip = (only) => {
    setExportMsg('');
    clipExportDeps.save('voice-clips.zip', 'application/zip', async () => {
      const { entries, skipped } = await buildZipEntries(exportArgs(only));
      const srt = srtTextFor(only);
      if (srt) entries.push({ name: srtBase(only) + '.srt', bytes: new TextEncoder().encode(srt) });
      if (skipped.length) setExportMsg('Skipped empty clips: ' + skipped.join(', '));
      return clipExportDeps.zip(entries);
    }).then(exportFailed);
  };

  const fadeRows = cuts && cuts.markers.length >= 1
    ? clipSegments.map((segment) => {
        const i = segment.index;
        const fade = fades[i] || { inN: 0, outN: 0 };
        const x0 = xAtSample(current, segment.start, width);
        const x1 = xAtSample(current, segment.end, width);
        if (x1 < 0 || x0 > width || x1 - x0 < 28) return null;
        const xi = xAtSample(current, segment.start + fade.inN, width) + (fade.inN === 0 ? 2 : 0);
        const xo = xAtSample(current, segment.end - fade.outN, width) - (fade.outN === 0 ? 2 : 0);
        const shown = fadeLabel && fadeLabel.index === i ? fadeLabel : null;
        return {
          i,
          inHandle: xi >= 0 && xi <= width ? (
            <span
              className="clip-fade-handle"
              style={{ left: xi + 'px' }}
              title={'Drag to set the fade-in of clip ' + (i + 1)}
              onPointerDown={(event) => beginFadeDrag(event, i, 'in', segment.start, segment.end)}
              onPointerMove={moveFadeDrag}
              onPointerUp={endFadeDrag}
              onPointerCancel={endFadeDrag}
              onDoubleClick={(event) => resetFade(event, i, 'in', segment.start, segment.end)}
            />
          ) : null,
          inLabel: shown && shown.which === 'in' ? (
            <span className="clip-fade-label" style={{ left: Math.max(0, Math.min(width - 50, xi + 14)) + 'px' }}>{'in ' + shown.ms + ' ms'}</span>
          ) : null,
          outHandle: xo >= 0 && xo <= width ? (
            <span
              className="clip-fade-handle"
              style={{ left: xo + 'px' }}
              title={'Drag to set the fade-out of clip ' + (i + 1)}
              onPointerDown={(event) => beginFadeDrag(event, i, 'out', segment.start, segment.end)}
              onPointerMove={moveFadeDrag}
              onPointerUp={endFadeDrag}
              onPointerCancel={endFadeDrag}
              onDoubleClick={(event) => resetFade(event, i, 'out', segment.start, segment.end)}
            />
          ) : null,
          outLabel: shown && shown.which === 'out' ? (
            <span className="clip-fade-label" style={{ left: Math.max(0, Math.min(width - 50, xo + 14)) + 'px' }}>{'out ' + shown.ms + ' ms'}</span>
          ) : null,
        };
      }).filter(Boolean)
    : [];

  return (
    <div className="clip-editor" ref={rootRef}>
      {headSlot ? createPortal(
        <div className="studio-head-group">
          <select aria-label="Audio to edit" value={scopeValue} onChange={(event) => onScopeChange(event.target.value)}>
            {scopeOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button type="button" disabled={Boolean(exportDisabledReason) || selectedClips.length === 0} title={exportDisabledReason || (selectedClips.length === 0 ? 'Select clips in the list first' : 'Download the selected clips as one ZIP file')} onClick={() => exportZip(selectedClips)}>Download</button>
          <button type="button" disabled={Boolean(srtDisabledReason)} title={srtDisabledReason || 'Export the clips as one SRT file'} onClick={() => exportSrt(selectedClips)}>SRT</button>
          <button type="button" disabled={!audio || !cuts || cuts.markers.length === 0 || (typeof window !== 'undefined' && !window.matchMedia('(min-width: 768px)').matches)} title={!audio ? 'No audio loaded.' : (!cuts || cuts.markers.length === 0) ? 'Cut the audio first.' : (typeof window !== 'undefined' && !window.matchMedia('(min-width: 768px)').matches) ? 'Desktop only.' : 'Send the clips to the Mixer as blocks'} onClick={sendToMixer}>Send to Mixer</button>
        </div>, headSlot) : null}
      {exportMsg ? (
        <div className="clip-msg">{exportMsg}</div>
      ) : null}
      {message && message !== exportMsg ? (
        <div className="clip-msg">{message}</div>
      ) : (
        <>
          <div className="clip-time-row">
            <span className="clip-time" ref={timeRef} />
          </div>
          <div
            className={`clip-wave${dragging ? ' dragging' : ''}${sliceMode ? ' slice' : ''}${dragPreview ? ' marker-drag' : ''}${nearPlayhead ? ' near-playhead' : ''}`}
            ref={wrapRef}
            title="Wheel: zoom. Drag: scroll. Double-click: show all."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onContextMenu={turnOffBlade}
            onPointerLeave={() => { setHoverSample(null); setNearPlayhead(false); }}
            onDoubleClick={showAll}
          >
            <div
              className="clip-ruler"
              onPointerDown={onRulerDown}
              onPointerMove={onRulerMove}
              onPointerUp={onRulerUp}
              onPointerCancel={onRulerUp}
            >
              <div className="clip-playhead-handle" ref={playheadHandleRef} aria-hidden="true" />
            </div>
            {cuts && cuts.markers.length >= 1 ? (
              <div className="clip-fadelane">
                <div className="clip-fadelane-in">
                  {fadeRows.map((row) => <Fragment key={row.i}>{row.inHandle}{row.inLabel}</Fragment>)}
                </div>
                <div className="clip-fadelane-out">
                  {fadeRows.map((row) => <Fragment key={row.i}>{row.outHandle}{row.outLabel}</Fragment>)}
                </div>
              </div>
            ) : null}
            <canvas ref={canvasRef} />
            <div className="clip-playhead-line" ref={playheadLineRef} aria-hidden="true" />
          </div>
          <div className="clip-transport">
            <div className="transport-side transport-left">
              <button
                type="button"
                className={'icon-btn' + (loopOn ? ' active' : '')}
                aria-label="Loop clips"
                aria-pressed={loopOn}
                title={!audio ? 'No audio loaded' : (loopOn ? "Loop clips: ON. A clip's play button repeats between its two cuts." : "Loop clips: OFF. A clip's play button plays it once.")}
                disabled={!audio}
                onClick={() => { setLoopOn(!loopOn); if (playerRef.current) playerRef.current.setLoop(!loopOn); }}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg></button>
              <button
                type="button"
                className={'icon-btn' + (sliceMode ? ' active' : '')}
                aria-label="Blade tool"
                aria-pressed={sliceMode}
                title={!audio ? 'No audio loaded' : (sliceMode ? 'Blade tool: click the waveform to cut there (on). Right-click to turn it off.' : 'Blade tool: click the waveform to cut there (off). Shortcut: B.')}
                disabled={!audio}
                onClick={() => { setSliceMode((on) => !on); setHoverSample(null); }}
                onContextMenu={turnOffBlade}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 6v12M16 6v12M3 12h18"/></svg></button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Cut at sentences"
                title={!audio ? 'No audio loaded.' : 'Cut at sentence boundaries using the existing alignment'}
                disabled={!audio}
                onClick={applySentenceCuts}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h10M4 18h16"/></svg></button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Undo"
                title={!audio ? 'No audio loaded' : (!cuts || cuts.past.length === 0 ? 'Nothing to undo' : 'Undo (Ctrl+Z)')}
                disabled={!audio || !cuts || cuts.past.length === 0}
                onClick={() => applyCuts(undo(cutsRef.current))}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg></button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Redo"
                title={!audio ? 'No audio loaded' : (!cuts || cuts.future.length === 0 ? 'Nothing to redo' : 'Redo (Ctrl+Shift+Z)')}
                disabled={!audio || !cuts || cuts.future.length === 0}
                onClick={() => applyCuts(redo(cutsRef.current))}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/></svg></button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete cut"
                title={!audio ? 'No audio loaded' : (deleteIndex < 0 ? 'Select a cut first, or move the playhead within 0.25 s of one' : (selectedMarker !== null ? 'Delete the selected cut (Delete or Backspace)' : 'Delete the cut nearest the playhead (Delete or Backspace)'))}
                disabled={!audio || deleteIndex < 0}
                onClick={deleteNearestMarker}
              ><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
              <button type="button" className="icon-btn" aria-label="Zoom out" title={isFullView(current, total) ? 'Already showing the whole audio' : 'Zoom out'} disabled={!audio || isFullView(current, total)} onClick={() => zoomBy(1 / 1.5)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/></svg></button>
              <button type="button" className="icon-btn" aria-label="Zoom in" title={!audio ? 'No audio loaded' : (current.span <= minSpan ? 'Zoomed in to the maximum (' + formatTime(minSpan, rate) + ' visible)' : 'Zoom in')} disabled={!audio || current.span <= minSpan} onClick={() => zoomBy(1.5)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5v14"/></svg></button>
            </div>
          </div>
        </>
      )}
      <div className="clip-select-all">
        <span className="clip-select-count">Selected: {selectedClips.length}/{clipSegments.length}{selectedClips.length > 0 ? ' · ' + formatTime(selectedSamples, rate) : ''}</span>
        <span className="clip-select-label">Select all</span>
        <label className="switch" title="Select all clips">
          <input type="checkbox" checked={allClipsSelected} onChange={toggleSelectAll} aria-label="Select all clips" />
          <span className="slider" />
        </label>
      </div>
      <div className="clip-list" ref={listRef}>
        {audio && clipSegments.length > 0
          ? shownSegments.map((segment) => {
              const isPlaying = playingClip === segment.index && playStatus === 'playing';
              const isLooping = Boolean(loopState && loopState.looping && loopState.rangeStart === segment.start && loopState.rangeEnd === segment.end);
              const buttonLabel = (isPlaying ? 'Pause clip ' : 'Play clip ') + (segment.index + 1);
              const chunk = audio ? audio.offsets.reduce((last, offset, i) => (offset <= segment.start ? i : last), -1) : -1;
              const chunkId = chunk >= 0 ? audio.indexes[chunk] : -1;
              const previewText = chunkId >= 0 && spokenTexts[chunkId] ? firstSentence(spokenTexts[chunkId]) : '';
              const clipText = clipTexts ? clipTexts[segment.index] : null;
              const rowText = clipText && clipText.text ? (clipText.estimated ? '~ ' : '') + clipText.text : '';
              const rowTitle = clipText && clipText.text
                ? clipText.text + (clipText.estimated ? ' (estimated: no clear pause found at the cut)' : '')
                : '';
              const hasClipAudio = Boolean(audio && audio.samples && audio.samples.length > 0 && segment.start >= 0 && segment.end > segment.start && segment.end <= audio.samples.length);
              const pushReason = hasClipAudio ? 'Push voice to Mixer lane' : 'This clip has no audio.';
              const handleRowClick = (event) => {
                if (event.target.closest('.clip-grip, [aria-label="Clip name"], .clip-select, .clip-delete, .clip-delete-confirm, .icon-btn')) return;
                playClip(segment);
              };

              const handleRowKeyDown = (event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  playClip(segment);
                }
              };

              return (
                <div
                  className={'clip-row' + (isPlaying ? ' playing' : '') + (isLooping ? ' looping' : '') + (selectedClips.includes(segment.index) ? ' selected' : '') + (dragIndex === segment.index ? ' reordering' : '') + (dropIndex === segment.index && dragIndex !== segment.index ? ' drop-target' : '') + (confirmDelete === segment.index ? ' confirming' : '')}
                  key={segment.index}
                  data-index={segment.index}
                  data-clip-row={segment.index}
                  tabIndex={0}
                  role="button"
                  onClick={handleRowClick}
                  onKeyDown={handleRowKeyDown}
                >
                  <span
                    className="clip-grip"
                    role="button"
                    tabIndex={0}
                    aria-label={'Drag to reorder clip ' + (segment.index + 1)}
                    title="Drag to change the list order only (cuts, playback and exports keep their order)"
                    onPointerDown={(event) => beginReorder(event, segment.index)}
                    onPointerMove={moveReorder}
                    onPointerUp={endReorder}
                    onPointerCancel={endReorder}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                      event.preventDefault();
                      event.stopPropagation();
                      const ids = shownSegments.map((s) => s.index);
                      const pos = ids.indexOf(segment.index);
                      const to = ids[pos + (event.key === 'ArrowUp' ? -1 : 1)];
                      if (to !== undefined) setRowOrder(reorderIds(ids, segment.index, to));
                    }}
                  >⋮⋮</span>
                  <button
                    type="button"
                    className={'icon-btn clip-play-btn' + (isPlaying ? ' play-active' : '')}
                    aria-label={buttonLabel}
                    title={buttonLabel}
                    onClick={(e) => { e.stopPropagation(); playClip(segment); }}
                  >
                    {isPlaying
                      ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5v14M15 5v14"/></svg>
                      : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 5l11 7-11 7z"/></svg>}
                  </button>
                  <input
                    maxLength={60}
                    aria-label="Clip name"
                    placeholder={rowText || previewText || defaultClipName(segment.index)}
                    title={rowTitle || undefined}
                    value={names[segment.index] || ''}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
                        e.target.blur();
                        e.stopPropagation();
                      }
                    }}
                    onChange={(event) => {
                      const next = [...namesRef.current];
                      next[segment.index] = event.target.value;
                      namesRef.current = next;
                      setNames(next);
                    }}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={'Download clip ' + (segment.index + 1)}
                    title={exportDisabledReason || ('Download clip ' + (segment.index + 1) + ' as ' + rowFileNames[segment.index])}
                    disabled={Boolean(exportDisabledReason)}
                    onClick={(e) => { e.stopPropagation(); downloadClip(segment.index); }}
                  ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7v8M8.5 11.5L12 15l3.5-3.5" /></svg></button>
                  <button
                    type="button"
                    className="icon-btn clip-push-btn"
                    aria-label="Push voice to Mixer lane"
                    title={pushReason}
                    disabled={!hasClipAudio}
                    onClick={(event) => { event.stopPropagation(); pushClip(segment); }}
                  ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h10M14 9l3 3-3 3"/><path d="M17 5v14"/></svg></button>
                  <span>{formatTime(segment.start, rate)} - {formatTime(segment.end, rate)}</span>
                  <span>{((segment.end - segment.start) / rate).toFixed(3)} s{segment.end - segment.start < msToSamples(SHORT_CLIP_MS, rate) ? <span className="clip-short" title="Shorter than 100 ms: probably a double key press.">short</span> : null}</span>
                  <button
                    type="button"
                    className={'clip-select' + (selectedClips.includes(segment.index) ? ' selected' : '')}
                    aria-label={'Select clip ' + (segment.index + 1)}
                    aria-pressed={selectedClips.includes(segment.index)}
                    title={selectedClips.includes(segment.index) ? 'Deselect clip ' + (segment.index + 1) : 'Select clip ' + (segment.index + 1)}
                    onClick={(event) => { event.stopPropagation(); toggleClip(segment.index); }}
                  >{selectedClips.includes(segment.index) ? <span className="clip-select-dot" /> : null}</button>
                  {confirmDelete === segment.index ? (
                    <span className="clip-delete-confirm" data-clip-confirm="">
                      <button
                        type="button"
                        className="icon-btn clip-confirm-btn"
                        aria-label={'Confirm remove clip ' + (segment.index + 1)}
                        title={'Remove clip ' + (segment.index + 1)}
                        onClick={() => removeClipCut(segment.index)}
                      ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg></button>
                      <button
                        type="button"
                        className="icon-btn clip-confirm-btn"
                        aria-label={'Keep clip ' + (segment.index + 1)}
                        title={'Keep clip ' + (segment.index + 1)}
                        onClick={cancelConfirm}
                      ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="icon-btn clip-delete"
                      aria-label={'Remove clip ' + (segment.index + 1)}
                      title={clipSegments.length === 1 ? 'Only one clip: no cuts to remove' : "Remove this clip's cut (its audio joins the " + (segment.index === 0 ? 'next' : 'previous') + ' clip)'}
                      disabled={clipSegments.length === 1}
                      onClick={() => startConfirm(segment.index)}
                    ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
                  )}
                  {!hasClipAudio ? <span className="clip-push-reason" style={{ fontSize: 11, color: 'var(--muted)' }}>{pushReason}</span> : null}
                </div>
              );
            })
          : audio ? <div>No cuts yet: use M, the blade tool (B), or typed times.</div> : null}
      </div>
      <div className="clip-now">
        {clipTexts && nowClip ? (
          <>
            <div>{'Clip ' + (nowClipIndex + 1) + ' of ' + clipList.length + ' - chunk ' + nowClipChunkNo + ' - ' + rateLabel}</div>
            {nowClipText && nowClipText.text ? (
              <div title={nowClipText.text + (nowClipText.estimated ? ' (estimated: no clear pause found at the cut)' : '')}>
                {(nowClipText.estimated ? '~ ' : '') + nowClipText.text}
              </div>
            ) : null}
          </>
        ) : audio && nowIndex >= 0 ? (
          <>
            <div>{'Chunk ' + (audio.indexes[nowIndex] + 1) + ' of ' + audio.offsets.length + ' - ' + rateLabel}</div>
            {nowText ? <div>{nowText}</div> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
