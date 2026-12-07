import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS, MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';
import { buildPeaks, peaksForRange } from './waveformPeaks.js';
import { fullView } from './clipView.js';
import { DEFAULT_PARAMS, normalizeParams, clampStartSec, buildMixPlan } from './mixPlan.js';
import { createMixEngine } from './mixEngine.js';

const DRAG_THRESHOLD_PX = 4;
const DRAG_COMMIT_MS = 100;
const OFFSET_LIMIT_SEC = 60;

const clampOffset = (seconds) => Math.min(OFFSET_LIMIT_SEC, Math.max(-OFFSET_LIMIT_SEC, Math.round(seconds * 100) / 100));

const signedOffsetText = (seconds) => (seconds > 0 ? '+' : '') + seconds.toFixed(2) + ' s';

export default function MixerPanel({ scopeOptions, loadVoice, logEvent, controlRef, onTransport, volume = 1, headSlot = null }) {
  const [scope, setScope] = useState(scopeOptions[0]?.value || '');
  const [voiceText, setVoiceText] = useState('');
  const [dragOffset, setDragOffset] = useState(null);
  const [musicWarning, setMusicWarning] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voiceInfo, setVoiceInfo] = useState(null);
  const [musicInfo, setMusicInfo] = useState(null);
  const [redraw, setRedraw] = useState(0);
  const [params, setParams] = useState(() => normalizeParams(DEFAULT_PARAMS));
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [dropActive, setDropActive] = useState(false);
  const dragDepthRef = useRef(0);
  const voiceRef = useRef(null);
  const musicRef = useRef(null);
  const musicFileRef = useRef(null);
  const fileRef = useRef(null);
  const rootRef = useRef(null);
  const voiceCanvasRef = useRef(null);
  const musicCanvasRef = useRef(null);
  const rulerCanvasRef = useRef(null);
  const timelineRef = useRef(null);
  const autoScopeRef = useRef(null);
  const voiceRequestRef = useRef(0);
  const musicRequestRef = useRef(0);
  const lastGoodScopeRef = useRef('');
  const pendingSeekRef = useRef(0);
  const engineRef = useRef(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const onTransportRef = useRef(onTransport);
  onTransportRef.current = onTransport;
  const lastSentRef = useRef(0);
  const dragRef = useRef(null);

  const showStatus = (message, isError) => {
    setStatus(message);
    setStatusError(isError);
  };

  const loadVoiceInto = async (scopeId) => {
    const request = ++voiceRequestRef.current;
    setBusy(true);
    setVoiceText('Loading voice...');
    showStatus('Loading voice...', false);
    try {
      const v = await loadVoice(scopeId);
      if (request !== voiceRequestRef.current) return;
      voiceRef.current = v;
      lastGoodScopeRef.current = scopeId;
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
          setMusicWarning('');
        } catch (e) {
          if (request !== voiceRequestRef.current) return;
          music = null;
          musicRef.current = null;
          setMusicWarning('Music could not be used with this voice: ' + e.message);
          logEvent('Mixer music failed: ' + e.message);
        }
      }
      if (music && v.samples.length / v.rate <= (music.seconds || 0) + (music.offsetIntoMusicSec || 0)) {
        setMusicWarning('Music starts after the end of this voice (offset '
          + (music.offsetIntoMusicSec || 0).toFixed(1) + ' s, voice '
          + (v.samples.length / v.rate).toFixed(1) + ' s).');
      }
      pendingSeekRef.current = 0;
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
    pendingSeekRef.current = wasPlaying ? position : 0;
    setMusicWarning('');
    setMusicInfo(null);
    applyOffset(0);
    showStatus('', false);
    logEvent('Mixer music removed');
  };

  const onMusicChosen = (file) => {
    applyMusicFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const isFileDrag = (event) => Array.from(event.dataTransfer.types || []).includes('Files');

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

  const onDrop = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setDropActive(false);
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      const warning = 'Drop one music file at a time.';
      setMusicWarning(warning);
      showStatus(warning, true);
      logEvent('Mixer music rejected: ' + warning);
      return;
    }
    if (files.length === 1) applyMusicFile(files[0]);
  };

  // Open: select the first scope and load it, once. scopeOptions can be empty on
  // the first render (no chunk ready yet), so re-check on every change until it fills.
  useEffect(() => {
    if (autoScopeRef.current !== null) return undefined;
    const first = scopeOptions[0]?.value || '';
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
        setPlaying(false);
        setPosition(created.getPosition());
      });
    }
    try {
      engine.load({
        voice: voiceRef.current ? voiceRef.current.samples : new Float32Array(0),
        music: musicRef.current,
        rate: voiceInfo.rate,
      });
      const resumeAt = pendingSeekRef.current;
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

  // One params state drives the plan on every change.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !voiceInfo) return;
    const plan = buildMixPlan({
      voiceLength: voiceInfo.total,
      musicLength: musicInfo ? musicInfo.total : 0,
      rate: voiceInfo.rate,
      params,
      duck: null,
    });
    try {
      engine.setPlan(plan);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer plan failed: ' + e.message);
    }
  }, [params, voiceInfo, musicInfo]);

  // Playhead and readout follow getPosition on a requestAnimationFrame loop.
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = -1;
    const tick = () => {
      const engine = engineRef.current;
      if (!engine) return;
      const at = engine.getPosition();
      if (at !== last) {
        last = at;
        setPosition(at);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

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

  const durationSec = voiceInfo ? voiceInfo.total / voiceInfo.rate : 0;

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
      const { min, max } = peaksForRange(info.peaks, info.samples, viewStart, viewStart + viewSpan, deviceWidth);
      ctx.strokeStyle = accent;
      ctx.beginPath();
      const shift = info === musicInfo ? Math.round((params.musicStartSec / (durationSec || 1)) * deviceWidth) : 0;
      for (let x = 0; x < deviceWidth; x += 1) {
        const source = x - shift;
        if (source < 0 || source >= deviceWidth) continue;
        ctx.moveTo(x + 0.5, centre - max[source] * centre);
        ctx.lineTo(x + 0.5, centre - min[source] * centre);
      }
      ctx.stroke();
    };

    const view = fullView(voiceInfo ? voiceInfo.total : 0);
    draw(voiceCanvasRef.current, voiceInfo, view.start, view.span);
    draw(musicCanvasRef.current, musicInfo, 0, musicInfo ? musicInfo.total : 0);

    // Ruler: ticks and m:ss labels across the lane width, like the editor ruler.
    const ruler = rulerCanvasRef.current;
    if (ruler && voiceInfo && durationSec > 0) {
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
        const pxPerSec = deviceWidth / durationSec;
        const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
        let step = steps[steps.length - 1];
        for (const s of steps) {
          if (s * pxPerSec >= 48) { step = s; break; }
        }
        for (let t = 0; t <= durationSec; t += step) {
          const x = Math.round(t * pxPerSec) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, deviceHeight - 6);
          ctx.lineTo(x, deviceHeight);
          ctx.stroke();
          ctx.fillText(formatTime(Math.round(t * voiceInfo.rate), voiceInfo.rate).slice(0, -4), x + 3, deviceHeight - 8);
        }
      }
    }
  }, [voiceInfo, musicInfo, redraw, params.musicStartSec, durationSec]);

  const applyOffset = (seconds) => {
    const clamped = clampStartSec(seconds, durationSec, musicInfo ? musicInfo.total / musicInfo.rate : 0);
    setParams((prev) => normalizeParams({ ...prev, musicStartSec: clamped }));
  };

  const onMusicSeek = (event) => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    const at = (x / rect.width) * durationSec;
    try {
      engineRef.current?.seek(at);
      setPosition(at);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer seek failed: ' + e.message);
    }
  };

  const onMusicPointerDown = (event) => {
    if (!musicInfo || event.button !== 0) return;
    const box = event.currentTarget;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      base: params.musicStartSec,
      width: rect.width,
      moved: false,
      lastCommit: 0,
    };
  };

  const onMusicPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    setDragOffset(clampOffset(drag.base + (dx / drag.width) * durationSec));
    const now = Date.now();
    if (now - drag.lastCommit >= DRAG_COMMIT_MS) {
      drag.lastCommit = now;
      applyOffset(drag.base + (dx / drag.width) * durationSec);
    }
  };

  const onMusicPointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragOffset(null);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) {
      onMusicSeek(event);
      return;
    }
    const dx = event.clientX - drag.startX;
    applyOffset(drag.base + (dx / drag.width) * durationSec);
  };

  const onMusicDoubleClick = () => {
    if (dragRef.current) return;
    applyOffset(0);
  };

  const seekAt = (event) => {
    const engine = engineRef.current;
    if (!engine || durationSec <= 0) return;
    const timeline = timelineRef.current;
    if (!timeline) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    const at = (x / rect.width) * durationSec;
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
      } else if (engine.play()) {
        setPlaying(true);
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
  const musicHint = 'Choose or drop a music file (' + MUSIC_EXTENSIONS.join(', ')
    + '; up to ' + Math.round(MAX_MUSIC_BYTES / (1024 * 1024)) + ' MB and '
    + formatTime(MAX_MUSIC_SECONDS * 1000, 1000).slice(0, -4) + ')';

  return (
    <div className="mixer-panel" ref={rootRef} onDragEnter={onDragEnter} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      {headSlot ? createPortal(
        <>
          {musicInfo ? <span className="mixer-head-name"><span className="mixer-music-title" title={musicInfo.name}>{musicInfo.name}</span><span className="mixer-music-duration">, {formatTime(musicInfo.total, musicInfo.rate)}</span></span> : null}
          <span className="mixer-head-group">
            <select className="editor-scope-select" aria-label="Voice source" value={scope} disabled={scopeOptions.length <= 1} title={scopeOptions.length <= 1 ? 'Only one voice source is available.' : ''} onChange={(e) => onScopeChange(e.target.value)}>
              {scopeOptions.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
            <button type="button" className="btn-secondary" disabled={!voiceInfo} title={!voiceInfo ? (busy ? 'Loading voice...' : 'Load a voice first.') : ''} onClick={() => fileRef.current?.click()}>Choose File</button>
          </span>
        </>, headSlot) : null}
      <input ref={fileRef} type="file" accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => onMusicChosen(e.target.files && e.target.files[0])} />
      <div className="clip-time-row">
        <span className="clip-time">{formatTime(Math.round(position * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)} / {voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000'}</span>
      </div>
      <div className="mixer-timeline" ref={timelineRef}>
        <div className="mixer-lanes-wrap">
          <div className="mixer-ruler" onClick={seekAt}>
            <canvas className="mixer-ruler-canvas" ref={rulerCanvasRef} />
            {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
          </div>
          <div className="mixer-lanes">
            <div className={'mixer-track' + (params.voiceGain === 0 ? ' mixer-track-muted' : '')}>
              <div className="mixer-lane" onClick={seekAt}>
                <canvas className="mixer-lane-canvas" ref={voiceCanvasRef} />
                {voiceInfo ? null : <div className="mixer-lane-empty">No voice loaded.</div>}
                {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
              </div>
              <div className="mixer-track-controls">
                <span className="mixer-track-name">VOICE</span>
                <button
                  type="button"
                  className={'icon-btn' + (params.voiceGain === 0 ? ' play-active' : '')}
                  aria-label={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}
                  aria-pressed={params.voiceGain === 0}
                  title={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}
                  onClick={() => setParams((prev) => normalizeParams({ ...prev, voiceGain: prev.voiceGain === 0 ? 1 : 0 }))}
                >{params.voiceGain === 0 ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                <div className="pill-slider mixer-volume" style={{ '--val': params.voiceGain / 2 }}>
                  <input type="range" min="0" max="2" step="0.01" value={params.voiceGain} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, voiceGain: Number(e.target.value) }))} aria-label="Voice volume" />
                  <span className="slider-bubble">{pct(params.voiceGain)}</span>
                </div>
                {voiceText ? <span className="mixer-voice-length" title="Voice length">{voiceText}</span> : null}
              </div>
            </div>
            <div className={'mixer-track' + (params.musicGain === 0 ? ' mixer-track-muted' : '')}>
              <div
                className={'mixer-lane mixer-lane-music' + (dropActive ? ' mixer-drop-active' : '') + (musicInfo ? ' mixer-lane-draggable' : '') + (dragOffset !== null ? ' mixer-lane-dragging' : '')}
                title="Drag to move the music: right starts it later, left starts it earlier. Double-click to reset."
                onPointerDown={onMusicPointerDown}
                onPointerMove={onMusicPointerMove}
                onPointerUp={onMusicPointerUp}
                onDoubleClick={onMusicDoubleClick}
              >
                <canvas className="mixer-lane-canvas" ref={musicCanvasRef} />
                {musicInfo ? null : <div className="mixer-lane-empty">{musicHint}</div>}
                {dragOffset !== null ? <span className="mixer-offset-readout">{signedOffsetText(dragOffset)}</span> : null}
                {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
              </div>
              <div className="mixer-track-controls">
                <span className="mixer-track-name">MUSIC</span>
                <button
                  type="button"
                  className={'icon-btn' + (params.musicGain === 0 ? ' play-active' : '')}
                  aria-label={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}
                  aria-pressed={params.musicGain === 0}
                  title={params.musicGain === 0 ? 'Unmute music' : 'Mute music'}
                  onClick={() => setParams((prev) => normalizeParams({ ...prev, musicGain: prev.musicGain === 0 ? 0.5 : 0 }))}
                >{params.musicGain === 0 ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg> : <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>}</button>
                <div className="pill-slider mixer-volume" style={{ '--val': params.musicGain / 2 }}>
                  <input type="range" min="0" max="2" step="0.01" value={params.musicGain} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, musicGain: Number(e.target.value) }))} aria-label="Music volume" />
                  <span className="slider-bubble">{pct(params.musicGain)}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn mixer-remove"
                  aria-label="Remove music"
                  title={musicInfo ? 'Remove music' : 'No music loaded.'}
                  disabled={!musicInfo}
                  onClick={removeMusic}
                ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
              </div>
              {musicWarning ? <div className="mixer-warning" role="alert">{musicWarning}</div> : null}
            </div>
          </div>
        </div>
      </div>
      <div className="mixer-mix-row">
        <span className="mixer-mix-label">Duck</span>
        <label className="switch" title={params.duck ? 'Not available in the live preview yet.' : 'Duck the music under the voice'}>
          <input type={'checkbox'} checked={params.duck} disabled={params.duck} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, duck: e.target.checked }))} aria-label="Duck" />
          <span className="slider" />
        </label>
        <span className="mixer-mix-label">Loop</span>
        <label className="switch" title="Loop the music">
          <input type={'checkbox'} checked={params.loop} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, loop: e.target.checked }))} aria-label="Loop" />
          <span className="slider" />
        </label>
        <span className="mixer-mix-label">Fade in (seconds)</span>
        <input className="mixer-num" type="number" min="0" max="30" step="0.1" value={params.fadeInSec} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, fadeInSec: Number(e.target.value) }))} aria-label="Fade in seconds" />
        <span className="mixer-mix-label">Fade out (seconds)</span>
        <input className="mixer-num" type="number" min="0" max="30" step="0.1" value={params.fadeOutSec} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, fadeOutSec: Number(e.target.value) }))} aria-label="Fade out seconds" />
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