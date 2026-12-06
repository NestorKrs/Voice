import { useEffect, useRef, useState } from 'react';
import { loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';
import { buildPeaks, peaksForRange } from './waveformPeaks.js';
import { fullView } from './clipView.js';
import { DEFAULT_PARAMS, normalizeParams, clampStartSec, parseOffsetTime, buildMixPlan } from './mixPlan.js';
import { createMixEngine } from './mixEngine.js';

export default function MixerPanel({ scopeOptions, loadVoice, logEvent, reading }) {
  const [scope, setScope] = useState(scopeOptions[0]?.value || '');
  const [voiceText, setVoiceText] = useState('');
  const [musicText, setMusicText] = useState('');
  const [status, setStatus] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voiceInfo, setVoiceInfo] = useState(null);
  const [musicInfo, setMusicInfo] = useState(null);
  const [redraw, setRedraw] = useState(0);
  const [params, setParams] = useState(() => normalizeParams(DEFAULT_PARAMS));
  const [offsetText, setOffsetText] = useState('0');
  const [offsetError, setOffsetError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const voiceRef = useRef(null);
  const musicRef = useRef(null);
  const fileRef = useRef(null);
  const rootRef = useRef(null);
  const voiceCanvasRef = useRef(null);
  const musicCanvasRef = useRef(null);
  const rulerCanvasRef = useRef(null);
  const timelineRef = useRef(null);
  const autoScopeRef = useRef(null);
  const engineRef = useRef(null);

  const showStatus = (message, isError) => {
    setStatus(message);
    setStatusError(isError);
  };

  const loadVoiceInto = async (scopeId) => {
    setBusy(true);
    showStatus('Loading voice...', false);
    try {
      const v = await loadVoice(scopeId);
      voiceRef.current = v;
      setVoiceText('Voice: ' + formatTime(v.samples.length, v.rate));
      setVoiceInfo({ peaks: buildPeaks(v.samples), samples: v.samples, total: v.samples.length, rate: v.rate });
      showStatus('', false);
    } catch (e) {
      voiceRef.current = null;
      setVoiceText('');
      setVoiceInfo(null);
      showStatus(e.message, true);
      logEvent('Mixer voice failed: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  const onScopeChange = (value) => {
    setScope(value);
    loadVoiceInto(value);
  };

  const onMusicChosen = async (file) => {
    if (!file) return;
    const reason = musicFileRejection(file.name, file.size);
    if (reason) {
      musicRef.current = null;
      setMusicText('');
      setMusicInfo(null);
      showStatus(reason, true);
      logEvent('Mixer music rejected: ' + reason);
      return;
    }
    if (!voiceRef.current) {
      const wait = 'Load a voice first.';
      setMusicText('');
      setMusicInfo(null);
      showStatus(wait, true);
      logEvent('Mixer music rejected: ' + wait);
      return;
    }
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
      musicRef.current = music;
      setMusicText('Music: ' + music.name + ', ' + formatTime(music.channels[0].length, music.sampleRate));
      setMusicInfo({ peaks: buildPeaks(music.channels[0]), samples: music.channels[0], total: music.channels[0].length, rate: music.sampleRate });
      showStatus('', false);
      logEvent('Mixer music loaded: ' + music.name);
    } catch (e) {
      musicRef.current = null;
      setMusicText('');
      setMusicInfo(null);
      showStatus(e.message, true);
      logEvent('Mixer music failed: ' + e.message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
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
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer load failed: ' + e.message);
    }
    setPlaying(false);
    setPosition(0);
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

  // Draw both lanes like ClipEditor draws its waveform canvas.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const styles = getComputedStyle(root);
    const accent = styles.getPropertyValue('--accent').trim();
    const line = styles.getPropertyValue('--line').trim();
    const panel = styles.getPropertyValue('--panel').trim();
    const dpr = window.devicePixelRatio || 1;

    const draw = (canvas, info, viewStart, viewSpan) => {
      if (!canvas || !info) return;
      const css = canvas.getBoundingClientRect();
      const deviceWidth = Math.max(1, Math.round(css.width * dpr));
      const deviceHeight = Math.max(1, Math.round(css.height * dpr));
      canvas.width = deviceWidth;
      canvas.height = deviceHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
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
      for (let x = 0; x < deviceWidth; x += 1) {
        ctx.moveTo(x + 0.5, centre - max[x] * centre);
        ctx.lineTo(x + 0.5, centre - min[x] * centre);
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
        ctx.fillStyle = line;
        ctx.strokeStyle = line;
        ctx.font = '11px monospace';
        const pxPerSec = deviceWidth / durationSec;
        const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300];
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
  }, [voiceInfo, musicInfo, redraw]);

  const durationSec = voiceInfo ? voiceInfo.total / voiceInfo.rate : 0;

  const applyOffset = (seconds) => {
    const clamped = clampStartSec(seconds, durationSec, musicInfo ? musicInfo.total / musicInfo.rate : 0);
    setParams((prev) => normalizeParams({ ...prev, musicStartSec: clamped }));
    setOffsetText(String(clamped));
    setOffsetError('');
  };

  const onOffsetTyped = (text) => {
    setOffsetText(text);
    const parsed = parseOffsetTime(text);
    if (!parsed.ok) {
      setOffsetError(parsed.reason);
      return;
    }
    applyOffset(parsed.seconds);
  };

  const onMusicDrag = (event) => {
    if (!musicInfo) return;
    const timeline = timelineRef.current;
    if (!timeline) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    const seconds = (x / rect.width) * durationSec;
    applyOffset(seconds);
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

  return (
    <div className="mixer-panel" ref={rootRef}>
      <div className="mixer-bar">
        <select className="editor-scope-select" aria-label="Voice source" value={scope} disabled={busy || reading} onChange={(e) => onScopeChange(e.target.value)}>
          {scopeOptions.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
        {voiceText ? <span className="mixer-bar-text">{voiceText}</span> : null}
        <button type="button" className="btn-secondary" disabled={!voiceInfo || busy} title={!voiceInfo ? 'Load a voice first.' : busy ? 'Loading voice...' : ''} onClick={() => fileRef.current?.click()}>Choose music file</button>
        <button type="button" className="btn-secondary" disabled={!musicRef.current} title={musicRef.current ? '' : 'No music loaded.'} onClick={() => { musicRef.current = null; setMusicText(''); setMusicInfo(null); }}>Remove</button>
        <input ref={fileRef} type="file" accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => onMusicChosen(e.target.files && e.target.files[0])} />
        {musicText ? <span className="mixer-bar-text">{musicText}</span> : null}
      </div>
      <div className="mixer-timeline" ref={timelineRef}>
        <div className="mixer-lanes-wrap">
          <div className="mixer-ruler" onClick={seekAt}>
            <canvas className="mixer-ruler-canvas" ref={rulerCanvasRef} />
            {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
          </div>
          <div className="mixer-lanes">
            <div className="mixer-track">
              <div className="mixer-lane" onClick={seekAt}>
                <canvas className="mixer-lane-canvas" ref={voiceCanvasRef} />
                {voiceInfo ? null : <div className="mixer-lane-empty">No voice loaded.</div>}
                {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
              </div>
              <div className="mixer-track-controls">
                <span className="mixer-track-name">VOICE</span>
                <label className="switch" title="Mute the voice">
                  <input type={'checkbox'} checked={params.voiceGain === 0} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, voiceGain: e.target.checked ? 0 : 1 }))} aria-label="Mute the voice" />
                  <span className="slider" />
                </label>
                <div className="pill-slider mixer-volume" style={{ '--val': params.voiceGain / 2 }}>
                  <input type="range" min="0" max="2" step="0.01" value={params.voiceGain} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, voiceGain: Number(e.target.value) }))} aria-label="Voice volume" />
                  <span className="slider-bubble">{pct(params.voiceGain)}</span>
                </div>
              </div>
            </div>
            <div className="mixer-track">
              <div className="mixer-lane mixer-lane-music" onClick={onMusicDrag}>
                <canvas className="mixer-lane-canvas" ref={musicCanvasRef} />
                {musicInfo ? null : <div className="mixer-lane-empty">Choose a music file.</div>}
                {voiceInfo ? <div className="mixer-playhead" style={{ left: (durationSec > 0 ? Math.min(1, Math.max(0, position / durationSec)) : 0) * 100 + '%' }} aria-hidden="true" /> : null}
              </div>
              <div className="mixer-track-controls">
                <span className="mixer-track-name">MUSIC</span>
                <label className="switch" title="Mute the music">
                  <input type={'checkbox'} checked={params.musicGain === 0} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, musicGain: e.target.checked ? 0 : 0.5 }))} aria-label="Mute the music" />
                  <span className="slider" />
                </label>
                <div className="pill-slider mixer-volume" style={{ '--val': params.musicGain / 2 }}>
                  <input type="range" min="0" max="2" step="0.01" value={params.musicGain} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, musicGain: Number(e.target.value) }))} aria-label="Music volume" />
                  <span className="slider-bubble">{pct(params.musicGain)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mixer-mix-row">
        <span className="mixer-mix-label">Duck</span>
        <label className="switch" title="Duck the music under the voice">
          <input type={'checkbox'} checked={params.duck} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, duck: e.target.checked }))} aria-label="Duck" />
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
        <span className="mixer-mix-label">Offset (seconds)</span>
        <input className="mixer-num" type="text" value={offsetText} onChange={(e) => onOffsetTyped(e.target.value)} aria-label="Offset seconds" />
        {offsetError ? <span className="mixer-offset-error">{offsetError}</span> : null}
      </div>
      <div className="mixer-message" role="status">
        <div className={'mixer-status' + (statusError ? ' mixer-status-error' : '')}>{status}</div>
      </div>
      <div className="mixer-transport">
        <div className="transport-side transport-left">
          <button type="button" className="player-control player-stop" disabled={!playing && position === 0} title="Stop" aria-label="Stop" onClick={onStop}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 6h12v12H6z"/></svg></button>
          <button type="button" className={'player-control play-primary' + (playing ? ' play-active' : '')} disabled={!voiceInfo} title={voiceInfo ? (playing ? 'Pause' : 'Play') : 'Load a voice first.'} aria-label={playing ? 'Pause' : 'Play'} onClick={onPlayPause}>
            {playing
              ? <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
              : <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
          </button>
        </div>
        <div className="mixer-readout">{formatTime(Math.round(position * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)} / {voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000'}</div>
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