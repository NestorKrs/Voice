import { useState, useEffect, useRef, useMemo, useCallback, memo, useSyncExternalStore } from 'react';
import { APP_VERSION } from './version.js';
import { loadSettings, saveSettings, loadText, saveText, hasKey, saveKey, clearKey, clearKeyOutcome } from './settingsStore.js';
import { computeStats } from './textStats.js';
import { chunkText, cleanText } from './textPipeline.js';
import { selectionReadState } from './selectionSpeech.js';
import { findMatches, nextIndex } from './textFind.js';
import { scrollTextareaToIndex } from './textScroll.js';
import { chunkStartInText } from './chunkOffset.js';
import { highlightRange, charWeights, charAtFraction, trimRange } from './highlight.js';
import { findSilences } from './silenceMap.js';
import { alignTimeMap } from './alignMap.js';
import { extractPauses, hasPauses } from './pauseMarkers.js';
import { applyPauses, mapPausesToSpoken } from './pauseApply.js';
import { createScheduler } from './scheduler.js';
import { stripWithMap, stripDirectives } from './directives.js';
import { createServices } from './wiring.js';
import { createPlayerEngine } from './playerEngine.js';
import { createProgressStore } from './progressStore.js';
import { newlyReady, readyFlags, playheadToSend } from './followPlayback.js';
import { readyRun, editorScopeOptions } from './editorScopes.js';
import { RATES, activeRowIndex } from './playerCore.js';
import { allProviders, loadCustomProviders, getProvider, providerLabel, directiveSupport, voiceLabel } from './providers.js';
import { parseSlashInput, moveHighlight, slashGroupNames, slashEntries, slashContext } from './slashMenu.js';
import { insertAt } from './directives.js';
import { PCM_DEFAULT_RATE, PCM_DEFAULT_CHANNELS, audioMime } from './audioFormat.js';
import { chunkFileName, audioKind, convertChunk, encodeWav } from './chunkDownload.js';
import { createMp3Encoder, encodeMp3, pcmToInt16Channels, floatToInt16 } from './mp3Encoder.js';
import { createZip, zipChunks } from './zipStore.js';
import { stripId3, wavHeader, wavParts, joinMode, sameAs } from './joinAudio.js';
import { DEFAULT_ORDER, movePanel, stepPanel, loadOrder, saveOrder } from './panelLayout.js';
import { DEFAULT_WIDTHS, clampWidths, usableWidth, resizeFromHandle, columnsTemplate, loadWidths, saveWidths } from './panelWidths.js';
import { textFileRejection } from './fileTypes.js';
import { groupsFor } from './shortcuts.js';
import { nudgeTarget } from './seekNudge.js';
import ClipEditor from './ClipEditor.jsx';
import { ChunkRow } from './chunkRow.jsx';
import LibraryPanel from './LibraryPanel.jsx';
import MixerPanel from './MixerPanel.jsx';
import { MixerErrorBoundary } from './MixerErrorBoundary.jsx';
import { audioKeyFrom } from './clipMarkerStore.js';
import { loadEditorAudio } from './clipEditorLoad.js';
import { MAX_MIX_VOICE_SECONDS } from './mixPlan.js';
import { mixerClipLabel } from './mixerClipLabel.js';
import { toMono } from './waveformPeaks.js';
import { createProjectStore } from './projectStore.js';
import { createMixStore } from './mixStore.js';
import { makeRecord, projectId, upsertRecord, touchRecord, removeRecord, formatDate } from './projectHistory.js';
import { normalizeLibraryPrefs, libraryRoot, withLibraryRoot } from './libraryModel.js';

const storage = typeof localStorage !== 'undefined' ? localStorage : null;
const services = storage ? createServices({ storage }) : null;

const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

function formatClock(seconds) {
  const secs = Math.max(0, Math.floor(seconds || 0));
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
}

// Top-right corner of the textarea selection: the end of the first selected
// line (the newline when the selection wraps, otherwise the selection end).
function selectionTopRight(ta) {
  const s = ta.selectionStart;
  const t = ta.selectionEnd;
  const start = Math.min(s, t);
  const end = Math.max(s, t);
  if (start === end) return null;
  const text = ta.value;
  const nl = text.indexOf('\n', start);
  const idx = nl !== -1 && nl < end ? nl : end;
  const css = getComputedStyle(ta);
  const div = document.createElement('div');
  const props = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'textIndent', 'tabSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing'];
  for (const p of props) div.style[p] = css[p];
  div.style.position = 'absolute';
  div.style.visibility = 'hidden';
  div.style.top = '-99999px';
  div.style.left = '-99999px';
  div.style.width = ta.clientWidth + 'px';
  div.style.whiteSpace = 'pre-wrap';
  div.style.wordWrap = 'break-word';
  div.style.overflowWrap = 'break-word';
  div.textContent = text.slice(0, idx);
  const span = document.createElement('span');
  span.textContent = '.';
  div.appendChild(span);
  document.body.appendChild(div);
  let x = 0;
  let y = 0;
  try {
    x = span.offsetLeft;
    y = span.offsetTop;
  } finally {
    div.remove();
  }
  const rect = ta.getBoundingClientRect();
  return {
    x: rect.left + (parseFloat(css.borderLeftWidth) || 0) + (parseFloat(css.paddingLeft) || 0) + x,
    y: rect.top + (parseFloat(css.borderTopWidth) || 0) + (parseFloat(css.paddingTop) || 0) + y,
  };
}

// The seek bar and its elapsed label subscribe to the progress store so a
// position tick re-renders this small component, not all of App. While the
// Mixer or clip editor is open the panel transport supplies the position.
const PlayerSeekBar = memo(function PlayerSeekBar({ store, panelActive, panelPosition, panelDuration, onSeek }) {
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

// Only the active chunk row gets a live progress value; it reads the store
// itself and forwards the other (primitive, stable) props to ChunkRow.
const ActiveChunkRow = memo(function ActiveChunkRow({ store, status, isActive, ...rest }) {
  const live = useSyncExternalStore(store.subscribe, store.get, store.get);
  const progress = status === 'queued' || status === 'generating'
    ? 0
    : (status === 'playing' && isActive
      ? Math.min(100, Math.max(0, live.duration ? live.position / live.duration * 100 : 0))
      : 100);
  return <ChunkRow {...rest} status={status} isActive={isActive} progress={progress} />;
});

// Local state keeps the chunk list from re-rendering on every slider move.
function FontWeightControl({ initial, onCommit }) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    document.body.style.setProperty('--font-weight', String(value));
  }, [value]);
  const commit = () => onCommit(value);
  return (
    <div className="pill-slider font-weight-slider" style={{ '--val': (value - 100) / 700 }}>
      <input className="weight-slider" type="range" min="100" max="800" step="100" value={value} aria-label="Font weight"
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerUp={commit} onKeyUp={commit} />
      <span className="slider-bubble">{value}</span>
    </div>
  );
}

// Local state keeps the chunk list from re-rendering on every slider move.
function LeadingControl({ initial, onCommit }) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    document.body.style.setProperty('--leading', String(value));
  }, [value]);
  const commit = () => onCommit(value);
  return (
    <div className="pill-slider font-leading-slider" style={{ '--val': (value - 1) / 1.5 }}>
      <input className="leading-slider" type="range" min="1" max="2.5" step="0.1" value={value} aria-label="Font leading"
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerUp={commit} onKeyUp={commit} />
      <span className="slider-bubble">{value.toFixed(1)}</span>
    </div>
  );
}

// Plain text toggle for settings - the style the daily limit buttons use
function TextToggle({ children, onClick, selected, disabled, title, ariaLabel }) {
  return (
    <button
      className={`segmented-text-button ${selected ? 'active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={selected}
    >
      {children}
    </button>
  );
}

// The TTS pauses between sentences, so the linear estimate reaches the next
// sentence before the voice does. Pull the sentence highlight back by this.
const SENTENCE_DELAY = 0.15;

// The weighted lookup slows the word highlight across pauses, so lead it by
// this many seconds to keep it on the voice.
const WORD_LEAD_SECONDS = 0.12;

// A chunk with a silence map already follows the real voice, so its highlight
// gets no sentence delay and no word lead. Kept as a constant so it can be tuned.
const MAP_WORD_LEAD = 0;
const MAP_MAX_TRIES = 2;

// Decoded audio arrives as one Float32Array per channel; findSilences wants mono.
function mixToMono(channels) {
  if (!Array.isArray(channels) || channels.length === 0) return new Float32Array(0);
  if (channels.length === 1) return channels[0].slice();
  const length = channels[0].length;
  const out = new Float32Array(length);
  for (let c = 0; c < channels.length; c += 1) {
    const channel = channels[c];
    for (let i = 0; i < length; i += 1) out[i] += channel[i] / channels.length;
  }
  return out;
}

// Read-only view of the chunk being read. It polls the player engine with
// requestAnimationFrame because the engine emits position updates only about
// 4 times a second, which made the word highlight lag the voice.
// Highlights only the non-whitespace core of each line in the range, so the
// empty space at the start of wrapped rows is never painted.
function renderHighlighted(text, range, hlRef) {
  const hlNodes = [];
  const hlLines = text.slice(range.start, range.end).split('\n');
  let firstSpan = true;
  for (let li = 0; li < hlLines.length; li++) {
    if (li > 0) hlNodes.push('\n');
    const hlLine = hlLines[li];
    const hlLead = hlLine.length - hlLine.trimStart().length;
    const hlCoreEnd = hlLine.trimEnd().length;
    if (hlLead > 0) hlNodes.push(hlLine.slice(0, hlLead));
    if (hlCoreEnd > hlLead) {
      hlNodes.push(<span key={'hl' + li} ref={firstSpan ? hlRef : null} className="text-hl">{hlLine.slice(hlLead, hlCoreEnd)}</span>);
      firstSpan = false;
    }
    if (hlCoreEnd < hlLine.length) hlNodes.push(hlLine.slice(hlCoreEnd));
  }
  return hlNodes;
}

function TextReadView({ chunk, mode, engineRef, chunkIndex, mapRef, textZoom, onZoom, onSelectText, onSelectIcon, staticRange = null }) {
  const [hlRange, setHlRange] = useState(null);
  const hlRef = useRef(null);
  const selectingRef = useRef(false);
  const weights = useMemo(() => charWeights(chunk || ''), [chunk]);
  useEffect(() => {
    if (staticRange) {
      setHlRange((prev) => (prev && prev.start === staticRange.start && prev.end === staticRange.end ? prev : staticRange));
      return undefined;
    }
    setHlRange(null);
    if (!chunk || mode === 'none') return undefined;
    let raf;
    let last = 0;
    const tick = (t) => {
      if (t - last >= 50 && !selectingRef.current) {
        last = t;
        const engine = engineRef.current;
        const s = engine ? engine.getState() : null;
        const duration = s ? s.duration : 0;
        const rawPosition = s ? s.position : 0;
        const entry = mapRef.current && chunkIndex != null ? mapRef.current.get(chunkIndex) : null;
        const mapped = !!(entry && entry.state === 'ok' && typeof entry.timeToIndex === 'function');
        const position = mode === 'sentences' ? Math.max(0, rawPosition - SENTENCE_DELAY) : rawPosition + (mode === 'words' ? WORD_LEAD_SECONDS : 0);
        const fraction = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
        const char = charAtFraction(weights, fraction);
        const mappedTime = (s.duration > 0 && entry && entry.mapDuration > 0)
          ? rawPosition * (entry.mapDuration / s.duration)
          : rawPosition;
        const offset = mapped ? entry.timeToIndex(mappedTime + MAP_WORD_LEAD) : char;
        setHlRange((prev) => {
          const next = highlightRange(chunk, mode, offset);
          return prev && prev.start === next.start && prev.end === next.end ? prev : next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [chunk, mode, engineRef, chunkIndex, mapRef, staticRange]);
  useEffect(() => {
    if (hlRef.current) hlRef.current.scrollIntoView({ block: 'nearest' });
  }, [hlRange]);
  useEffect(() => {
    const onUp = (ev) => {
      if (!selectingRef.current) return;
      selectingRef.current = false;
      const x = ev.clientX;
      const y = ev.clientY;
      setTimeout(() => {
        const sel = window.getSelection().toString();
        if (!sel) { onSelectIcon(null); return; }
        let p = null;
        try {
          const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
          if (rect) p = { x: rect.right, y: rect.top };
        } catch {}
        if (!p) p = { x, y };
        onSelectIcon({ x: p.x, y: p.y, text: sel });
      }, 0);
      const selNow = window.getSelection();
      onSelectText(selNow ? selNow.toString().length : 0);
    };
    window.addEventListener('mouseup', onUp);
    return () => window.removeEventListener('mouseup', onUp);
  }, [onSelectText, onSelectIcon]);
  const viewRef = useRef(null);
  // Ctrl+wheel over the reader zooms the text. A native non-passive listener:
  // React's root wheel listener can be passive, and preventDefault there logs
  // "Unable to preventDefault inside passive event listener invocation".
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      onZoom((z) => Math.min(200, Math.max(60, z - e.deltaY * 0.05)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel, { passive: false });
  }, [onZoom]);

  const r = hlRange ? trimRange(chunk || '', hlRange) : { start: 0, end: 0 };
  return (
    <div
      className="text-read"
      style={{ fontSize: `${textZoom}%` }}
      tabIndex={0}
      ref={viewRef}
      onMouseDown={() => { selectingRef.current = true; }}
      onKeyDown={(e) => { if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); onZoom((z) => Math.min(200, z + 10)); } if (e.ctrlKey && (e.key === '-')) { e.preventDefault(); onZoom((z) => Math.max(60, z - 10)); } if (e.ctrlKey && (e.key === '0')) { e.preventDefault(); onZoom(100); } }}
    >
      {mode === 'none' && !staticRange ? chunk : (
        <>
          {chunk.slice(0, r.start)}
          {hlRange ? renderHighlighted(chunk, r, hlRef) : null}
          {chunk.slice(r.end)}
        </>
      )}
    </div>
  );
}

// Shortcuts panel: floats under the top bar, lists only code-verified shortcuts.
function ShortcutsPanel({ view, onClose }) {
  const groups = groupsFor(view);
  return (
    <div className="shortcuts-panel" role="dialog" aria-modal="false" aria-label="Keyboard shortcuts">
      <div className="shortcuts-head">
        <span className="shortcuts-title">Shortcuts</span>
        <button className="icon-btn" title="Close shortcuts" aria-label="Close shortcuts" onClick={onClose}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      {groups.map((group) => (
        <div className="shortcuts-group" key={group.id}>
          <h4>{group.title}{group.current ? <span className="shortcuts-now"> now</span> : null}</h4>
          {group.items.map((item) => (
            <div className="shortcuts-row" key={item.id}>
              <span className="shortcuts-keys">
                {item.keys.map((key, i) => (
                  <span className="shortcuts-chord" key={key}>
                    {i > 0 ? <span className="shortcuts-plus">+</span> : null}
                    <kbd>{key}</kbd>
                  </span>
                ))}
                {item.or ? (
                  <span className="shortcuts-alt">
                    <span className="shortcuts-or">or</span>
                    {item.or.map((key, i) => (
                      <span className="shortcuts-chord" key={key}>
                        {i > 0 ? <span className="shortcuts-plus">+</span> : null}
                        <kbd>{key}</kbd>
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
              <span className="shortcuts-text">{item.text}</span>
            </div>
          ))}
        </div>
      ))}
      <div className="shortcuts-foot">Open this list with the keyboard button in the top bar or with the ? key.</div>
    </div>
  );
}

function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [text, setText] = useState(() => (storage ? loadText(storage) : ''));
  const [settings, setSettings] = useState(() => (storage ? loadSettings(storage) : { voice: '', chunkSize: 2000, lookahead: 2, dailyLimit: 50, highlightMode: 'words' }));
  const [keySet, setKeySet] = useState(() => (storage ? hasKey(storage) : false));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [panelTransport, setPanelTransport] = useState({ position: 0, total: 0, playing: false });
  const [libraryRootOverride, setLibraryRootOverride] = useState(() => {
    if (!storage) return undefined;
    try {
      return normalizeLibraryPrefs(JSON.parse(storage.getItem('voice.library') || 'null')).root;
    } catch {
      return undefined;
    }
  });
  const [libraryRootInput, setLibraryRootInput] = useState('');
  const [libraryRootError, setLibraryRootError] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [voiceInput, setVoiceInput] = useState(settings.voice);
  const [voiceCustom, setVoiceCustom] = useState(false);
  const [chunkInput, setChunkInput] = useState(settings.chunkSize);
  const [lookInput, setLookInput] = useState(settings.lookahead);
  const [dailyInput, setDailyInput] = useState(settings.dailyLimit);
  const [highlightInput, setHighlightInput] = useState(settings.highlightMode);
  const [spellCheckInput, setSpellCheckInput] = useState(settings.spellCheck);
  const [downloadFormatInput, setDownloadFormatInput] = useState(settings.downloadFormat);
  const [textZoom, setTextZoom] = useState(100);
  const [textDropActive, setTextDropActive] = useState(false);
  const [selectedChars, setSelectedChars] = useState(0);
  const [selIcon, setSelIcon] = useState(null);
  const [selBusy, setSelBusy] = useState(false);
  const [textFullscreen, setTextFullscreen] = useState(false);
  const selAudioRef = useRef(null);
  const [findQuery, setFindQuery] = useState('');
  const [findIndex, setFindIndex] = useState(-1);
  const [slashIndex, setSlashIndex] = useState(-1);
  const [slashCategory, setSlashCategory] = useState(null);
  const [editorSlash, setEditorSlash] = useState(null);
  const [flashTag, setFlashTag] = useState(null);
  const [chunkNotes, setChunkNotes] = useState({});
  const [pauseNotes, setPauseNotes] = useState({});
  const [zipRunning, setZipRunning] = useState(false);
  const [joinedRunning, setJoinedRunning] = useState(false);

  useEffect(() => {
    const preventBrowserZoom = (e) => { if (e.ctrlKey) e.preventDefault(); };
    const preventKeyZoom = (e) => { if (e.ctrlKey && e.altKey === false && ['+', '=', '-', '_'].includes(e.key)) e.preventDefault(); };
    window.addEventListener('wheel', preventBrowserZoom, { passive: false });
    window.addEventListener('keydown', preventKeyZoom, { passive: false });
    return () => {
      window.removeEventListener('wheel', preventBrowserZoom);
      window.removeEventListener('keydown', preventKeyZoom);
    };
  }, []);

  const [mixerHasVideo, setMixerHasVideo] = useState(false);
  useEffect(() => {
    const handleTextFullscreen = (event) => {
      if (event.ctrlKey && event.shiftKey && (event.code === 'Space' || event.key === ' ')) {
        if (mixerOpen && mixerHasVideo) return;
        event.preventDefault();
        setTextFullscreen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleTextFullscreen, true);
    return () => window.removeEventListener('keydown', handleTextFullscreen, true);
  }, [mixerOpen, mixerHasVideo]);
  // The drawer mounts lazily, so the stored weight has to be applied here too.
  useEffect(() => {
    document.body.style.setProperty('--font-weight', String(settings.fontWeight));
  }, [settings.fontWeight]);
  // The drawer mounts lazily, so the stored leading has to be applied here too.
  useEffect(() => {
    document.body.style.setProperty('--leading', String(settings.leading));
  }, [settings.leading]);
  const [schedState, setSchedState] = useState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] });
  const [usedToday, setUsedToday] = useState(() => (services ? services.counter.count() : 0));
  const [jobError, setJobError] = useState('');
  const [notice, setNotice] = useState('');
  const [cacheSize, setCacheSize] = useState(0);
  const [projectList, setProjectList] = useState([]);
  const [projectCacheCounts, setProjectCacheCounts] = useState({});
  const [projectConfirm, setProjectConfirm] = useState(null);
  const cachedCountTokenRef = useRef(0);
  const cacheSizeSeenRef = useRef(cacheSize);
  const confirmTimerRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [events, setEvents] = useState([]);
  const [showEvents, setShowEvents] = useState(false);
  const [order, setOrder] = useState(() => (storage ? loadOrder(storage) : [...DEFAULT_ORDER]));
  const fileInputRef = useRef(null);
  const textRef = useRef(null);
  const textPanelRef = useRef(null);
  const findInputRef = useRef(null);
  const findLoggedRef = useRef(false);
  const dismissedSlashRef = useRef('');
  const flashTimerRef = useRef(null);
  const lastSelRef = useRef({ start: 0, end: 0 });
  const wasReadingRef = useRef(false);
  const [customProviders] = useState(() => (storage ? loadCustomProviders(storage) : []));
  const [dragId, setDragId] = useState(null);
  const [drop, setDrop] = useState(null);
  const [widths, setWidths] = useState(() => (storage ? loadWidths(storage) : { ...DEFAULT_WIDTHS }));
  const [boxWidth, setBoxWidth] = useState(0);
  const [resizing, setResizing] = useState(false);
  const columnsRef = useRef(null);
  const resizeRef = useRef(null);
  const [playerState, setPlayerState] = useState({ total: 0, index: 0, status: 'stopped', rate: 1, volume: 0.8, buffering: false, position: 0, duration: 0 });
  const playerStateRef = useRef(null);
  const progressStoreRef = useRef(null);
  if (progressStoreRef.current === null) progressStoreRef.current = createProgressStore();
  const audioRef = useRef(null);
  const playerEngineRef = useRef(null);
  const spaceRef = useRef(null);
  const seekNudgeRef = useRef(null);
  const playerDataRef = useRef({ text, settings, chunks: [] });
  const schedulerRef = useRef(null);
  const readySeenRef = useRef([]);
  const lastPlayheadRef = useRef(null);
  const lastRunChunksRef = useRef(null);
  const mapRef = useRef(new Map());
  const projectStoreRef = useRef(null);
  const mixStoreRef = useRef(null);
  const timer = useRef(null);
  const textSaveFailedRef = useRef(false);
  const drawerOpenerRef = useRef(null);
  const shortcutsOpenerRef = useRef(null);
  const editorOpenerRef = useRef(null);
  const mixerOpenerRef = useRef(null);
  const mixerTabRef = useRef(null);
  const editorTabRef = useRef(null);
  const mixerCtlRef = useRef(null);
  const mixerSessionRef = useRef(null);
  const appRef = useRef(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [headSlot, setHeadSlot] = useState(null);
  const [studioTextOpen, setStudioTextOpen] = useState(true);
  const [clipView, setClipView] = useState(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [editorError, setEditorError] = useState('');
  const [editorAudio, setEditorAudio] = useState(null);
  const [editorScope, setEditorScope] = useState('all');
  const [editorAudioKey, setEditorAudioKey] = useState(null);
  const [pushedVoices, setPushedVoices] = useState([]);
  const [pushedClips, setPushedClips] = useState(null);
  const [pushedVoiceId, setPushedVoiceId] = useState(null);
  const [mixerFullscreen, setMixerFullscreen] = useState(false);
  const [mixerFullscreenError, setMixerFullscreenError] = useState('');
  const editorActionsRef = useRef(null);
  const editorLoadId = useRef(0);
  const statusIsError = jobError !== '' || schedState.state === 'error' || Object.keys(chunkNotes).length > 0;

  const logEvent = (msg) => {
    const line = `${new Date().toLocaleTimeString()} ${msg}`;
    setEvents((prev) => [line, ...prev].slice(0, 20));
  };

  useEffect(() => {
    const onError = (e) => logEvent(e && e.message ? e.message : 'error');
    const onRej = (e) => logEvent(e && e.reason && e.reason.message ? e.reason.message : String(e && e.reason));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRej);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, []);

  useEffect(() => {
    logEvent('Text fullscreen ' + (textFullscreen ? 'on' : 'off'));
  }, [textFullscreen]);

  const toggleMixerFullscreen = () => {
    const element = appRef.current;
    if (!element) return;
    if (document.fullscreenElement === element) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      return;
    }
    let request;
    try {
      request = element.requestFullscreen();
    } catch (e) {
      const message = 'Full screen was refused by the browser: ' + (e && e.message ? e.message : 'unknown error');
      setMixerFullscreenError(message);
      setNotice(message);
      logEvent('Mixer full screen refused: ' + message);
      return;
    }
    if (request && typeof request.catch === 'function') {
      request.catch(() => {
        const message = 'Full screen was refused by the browser.';
        setMixerFullscreenError(message);
        setNotice(message);
        logEvent('Mixer full screen refused: ' + message);
      });
    }
  };

  useEffect(() => {
    const update = () => {
      const active = document.fullscreenElement === appRef.current;
      setMixerFullscreen(active);
      if (active) setMixerFullscreenError('');
    };
    document.addEventListener('fullscreenchange', update);
    update();
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  useEffect(() => {
    if (!mixerFullscreen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [mixerFullscreen]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (storage) {
        const saved = saveText(storage, text);
        if (!saved && !textSaveFailedRef.current) {
          textSaveFailedRef.current = true;
          const msg = 'Could not save the text in this browser (storage full or blocked).';
          setNotice(msg);
          logEvent(msg);
        } else if (saved && textSaveFailedRef.current) {
          textSaveFailedRef.current = false;
        }
      }
    }, 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [text]);

  useEffect(() => {
    if (drawerOpen && services) {
      services.cache.totalBytes().then((n) => setCacheSize(n)).catch((e) => { const m = e && e.message ? e.message : 'error'; setJobError(m); logEvent(m); });
    }
  }, [drawerOpen]);

  useEffect(() => {
    const el = columnsRef.current;
    if (!el) return undefined;
    const measure = () => setBoxWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stats = useMemo(() => computeStats({ text, chunkSize: settings.chunkSize, usedToday, dailyLimit: settings.dailyLimit }), [text, settings.chunkSize, usedToday, settings.dailyLimit]);
  const providers = allProviders(customProviders);
  const provider = getProvider(providers, settings.provider);
  const support = directiveSupport(provider);
  const voiceRowLabel = provider.id === 'heygen' ? 'HeyGen' : provider.id === 'fish-s3' ? 'Fish 3' : provider.id === 'fish' ? 'Fish 2.1' : provider.label;
  // Two voice shapes: Fish lists {name,id} objects and adds Random + Custom ID,
  // HeyGen lists plain names and keeps its plain select. The stored value stays
  // the voice string, so requests and the cache key are unchanged.
  const voiceList = Array.isArray(provider.voices) ? provider.voices : [];
  const namedVoices = voiceList.filter((v) => v && typeof v === 'object' && typeof v.id === 'string');
  const plainVoices = voiceList.filter((v) => typeof v === 'string');
  const voiceIsNamed = namedVoices.some((v) => v.id === voiceInput) || plainVoices.includes(voiceInput);
  // Custom mode is a UI choice: it can be on with an empty id, and a stored id
  // that matches no listed voice implies it after a reload.
  const voiceIsCustom = voiceCustom || (voiceInput !== '' && !voiceIsNamed);
  const voiceSelectValue = voiceIsCustom ? '__custom__' : voiceIsNamed ? voiceInput : '';
  const findSlash = parseSlashInput(findQuery, support);
  const textSlash = editorSlash ? parseSlashInput(editorSlash.query, support) : null;
  const slashFromText = !!(textSlash && textSlash.active);
  const slash = slashFromText ? textSlash : findSlash;
  const slashInput = slashFromText ? editorSlash.query : findQuery;
  const slashItems = slash.items;
  const slashFiltering = slashInput.slice(1).trim() !== '';
  const slashGroups = slashGroupNames(slashItems);
  const slashEntriesList = slashEntries(slashItems, slashInput.slice(1), slashCategory);
  const slashGridItems = slashEntriesList.filter((item) => item.kind !== 'group');
  const switchLocked = schedState.state === 'generating';

  // Count cached chunks only while the drawer is open, one project at a time.
  // The token makes an in-flight run stop as soon as the drawer, the list or
  // the cache size changes; a cached result survives closing the drawer.
  useEffect(() => {
    cachedCountTokenRef.current += 1;
    const token = cachedCountTokenRef.current;
    if (cacheSizeSeenRef.current !== cacheSize) {
      cacheSizeSeenRef.current = cacheSize;
      setProjectCacheCounts({});
    }
    if (!drawerOpen || !services) return undefined;
    const run = async () => {
      for (const record of projectList) {
        if (cachedCountTokenRef.current !== token) return;
        try {
          const p = getProvider(providers, record.provider);
          const list = chunkText(record.text, record.chunkSize);
          let hit = 0;
          for (const chunk of list) {
            const key = await services.makeKey({ text: chunk, voice: record.voice, provider: p });
            if (cachedCountTokenRef.current !== token) return;
            let found = await services.cache.has(key);
            if (!found && hasPauses(chunk)) {
              const clean = extractPauses(chunk).clean;
              found = await services.cache.has(await services.makeKey({ text: clean, voice: record.voice, provider: p }));
            }
            if (cachedCountTokenRef.current !== token) return;
            if (found) hit += 1;
          }
          if (cachedCountTokenRef.current === token) {
            setProjectCacheCounts((prev) => ({ ...prev, [record.id]: { hit, total: list.length } }));
          }
        } catch (e) {
          const m = e && e.message ? e.message : 'error';
          if (cachedCountTokenRef.current === token) {
            setProjectCacheCounts((prev) => ({ ...prev, [record.id]: { error: m } }));
          }
        }
      }
    };
    run();
    return () => { cachedCountTokenRef.current += 1; };
  }, [drawerOpen, projectList, cacheSize]);

  const canStart = !editorOpen && !mixerOpen && text.trim() !== '' && keySet && usedToday < settings.dailyLimit;
  const editorChunkLabel = (i) => 'Chunk ' + (i + 1);
  const startReason = editorOpen
    ? 'Close the clip editor before starting to read.'
    : mixerOpen
    ? 'Close the Mixer first.'
    : !text.trim()
    ? 'Paste some text first.'
    : !keySet
    ? 'Set an API key in Settings.'
    : usedToday >= settings.dailyLimit
    ? 'Daily limit reached.'
    : '';

  const resetSchedToIdle = () => {
    setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] });
  };

  const handleProviderChange = (id) => {
    if (id === provider.id) return;
    const next = getProvider(providers, id);
    logEvent('Provider switched to ' + providerLabel(next));
    try {
      if (!storage) return;
      if (!saveSettings(storage, { ...settings, provider: next.id, voice: undefined })) {
        logEvent('Could not save the provider');
        setNotice('Could not save the provider in this browser.');
        return;
      }
      const loaded = loadSettings(storage);
      setSettings(loaded);
      setVoiceInput(loaded.voice);
      setVoiceCustom(false);
      cancelScheduler();
      resetSchedToIdle();
      if (playerEngineRef.current) playerEngineRef.current.stop();
      mapRef.current.clear();
      setPauseNotes({});
      setChunkNotes({});
      setSelIcon(null);
      stopSelectionAudio();
      setJobError('');
      setNotice('Provider: ' + providerLabel(next) + '. Press Start Reading to continue.');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };

  const handlePauseReport = (index, report) => {
    const list = Array.isArray(report) ? report : [];
    const added = list.filter((r) => r && r.status !== 'skipped' && r.status !== 'failed');
    const skipped = list.filter((r) => r && (r.status === 'skipped' || r.status === 'failed'));
    const parts = [];
    if (added.length) {
      const secs = added.map((r) => '+' + r.seconds + ' s').join(', ');
      parts.push(added.length + (added.length === 1 ? ' pause added: ' : ' pauses added: ') + secs);
    }
    const noteParts = skipped.map((r) => (r.status === 'failed' ? r.reason : 'pause ' + r.number + ' skipped: ' + r.reason));
    if (noteParts.length) parts.push(noteParts.join(' '));
    logEvent('Chunk ' + (index + 1) + ': ' + parts.join('; '));
    setPauseNotes((prev) => ({ ...prev, [index]: noteParts.join(' ') }));
  };

  const refreshProjectList = async () => {
    const store = projectStoreRef.current;
    if (!store) { setProjectList([]); return; }
    try {
      const list = await store.list();
      setProjectList(Array.isArray(list) ? list : []);
    } catch (e) {
      logEvent(e && e.message ? e.message : 'error');
    }
  };

  const getMixStore = () => {
    if (!mixStoreRef.current) mixStoreRef.current = createMixStore();
    return mixStoreRef.current;
  };

  const saveCurrentProject = async () => {
    if (cleanText(text) === '') return;
    try {
      if (!projectStoreRef.current) projectStoreRef.current = createProjectStore();
      const store = projectStoreRef.current;
      const record = makeRecord({
        text,
        provider: provider.id,
        voice: settings.voice || '',
        chunkSize: settings.chunkSize,
        now: Date.now(),
      });
      const { evicted } = upsertRecord(await store.list(), record);
      await store.put(record);
      logEvent('Saved project: ' + record.chars + ' characters');
      if (evicted.length) logEvent('Project history is full: dropped ' + evicted.length + ' oldest');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
      logEvent(m);
    }
    refreshProjectList();
  };

  useEffect(() => {
    refreshProjectList();
  }, []);

  useEffect(() => () => {
    if (confirmTimerRef.current !== null) clearTimeout(confirmTimerRef.current);
  }, []);

  const handleStart = async () => {
    stopSelectionAudio();
    logEvent('Start Reading pressed');
    setNotice('');
    if (!services) return;
    if (schedulerRef.current) {
            try { schedulerRef.current.cancel(); } catch {}
    }
  const chunks = chunkText(text, settings.chunkSize);
    logEvent(`Split into ${chunks.length} chunks`);
    const prevChunks = lastRunChunksRef.current;
    const chunksChanged = Boolean(prevChunks) && (prevChunks.length !== chunks.length
      || prevChunks.some((c, i) => c !== chunks[i]));
    // Start Reading begins at the first chunk that changed since the last run.
    // With no previous run it starts at chunk 1; with chunks identical to the
    // last run it continues from the chunk the player stopped on.
    let start = 0;
    if (prevChunks) {
      const len = Math.max(prevChunks.length, chunks.length);
      let firstChanged = -1;
      for (let i = 0; i < len; i++) {
        if (prevChunks[i] !== chunks[i]) { firstChanged = i; break; }
      }
      start = firstChanged === -1 ? playerState.index : firstChanged;
    }
    if (chunks.length > 0) start = Math.max(0, Math.min(chunks.length - 1, start));
    else start = 0;
    if (chunksChanged) {
      // The chunk texts changed since the last run: clear the player slots and
      // the scheduler window so no chunk keeps the previous run's bytes. The
      // audio cache is kept, so unchanged chunks still cost no request.
      if (playerEngineRef.current) playerEngineRef.current.reset();
      setPauseNotes({});
      setChunkNotes({});
      mapRef.current.clear();
    }
    lastRunChunksRef.current = chunks;
    // The player begins at the first changed (or stopped) chunk after the reset.
    if (playerEngineRef.current && chunks.length > 0) playerEngineRef.current.jump(start);
    const sched = createScheduler({
      chunks,
      playhead: start,
      voice: settings.voice,
      lookahead: settings.lookahead,
      cache: services.cache,
      speak: (a) => services.speak({ ...a, provider }),
      counter: services.counter,
      makeKey: (a) => services.makeKey({ ...a, provider }),
      pauses: { prepare: (t) => (hasPauses(t) ? { requestText: extractPauses(t).clean } : null), derive: deriveChunkAudio, onReport: handlePauseReport },
      onLog: (msg) => logEvent(msg),
      onChange: (p) => {
        const fresh = newlyReady(readySeenRef.current, p.chunks);
        readySeenRef.current = readyFlags(p.chunks);
        fresh.forEach((i) => { if (playerEngineRef.current) playerEngineRef.current.notifyReady(i); });
        setSchedState((prev) => {
          // detect newly ready
          const prevStatuses = prev.chunks.map((c) => c.status);
          p.chunks.forEach((c, i) => {
            if (c.status === 'ready' && prevStatuses[i] !== 'ready') {
              const key = services.makeKey({ text: chunkText(text, settings.chunkSize)[i], voice: settings.voice, provider });
              key.then((k) => {
                services.cache.has(k).then((stored) => {
                  logEvent(`Chunk ${i + 1} ready, key ${k.slice(0, 8)}, stored: ${stored ? 'yes' : 'NO'}`);
                  if (!stored) setJobError(`Chunk ${i + 1} is marked ready but the audio is not in the cache.`);
                }).catch((e) => {
                  logEvent(`Chunk ${i + 1} cache check failed: ${e && e.message ? e.message : 'error'}`);
                });
              });
            }
          });
          return p;
        });
        setUsedToday(services.counter.count());
        if (p.state === 'waiting_reset') logEvent(`waiting for daily reset ${new Date(p.resetAt).toLocaleString()}`);
        if (p.state === 'error') {
          const firstErr = p.chunks.find((c) => c.error && c.error.message);
          const m = firstErr ? firstErr.error.message : 'error';
          const prefix = firstErr && typeof firstErr.error.status === 'number' ? 'HTTP ' + firstErr.error.status + ': ' : '';
          logEvent(`error ${prefix}${m}`);
        }
        if (p.state === 'done') logEvent('done');
      },
    });
    schedulerRef.current = sched;
    readySeenRef.current = [];
    lastPlayheadRef.current = start;
    setJobError('');
    saveCurrentProject();
    try {
      await sched.start();
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };

  const handleResume = async () => {
    stopSelectionAudio();
    logEvent('Resume pressed');
    try {
      if (schedulerRef.current) {
        schedulerRef.current.setPlayhead(playerState.index);
        lastPlayheadRef.current = playerState.index;
        await schedulerRef.current.resume();
        const note = schedulerRef.current.getState().note;
        if (note) logEvent(note);
      }
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };
  const handlePause = () => {
    logEvent('Pause pressed');
    try {
      if (schedulerRef.current) {
        schedulerRef.current.pause();
        logEvent('Job state after pause: ' + schedulerRef.current.getState().state);
      }
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };
  const handleCancel = () => {
    logEvent('Cancel pressed');
    try {
      if (schedulerRef.current) schedulerRef.current.cancel();
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };
  const handleRetry = (i) => {
    logEvent(`Retry chunk ${i + 1} pressed`);
    try {
      if (schedulerRef.current) schedulerRef.current.retryChunk(i);
      mapRef.current.delete(i);
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };

  const jumpToChunk = (index) => {
    stopSelectionAudio();
    logEvent(`Jump to chunk ${index + 1} pressed`);
    if (playerEngineRef.current) playerEngineRef.current.jump(index);
    const entry = mapRef.current.get(index);
    if (entry && entry.state === 'fallback' && (entry.tries || 0) < MAP_MAX_TRIES) {
      mapRef.current.delete(index);
    }
  };

  const handlePlayPause = () => {
    if (mixerOpen) { mixerCtlRef.current?.toggle(); return; }
    if (playerState.status === 'playing') {
      if (playerEngineRef.current) playerEngineRef.current.pause();
      return;
    }
    stopSelectionAudio();
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioUrl) { URL.revokeObjectURL(audioUrl); setAudioUrl(null); }
    }
    if (playerEngineRef.current) playerEngineRef.current.play();
  };

  // Space toggles play/pause in the general layout. The latest closure lives in
  // a ref assigned every render, so the window listener below keeps empty deps.
  spaceRef.current = (event, type) => {
    const isSpace = event.code === 'Space';
    if (!isSpace) return;
    if (event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (mixerOpen) {
      const mixerTarget = event.target;
      if (mixerTarget instanceof HTMLElement) {
        const mixerTag = mixerTarget.tagName;
        const mixerIsRange = mixerTag === 'INPUT' && (mixerTarget.getAttribute('type') || 'text').toLowerCase() === 'range';
        if ((mixerTag === 'INPUT' && !mixerIsRange) || mixerTag === 'TEXTAREA' || mixerTag === 'SELECT' || mixerTarget.isContentEditable) return;
        if (mixerTarget.closest('.slash-menu')) return;
      }
      event.preventDefault();
      if (type !== 'keydown') return;
      mixerCtlRef.current?.toggle();
      return;
    }
    if (editorOpen) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (tag === 'INPUT') {
        if ((target.getAttribute('type') || 'text').toLowerCase() !== 'range') return;
      } else if (tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        return;
      }
      if (target.closest('.slash-menu')) return;
    }
    event.preventDefault();
    if (type !== 'keydown') return;
    const playing = playerState.status === 'playing';
    const disabled = !playing && !playerState.total;
    if (disabled) { setNotice(''); logEvent(''); return; }
    handlePlayPause();
    logEvent(playing ? 'Space: pause' : 'Space: play');
  };

  useEffect(() => {
    const onKeyDown = (event) => spaceRef.current?.(event, 'keydown');
    const onKeyUp = (event) => spaceRef.current?.(event, 'keyup');
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Left/Right nudge the playhead 5 s (Shift 10 s) in the general layout only.
  // Same guards as Space, plus: a focused range input keeps its native arrows.
  seekNudgeRef.current = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (mixerOpen) {
      if (event.target instanceof HTMLElement) {
        const tag = event.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target.isContentEditable) return;
        if (event.target.closest('.slash-menu')) return;
      }
      if (event.code === 'Home') {
        event.preventDefault();
        mixerCtlRef.current?.home();
        return;
      }
      if (!panelTransport.total) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 5;
      const delta = event.key === 'ArrowLeft' ? -step : step;
      const next = nudgeTarget(panelTransport.position, panelTransport.total, delta);
      if (next === panelTransport.position) {
        logEvent('Seek ' + (delta > 0 ? '+' : '') + delta + ' s: clamped to ' + (delta > 0 ? 'the end' : '0'));
        return;
      }
      mixerCtlRef.current?.seekTo(next);
      logEvent('Seek ' + (delta > 0 ? '+' : '') + delta + ' s');
      return;
    }
    if (editorOpen) return;
    const target = event.target;
    if (target instanceof HTMLElement) {
      const tag = target.tagName;
      if (tag === 'INPUT') return;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      if (target.closest('.slash-menu')) return;
    }
    if (playerState.status !== 'playing' && playerState.status !== 'paused') return;
    const snapshot = progressStoreRef.current.get();
    if (!snapshot.duration) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 5;
    const delta = event.key === 'ArrowLeft' ? -step : step;
    const from = snapshot.position;
    const next = nudgeTarget(from, snapshot.duration, delta);
    if (next === from) {
      logEvent('Seek ' + (delta > 0 ? '+' : '') + delta + ' s: clamped to ' + (delta > 0 ? 'the end' : '0'));
      return;
    }
    playerEngineRef.current?.seek(next);
    logEvent('Seek ' + (delta > 0 ? '+' : '') + delta + ' s');
  };

  useEffect(() => {
    const onKeyDown = (event) => seekNudgeRef.current?.(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z belong to the Mixer while it is open, with the
  // same typing guard and the same key combinations the clip editor uses.
  const mixerUndoRef = useRef(null);
  mixerUndoRef.current = (event) => {
    if (!mixerOpen) return;
    if (event.type !== 'keydown') return;
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.altKey) return;
    if (event.code !== 'KeyZ' && event.code !== 'KeyY') return;
    if (event.target instanceof HTMLElement) {
      const tag = event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target.isContentEditable) return;
      if (event.target.closest('.slash-menu')) return;
    }
    event.preventDefault();
    if (event.code === 'KeyY' || event.shiftKey) mixerCtlRef.current?.redo();
    else mixerCtlRef.current?.undo();
  };
  useEffect(() => {
    const onKeyDown = (event) => mixerUndoRef.current?.(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // The ? key toggles the shortcuts panel; state is read through a ref so the
  // listener keeps empty deps and never re-binds on every open/close.
  const shortcutsOpenRef = useRef(false);
  shortcutsOpenRef.current = shortcutsOpen;
  useEffect(() => {
    const onQuestionKey = (e) => {
      if (e.key === '?') {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.repeat || e.isComposing) return;
        const target = e.target;
        if (target instanceof HTMLElement) {
          const tag = target.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
        }
        e.preventDefault();
        const next = !shortcutsOpenRef.current;
        shortcutsOpenRef.current = next;
        if (next) shortcutsOpenerRef.current = document.activeElement;
        setShortcutsOpen(next);
      }
    };
    window.addEventListener('keydown', onQuestionKey);
    return () => window.removeEventListener('keydown', onQuestionKey);
  }, []);

  const handleSaveKey = () => {
    logEvent('Save key pressed');
    try {
      if (!storage) return;
      saveKey(storage, keyInput);
      setKeySet(hasKey(storage));
      setKeyInput('');
      setNotice('Key saved.');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };
  const handleClearKey = () => {
    logEvent('Clear key pressed');
    if (!storage) return;
    const outcome = clearKeyOutcome(keySet, clearKey(storage));
    setKeySet(outcome.keySet);
    setNotice(outcome.notice);
    if (outcome.failed) logEvent('Clear key failed');
  };
  const handleSaveSettings = () => {
    logEvent('Save settings pressed');
    try {
      if (!storage) return;
      const next = { ...settings, voice: voiceInput, chunkSize: Number(chunkInput), lookahead: Number(lookInput), dailyLimit: Number(dailyInput) };
      saveSettings(storage, next);
      const loaded = loadSettings(storage);
      setSettings(loaded);
      setUsedToday(services ? services.counter.count() : 0);
      if (schedState.state === 'generating') {
        setNotice('Settings saved. They apply on the next Start Reading.');
      } else {
        cancelScheduler();
        resetSchedToIdle();
        setPauseNotes({});
        setJobError('');
        setNotice('Settings saved. Press Start Reading to use them.');
      }
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };
  // The select only switches mode; the stored value stays the id string (or empty
  // for Random), so saving, requests and the cache key are unchanged.
  const handleVoiceSelect = (value) => {
    if (value === '__custom__') {
      setVoiceCustom(true);
      return;
    }
    setVoiceCustom(false);
    setVoiceInput(value);
  };
  // The samples location is an immediate-save setting: it lives in the panel's
  // own voice.library key, so every write here is a read-modify-write of that key.
  const defaultLibraryRootResult = libraryRoot({ baseUrl: import.meta.env.BASE_URL, origin: window.location.origin });
  const defaultLibraryRoot = defaultLibraryRootResult.ok ? defaultLibraryRootResult.root : '';
  const handleLibraryRootSave = () => {
    if (libraryRootInput.trim() === '') {
      handleLibraryRootReset();
      return;
    }
    logEvent('Samples location saved');
    try {
      if (!storage) return;
      const result = libraryRoot({ baseUrl: import.meta.env.BASE_URL, origin: window.location.origin, override: libraryRootInput.trim() });
      if (!result.ok) {
        setLibraryRootError(result.reason);
        return;
      }
      storage.setItem('voice.library', withLibraryRoot(storage.getItem('voice.library'), result.root));
      setLibraryRootOverride(result.root);
      setLibraryRootInput('');
      setLibraryRootError('');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setLibraryRootError(m);
      logEvent(m);
    }
  };
  const handleLibraryRootReset = () => {
    logEvent('Samples location reset');
    try {
      if (!storage) return;
      storage.setItem('voice.library', withLibraryRoot(storage.getItem('voice.library'), null));
      setLibraryRootOverride(undefined);
      setLibraryRootInput('');
      setLibraryRootError('');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setLibraryRootError(m);
      logEvent(m);
    }
  };
  const handleClearCache = async () => {
    logEvent('Clear catch pressed');
    if (!services) return;
    try {
      await services.cache.clear();
      const n = await services.cache.totalBytes();
      setCacheSize(n);
      setNotice('Cache cleared.');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };

  const handleClearText = () => {
    if (text !== '') saveCurrentProject();
    logEvent('Clear pressed');
    try {
      resetForNewText();
      setText('');
      mapRef.current.clear();
      setPauseNotes({});
      setSelIcon(null);
      stopSelectionAudio();
      if (storage) saveText(storage, '');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  };

  const handleDropFile = (e) => {
    const file = e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    const rejection = textFileRejection(file.name);
    if (rejection) { setNotice(rejection); logEvent(rejection); return; }
    e.preventDefault();
    setTextDropActive(false);
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result || ''));
      mixerSessionRef.current = null;
      setPushedClips(null);
      cancelScheduler();
      lastRunChunksRef.current = null;
      lastPlayheadRef.current = null;
      resetSchedToIdle();
      setJobError('');
      if (playerEngineRef.current) playerEngineRef.current.reset();
      mapRef.current.clear();
      setPauseNotes({});
      setChunkNotes({});
      setSelIcon(null);
      stopSelectionAudio();
      if (services) {
        services.cache.clear()
          .then(() => services.cache.totalBytes())
          .then((n) => setCacheSize(n))
          .catch((err) => {
            const m = err && err.message ? err.message : 'error';
            setJobError(m);
            logEvent(m);
          });
      }
      setNotice('File loaded. Cache cleared. Press Start Reading to analyze it.');
    };
    reader.readAsText(file);
  };

  const handleLoadFile = (e) => {
    const file = e && e.target && e.target.files && e.target.files[0];
    if (!file) return;
    const rejection = textFileRejection(file.name);
    if (rejection) { setNotice(rejection); logEvent(rejection); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (text !== '') saveCurrentProject();
      resetForNewText();
      setText(String(reader.result || ''));
      setSelIcon(null);
      stopSelectionAudio();
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const chunks = useMemo(() => chunkText(text, settings.chunkSize), [text, settings.chunkSize]);
  const matches = useMemo(() => findMatches(text, findQuery), [text, findQuery]);

  const insertSlashAt = (item, start, end) => {
    if (!item || item.disabled || item.kind === 'group') return;
    if (reading) {
      setNotice('Stop playback to edit the text.');
      logEvent('Stop playback to edit the text.');
      return;
    }
    if (flashTimerRef.current) { clearTimeout(flashTimerRef.current); flashTimerRef.current = null; }
    setFlashTag(null);
    const result = insertAt(text, start, end, item.snippet);
    const caret = result.caret;
    const tagStart = result.text.lastIndexOf(item.snippet, caret);
    const flash = tagStart >= 0 ? { start: tagStart, end: tagStart + item.snippet.length } : null;
    setText(result.text);
    setSelectedChars(0);
    setFindQuery('');
    setEditorSlash(null);
    dismissedSlashRef.current = '';
    setSlashCategory(null);
    setFindIndex(-1);
    findLoggedRef.current = false;
    setFlashTag(flash);
    requestAnimationFrame(() => {
      const ta = textRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(caret, caret);
      lastSelRef.current = { start: caret, end: caret };
      scrollTextareaToIndex(ta, caret);
      if (!flash) return;
      ta.setSelectionRange(flash.start, flash.end);
      flashTimerRef.current = setTimeout(() => {
        const current = textRef.current;
        if (current) {
          current.setSelectionRange(caret, caret);
          lastSelRef.current = { start: caret, end: caret };
        }
        setFlashTag(null);
        flashTimerRef.current = null;
      }, 3000);
    });
    logEvent('Inserted ' + (item.kind === 'break' ? 'pause ' + item.label : 'tag ' + item.label));
  };

  const clearFlashTag = () => {
    if (flashTimerRef.current) { clearTimeout(flashTimerRef.current); flashTimerRef.current = null; }
    if (flashTag && textRef.current) {
      textRef.current.setSelectionRange(flashTag.end, flashTag.end);
      lastSelRef.current = { start: flashTag.end, end: flashTag.end };
    }
    setFlashTag(null);
  };

  const insertSlashItem = (item) => insertSlashAt(item, lastSelRef.current.start, lastSelRef.current.end);

  const syncEditorSlash = (ta) => {
    if (!ta) return;
    const ctx = slashContext(ta.value, ta.selectionStart);
    const key = ctx.active ? ctx.query + ':' + ctx.end : '';
    if (key && key === dismissedSlashRef.current) return;
    setEditorSlash(ctx.active ? ctx : null);
  };

  const handleSlashEntry = (item, fromText = false) => {
    if (!item) return;
    if (item.kind === 'group') {
      setSlashCategory((current) => (current === item.group ? null : item.group));
      return;
    }
    if (fromText && editorSlash) insertSlashAt(item, editorSlash.start, editorSlash.end);
    else insertSlashItem(item);
  };

  const handleFindChange = (e) => {
    const q = e.target.value;
    clearFlashTag();
    setFindQuery(q);
    setEditorSlash(null);
    setSlashCategory(null);
    setFindIndex(-1);
    findLoggedRef.current = false;
    if (parseSlashInput(q, support).active) return;
    const list = findMatches(text, q);
    if (list.length === 0) return;
    const ta = textRef.current;
    const cursor = ta ? ta.selectionStart : 0;
    const atOrAfter = list.findIndex((m) => m >= cursor);
    const idx = atOrAfter === -1 ? 0 : atOrAfter;
    setFindIndex(idx);
    if (ta) {
      ta.setSelectionRange(list[idx], list[idx] + q.length);
      scrollTextareaToIndex(ta, list[idx]);
    }
  };

  const jumpToMatch = (idx) => {
    if (idx < 0 || idx >= matches.length) return;
    setFindIndex(idx);
    let scrolled = null;
    const ta = textRef.current;
    if (ta && findQuery) {
      ta.focus();
      ta.setSelectionRange(matches[idx], matches[idx] + findQuery.length);
      scrolled = scrollTextareaToIndex(ta, matches[idx]);
    }
    if (!findLoggedRef.current) {
      findLoggedRef.current = true;
      logEvent(`Find: ${matches.length} matches`);
      if (scrolled) logEvent(`Find scroll: y=${scrolled.y} scrollHeight=${scrolled.scrollHeight} clientHeight=${scrolled.clientHeight}`);
    }
  };

  const handleFindNext = () => { jumpToMatch(nextIndex(findIndex, matches.length, 1)); };
  const handleFindPrev = () => { jumpToMatch(nextIndex(findIndex, matches.length, -1)); };
  const handleFindClear = () => { setFindQuery(''); setEditorSlash(null); setSlashCategory(null); setFindIndex(-1); findLoggedRef.current = false; };
  const handleFindKeyDown = (e) => {
    if (findSlash.active && !slashFromText) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex(moveHighlight(slashIndex, 1, slashEntriesList));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex(moveHighlight(slashIndex, -1, slashEntriesList));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSlashEntry(slashEntriesList[slashIndex]);
      } else if (e.key === 'Escape') {
        handleFindClear();
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) handleFindPrev(); else handleFindNext();
    } else if (e.key === 'Escape') {
      handleFindClear();
    }
  };
  const handleEditorKeyDown = (e) => {
    if (flashTag && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) clearFlashTag();
    if (slashFromText) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex(moveHighlight(slashIndex, 1, slashEntriesList));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex(moveHighlight(slashIndex, -1, slashEntriesList));
        return;
      }
      if (e.key === 'Enter') {
        const entry = slashEntriesList[slashIndex];
        if (!entry) return; // no highlighted entry: let Enter start a new line
        e.preventDefault();
        handleSlashEntry(entry, true);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissedSlashRef.current = editorSlash.query + ':' + editorSlash.end;
        setEditorSlash(null);
        return;
      }
    }
    if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); setTextZoom((z) => Math.min(200, z + 10)); }
    if (e.ctrlKey && (e.key === '-')) { e.preventDefault(); setTextZoom((z) => Math.max(60, z - 10)); }
    if (e.ctrlKey && (e.key === '0')) { e.preventDefault(); setTextZoom(100); }
  };
  const slashKey = slashEntriesList.map((i) => i.id).join('|');
  const slashItemsRef = useRef(slashEntriesList);
  slashItemsRef.current = slashEntriesList;
  useEffect(() => {
    setSlashIndex(moveHighlight(-1, 1, slashItemsRef.current));
  }, [slashKey]);
  playerDataRef.current = { text, settings, chunks, provider };

  useEffect(() => {
    if (!services) return undefined;
    const engine = createPlayerEngine({
      getBytes: async (index) => {
        const data = playerDataRef.current;
        const chunk = data.chunks[index];
        if (chunk == null) return null;
        const key = await services.makeKey({ text: chunk, voice: data.settings.voice, provider: data.provider });
        return services.cache.get(key);
      },
      onChange: (next) => {
        // Every report reaches the progress store (Stop and reset report
        // position 0 there too). A report that changed only the position
        // must not re-render App: the seek bar and active row subscribe to
        // the store, and playerState keeps its last boundary values.
        progressStoreRef.current.set({ position: next.position, duration: next.duration });
        const prev = playerStateRef.current;
        const positionOnly = prev !== null
          && prev.total === next.total
          && prev.index === next.index
          && prev.status === next.status
          && prev.rate === next.rate
          && prev.volume === next.volume
          && prev.buffering === next.buffering
          && prev.duration === next.duration;
        if (!positionOnly) {
          playerStateRef.current = next;
          setPlayerState(next);
        }
      },
      onEvent: (message) => logEvent(message),
    });
    playerEngineRef.current = engine;
    return () => {
      engine.destroy();
      playerEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (playerEngineRef.current) playerEngineRef.current.setTotal(chunks.length);
  }, [chunks.length]);
  useEffect(() => {
    if (playerEngineRef.current) playerEngineRef.current.reset();
    mapRef.current.clear();
    setSelIcon(null);
    stopSelectionAudio();
    setChunkNotes({});
    cancelScheduler();
    resetSchedToIdle();
  }, [provider.id, settings.voice, settings.chunkSize]);
  useEffect(() => {
    const panel = textPanelRef.current;
    if (!panel) return undefined;
    const onScroll = () => setSelIcon(null);
    panel.addEventListener('scroll', onScroll, true);
    return () => panel.removeEventListener('scroll', onScroll, true);
  }, []);
  useEffect(() => {
    const sched = schedulerRef.current;
    if (!sched) return;
    const idx = playheadToSend(playerState.index, lastPlayheadRef.current, schedState.state);
    if (idx === null) return;
    lastPlayheadRef.current = idx;
    try {
      sched.setPlayhead(idx);
      logEvent('Reading position ' + (idx + 1) + ': generation follows');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
  }, [playerState.index, schedState.state]);
  // After Stop the Text panel returns to the textarea: put the caret and the
  // scroll back at the chunk that was stopped on, so tags and breaks can be
  // inserted into any chunk. No focus(): stealing focus would jump the page.
  useEffect(() => {
    const isReading = playerState.total > 0 && (playerState.status === 'playing' || playerState.status === 'paused');
    if (wasReadingRef.current && !isReading && playerState.status === 'stopped' && !editorOpen) {
      const offset = chunkStartInText(text, chunks, playerState.index);
      if (offset < 0) {
        logEvent('Could not locate chunk ' + (playerState.index + 1) + ' in the text');
      } else {
        const ta = textRef.current;
        if (ta) {
          scrollTextareaToIndex(ta, offset);
          ta.setSelectionRange(offset, offset);
          lastSelRef.current = { start: offset, end: offset };
        }
      }
    }
    wasReadingRef.current = isReading;
  }, [playerState.status, playerState.total, playerState.index, editorOpen, text, chunks]);
  useEffect(() => {
    if (settings.highlightMode === 'none') return;
    const isReading = playerState.total > 0 && (playerState.status === 'playing' || playerState.status === 'paused');
    if (!isReading) return;
    buildChunkMap(playerState.index);
  }, [settings.highlightMode, playerState.total, playerState.index, playerState.status]);

  const usablePx = usableWidth(boxWidth);
  const shown = boxWidth ? clampWidths(widths, usablePx) : widths;

  const commitWidths = (next) => {
    setWidths(next);
    if (storage && !saveWidths(storage, next)) {
      logEvent('Could not save the panel widths');
      setNotice('Could not save the panel widths in this browser.');
    }
  };

  const onHandlePointerDown = (index) => (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = { index, startX: e.clientX, start: shown, usable: usablePx, last: shown, moved: false };
    setResizing(true);
  };

  const onHandlePointerMove = (e) => {
    const r = resizeRef.current;
    if (!r) return;
    const next = resizeFromHandle(r.start, r.index, e.clientX - r.startX, r.usable);
    r.last = next;
    r.moved = true;
    setWidths(next);
  };

  const onHandlePointerUp = (e) => {
    const r = resizeRef.current;
    if (!r) return;
    resizeRef.current = null;
    setResizing(false);
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (r.moved) {
      commitWidths(r.last);
      logEvent('Resized panels');
    }
  };

  const onHandleKeyDown = (index) => (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.shiftKey ? 64 : 16;
    commitWidths(resizeFromHandle(shown, index, e.key === 'ArrowLeft' ? -step : step, usablePx));
  };


  const applyOrder = (next, message) => {
    setOrder(next);
    if (storage && !saveOrder(storage, next)) {
      logEvent('Could not save the panel order');
      setNotice('Could not save the panel order in this browser.');
    }
    logEvent(message);
  };

  const onGripDragStart = (id) => (e) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    const grip = e.currentTarget;
    if (grip) e.dataTransfer.setDragImage(grip, 12, 12);
    setTimeout(() => setDragId(id), 0);
    logEvent('Drag panel ' + id);
  };

  const onGripDragEnd = () => {
    setDragId(null);
    setDrop(null);
  };

  const onPanelDragOver = (id) => (e) => {
    if (!dragId || dragId === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const side = e.clientX < rect.left + rect.width / 2 ? 'before' : 'after';
    setDrop((d) => (d && d.id === id && d.side === side ? d : { id, side }));
  };

  const onPanelDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDrop(null);
  };

  const onPanelDrop = (id) => (e) => {
    if (!dragId) return;
    e.preventDefault();
    const side = drop && drop.id === id ? drop.side : 'before';
    const next = movePanel(order, dragId, id, side);
    setDragId(null);
    setDrop(null);
    if (next.join() === order.join()) return;
    applyOrder(next, 'Moved panel ' + dragId + ' ' + side + ' ' + id);
  };

  const onGripKeyDown = (id) => (e) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const next = stepPanel(order, id, e.key === 'ArrowLeft' ? -1 : 1);
    if (next.join() === order.join()) return;
    applyOrder(next, 'Moved panel ' + id + ' with the keyboard');
  };

  const handleFontWeightCommit = (value) => {
    if (!storage || value === settings.fontWeight) return;
    if (!saveSettings(storage, { ...settings, fontWeight: value })) {
      logEvent('Could not save the font weight');
      return;
    }
    setSettings(loadSettings(storage));
    logEvent('Font weight ' + value);
  };

  const handleLeadingCommit = (value) => {
    if (!storage || value === settings.leading) return;
    if (!saveSettings(storage, { ...settings, leading: value })) {
      logEvent('Could not save the font leading');
      return;
    }
    setSettings(loadSettings(storage));
    logEvent('Font leading ' + value);
  };

  const handleHighlightModeChange = (value) => {
    if (value !== 'words' && value !== 'sentences' && value !== 'none') return;
    if (!storage || value === settings.highlightMode) return;
    if (!saveSettings(storage, { ...settings, highlightMode: value })) {
      logEvent('Could not save the highlight mode');
      return;
    }
    setSettings(loadSettings(storage));
    setHighlightInput(value);
    logEvent('Highlight ' + value);
  };

  const handleSpellCheckChange = (value) => {
    if (typeof value !== 'boolean') return;
    if (!storage || value === settings.spellCheck) return;
    if (!saveSettings(storage, { ...settings, spellCheck: value })) {
      logEvent('Could not save the spell check setting');
      return;
    }
    setSettings(loadSettings(storage));
    setSpellCheckInput(value);
    logEvent('Spell check ' + (value ? 'on' : 'off'));
  };

  const handleDownloadFormatChange = (value) => {
    if (value !== 'mp3' && value !== 'wav') return;
    if (!storage || value === settings.downloadFormat) return;
    if (!saveSettings(storage, { ...settings, downloadFormat: value })) {
      logEvent('Could not save the download format');
      return;
    }
    setSettings(loadSettings(storage));
    setDownloadFormatInput(value);
    logEvent('Download format ' + value);
  };

  const decodeChunk = async (b) => {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) throw new Error('This browser cannot decode MP3 audio.');
    const ctx = new Ctx();
    try {
      const decoded = await ctx.decodeAudioData(b.slice().buffer);
      const channels = [];
      for (let c = 0; c < decoded.numberOfChannels; c += 1) channels.push(decoded.getChannelData(c));
      return { channels, sampleRate: decoded.sampleRate };
    } finally {
      if (typeof ctx.close === 'function') ctx.close().catch(() => {});
    }
  };

  const convertDeps = { decode: decodeChunk, encodeMp3 };

  const handleDownloadChunk = async (index) => {
    const n = index + 1;
    const fail = (msg) => {
      logEvent(msg);
      setNotice(msg);
      setChunkNotes((prev) => ({ ...prev, [index]: msg }));
    };
    if (!services) return;
    try {
      const key = await services.makeKey({ text: chunks[index], voice: settings.voice, provider });
      const bytes = await services.cache.get(key);
      if (!bytes) {
        fail(`Chunk ${n} is not ready yet: no audio in the cache.`);
        return;
      }
      const format = settings.downloadFormat === 'wav' ? 'wav' : 'mp3';
      if (format === 'mp3' && audioKind(bytes) !== 'mp3') logEvent('Encoding MP3...');
      const { bytes: out } = await convertChunk(bytes, format, convertDeps);
      const name = chunkFileName(index, chunks.length, format);
      if (typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function') {
        let handle = null;
        try {
          handle = await window.showSaveFilePicker({
            suggestedName: name,
            types: [{ description: format.toUpperCase() + ' audio', accept: { [format === 'mp3' ? 'audio/mpeg' : 'audio/wav']: ['.' + format] } }],
          });
        } catch (e) {
          if (e && e.name === 'AbortError') {
            logEvent('Download cancelled');
            return;
          }
          throw e;
        }
        const writable = await handle.createWritable();
        await writable.write(out);
        await writable.close();
      } else {
        const blob = new Blob([out], { type: format === 'mp3' ? 'audio/mpeg' : 'audio/wav' });
        downloadBlob(name, blob);
        logEvent('Save dialog not available here; used the browser download instead');
      }
      setChunkNotes((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
      logEvent(`Chunk ${n} downloaded as ${format} (${Math.round(out.byteLength / 1024)} KB)`);
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      fail(m);
    }
  };

  // The chunk rows are memoized, so the handlers they receive must be stable.
  // The latest closures live in a ref assigned every render; the wrappers are
  // created once and always call the current handler.
  const chunkActionsRef = useRef(null);
  chunkActionsRef.current = { jumpToChunk, handleRetry, handleResume, handlePause, handleCancel, handleDownloadChunk };
  const rowJump = useCallback((index) => chunkActionsRef.current.jumpToChunk(index), []);
  const rowRetry = useCallback((index) => chunkActionsRef.current.handleRetry(index), []);
  const rowResume = useCallback(() => chunkActionsRef.current.handleResume(), []);
  const rowPause = useCallback(() => chunkActionsRef.current.handlePause(), []);
  const rowCancel = useCallback(() => chunkActionsRef.current.handleCancel(), []);
  const rowDownload = useCallback((index) => chunkActionsRef.current.handleDownloadChunk(index), []);

  const handleDownloadZip = async () => {
    if (zipRunning) return;
    setZipRunning(true);
    try {
      const format = settings.downloadFormat === 'wav' ? 'wav' : 'mp3';
      const name = `voice-chunks-${format}.zip`;
      let writable = null;
      if (typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function') {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: name,
            types: [{ description: 'ZIP archive', accept: { 'application/zip': ['.zip'] } }],
          });
          writable = await handle.createWritable();
        } catch (e) {
          if (e && e.name === 'AbortError') {
            logEvent('Download cancelled');
            return;
          }
          throw e;
        }
      } else {
        logEvent('Save dialog not available here; used the browser download instead');
      }
      const ready = [];
      const skipped = [];
      for (let i = 0; i < chunks.length; i += 1) {
        if (schedState.chunks[i] && schedState.chunks[i].status === 'ready') ready.push(i);
        else skipped.push(i + 1);
      }
      const files = [];
      let processed = 0;
      for (const i of ready) {
        try {
          const key = await services.makeKey({ text: chunks[i], voice: settings.voice, provider });
          const bytes = await services.cache.get(key);
          if (!bytes) { skipped.push(i + 1); continue; }
          const { bytes: out, ext } = await convertChunk(bytes, format, convertDeps);
          files.push({ name: chunkFileName(i, chunks.length, ext), bytes: out });
        } catch (e) {
          const m = e && e.message ? e.message : 'error';
          logEvent(`Chunk ${i + 1} conversion failed: ${m}`);
        }
        processed += 1;
        if (processed % 10 === 0) logEvent(`ZIP: preparing ${processed} of ${chunks.length}`);
      }
      if (skipped.length) logEvent(`Skipped chunks ${skipped.join(', ')} (no audio)`);
      let totalBytes = 0;
      if (writable) {
        for await (const piece of zipChunks(files)) {
          await writable.write(piece);
          totalBytes += piece.length;
        }
        await writable.close();
      } else {
        const zip = createZip(files);
        totalBytes = zip.length;
        const blob = new Blob([zip], { type: 'application/zip' });
        downloadBlob(name, blob);
      }
      logEvent(`ZIP saved: ${files.length} chunks, ${Math.round(totalBytes / 1024 / 1024)} MB`);
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      logEvent(m);
    } finally {
      setZipRunning(false);
    }
  };

  const handleDownloadJoined = async () => {
    if (zipRunning || joinedRunning) return;
    setJoinedRunning(true);
    let writable = null;
    let parts = null;
    try {
      const format = settings.downloadFormat === 'wav' ? 'wav' : 'mp3';
      const name = `voice-joined.${format}`;
      if (typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function') {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: name,
            types: [{ description: format.toUpperCase() + ' audio', accept: { [format === 'mp3' ? 'audio/mpeg' : 'audio/wav']: ['.' + format] } }],
          });
          writable = await handle.createWritable();
        } catch (e) {
          if (e && e.name === 'AbortError') { logEvent('Download cancelled'); return; }
          throw e;
        }
      } else {
        parts = [];
        logEvent('Save dialog not available here; the whole file is built in memory');
      }
      const bytes0 = await services.cache.get(await services.makeKey({ text: chunks[0], voice: settings.voice, provider }));
      if (!bytes0) throw new Error('Chunk 1 has no audio in the cache.');
      const kind0 = audioKind(bytes0);
      let sampleRate0 = null;
      let channels0 = null;
      if (kind0 === 'wav') { const p = wavParts(bytes0); sampleRate0 = p.sampleRate; channels0 = p.channels; }
      else if (kind0 === 'pcm') { sampleRate0 = PCM_DEFAULT_RATE; channels0 = PCM_DEFAULT_CHANNELS; }
      const first = { kind: kind0, sampleRate: sampleRate0, channels: channels0 };
      const mode = joinMode(kind0, format);
      let perChunk = bytes0.length;
      if (mode === 'wav-stream') perChunk = wavParts(bytes0).data.length;
      else if (mode === 'mp3-encode') {
        const dataBytes = kind0 === 'wav' ? wavParts(bytes0).data.length : bytes0.length;
        perChunk = (dataBytes / (sampleRate0 * channels0 * 2)) * 16 * 1024;
      }
      logEvent(`Joined file: about ${Math.max(0, Math.round((perChunk * chunks.length) / 1024 / 1024))} MB`);
      let encoder = null;
      if (mode === 'mp3-encode') encoder = await createMp3Encoder(channels0, sampleRate0);
      let totalBytes = 0;
      if (writable && mode === 'wav-stream') await writable.write(new Uint8Array(44));
      for (let i = 0; i < chunks.length; i += 1) {
        let bytes = bytes0;
        if (i > 0) {
          const key = await services.makeKey({ text: chunks[i], voice: settings.voice, provider });
          bytes = await services.cache.get(key);
          if (!bytes) throw new Error(`Chunk ${i + 1} has no audio in the cache.`);
          const kind = audioKind(bytes);
          let sampleRate = null;
          let channels = null;
          if (kind === 'wav') { const p = wavParts(bytes); sampleRate = p.sampleRate; channels = p.channels; }
          else if (kind === 'pcm') { sampleRate = PCM_DEFAULT_RATE; channels = PCM_DEFAULT_CHANNELS; }
          sameAs(first, { kind, sampleRate, channels }, i + 1);
        }
        try {
          if (mode === 'mp3-concat') {
            const out = i === 0 ? bytes : stripId3(bytes);
            if (writable) await writable.write(out); else parts.push(out);
            totalBytes += out.length;
          } else if (mode === 'wav-stream') {
            const wav = (await convertChunk(bytes, 'wav', convertDeps)).bytes;
            const p = wavParts(wav);
            if (writable) await writable.write(p.data); else parts.push(p.data);
            totalBytes += p.data.length;
          } else {
            const wav = (await convertChunk(bytes, 'wav', convertDeps)).bytes;
            const p = wavParts(wav);
            const enc = encoder.encode(pcmToInt16Channels(p.data, p.channels));
            if (writable) await writable.write(enc); else parts.push(enc);
            totalBytes += enc.length;
          }
        } catch (e) {
          const m = e && e.message ? e.message : 'error';
          throw new Error(`Chunk ${i + 1}: ${m}`);
        }
        if ((i + 1) % 5 === 0) logEvent(`Joined: ${i + 1} of ${chunks.length}`);
      }
      if (mode === 'mp3-encode') {
        const tail = encoder.flush();
        if (writable) await writable.write(tail); else parts.push(tail);
        totalBytes += tail.length;
      }
      if (mode === 'wav-stream') {
        const header = wavHeader(totalBytes, first.channels, first.sampleRate);
        if (writable) {
          await writable.write({ type: 'seek', position: 0 });
          await writable.write(header);
        } else {
          parts.unshift(header);
        }
      }
      if (writable) {
        await writable.close();
      } else {
        const blob = new Blob(parts, { type: format === 'mp3' ? 'audio/mpeg' : 'audio/wav' });
        downloadBlob(name, blob);
      }
      logEvent(`Joined file saved: ${Math.max(0, Math.round(totalBytes / 1024 / 1024))} MB`);
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      if (writable) { try { await writable.abort(); } catch { } }
      logEvent(m);
    } finally {
      setJoinedRunning(false);
    }
  };

  const stopSelectionAudio = () => {
    const a = selAudioRef.current;
    if (a) { try { a.pause(); } catch {} try { a.src = ''; } catch {} }
    selAudioRef.current = null;
    setSelBusy(false);
  };
  const handleReadSelection = async () => {
    if (selBusy) return;
    setSelIcon(null);
    if (selAudioRef.current) { stopSelectionAudio(); return; }
    if (!selIcon) return;
    const startedAt = Date.now();
    const st = selectionReadState(selIcon.text, settings.chunkSize);
    if (!st.ok) { setNotice(st.reason); logEvent(st.reason); return; }
    setSelBusy(true);
    try {
      if (playerEngineRef.current) try { playerEngineRef.current.pause(); } catch {}
      const key = services.makeKey({ text: st.text, voice: settings.voice, provider });
      let bytes = null;
      let hit = false;
      if (hasPauses(st.text)) {
        const requestText = extractPauses(st.text).clean;
        const rawKey = services.makeKey({ text: requestText, voice: settings.voice, provider });
        let rawBytes = null;
        let rawHit = false;
        try { rawHit = await services.cache.has(rawKey); } catch { rawHit = false; }
        if (rawHit) {
          rawBytes = await services.cache.get(rawKey);
        } else {
          const r = await services.speak({ input: requestText, voice: settings.voice, provider });
          if (r && r.attempts) try { services.counter.add(r.attempts); } catch {}
          if (!r || !r.ok) { setNotice(r && r.error ? r.error.message : 'Speak failed'); return; }
          rawBytes = r.bytes;
          try { await services.cache.put(rawKey, rawBytes); } catch {}
        }
        const derived = await deriveChunkAudio(rawBytes, st.text);
        bytes = derived.bytes;
        try { await services.cache.put(key, bytes); } catch {}
      } else {
        try { hit = await services.cache.has(key); } catch { hit = false; }
        if (hit) {
          bytes = await services.cache.get(key);
        } else {
          const r = await services.speak({ input: st.text, voice: settings.voice, provider });
          if (r && r.attempts) try { services.counter.add(r.attempts); } catch {}
          if (!r || !r.ok) { setNotice(r && r.error ? r.error.message : 'Speak failed'); return; }
          bytes = r.bytes;
          try { await services.cache.put(key, bytes); } catch {}
        }
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: audioMime(bytes) }));
      const audio = new Audio(url);
      selAudioRef.current = audio;
      audio.onended = () => { URL.revokeObjectURL(url); selAudioRef.current = null; setSelBusy(false); };
      audio.onerror = () => { URL.revokeObjectURL(url); selAudioRef.current = null; setSelBusy(false); setNotice('Audio error'); };
      try {
        await audio.play();
      } catch (playErr) {
        URL.revokeObjectURL(url);
        selAudioRef.current = null;
        throw playErr;
      }
      logEvent('Read selection: ' + st.text.length + ' chars, ' + (hit ? 'cache hit' : 'cache miss') + ', ' + (Date.now() - startedAt) + ' ms');
    } catch (e) {
      setNotice(e && e.message ? e.message : String(e));
    } finally {
      setUsedToday(services.counter.count());
      setSelBusy(false);
    }
  };
  const buildChunkMap = async (index) => {
    const existing = mapRef.current.get(index);
    if (existing && (existing.state !== 'fallback' || (existing.tries || 1) >= MAP_MAX_TRIES)) {
      if (existing.state === 'fallback' && (existing.tries || 1) >= MAP_MAX_TRIES && !existing.gaveUp) {
        mapRef.current.set(index, { ...existing, gaveUp: true });
        logEvent('Highlight map chunk ' + (index + 1) + ': giving up after ' + MAP_MAX_TRIES + ' tries');
      }
      return;
    }
    const tries = existing ? (existing.tries || 1) + 1 : 1;
    mapRef.current.set(index, { state: 'building', tries });
    const data = playerDataRef.current;
    const chunk = data.chunks[index];
    if (chunk == null) { mapRef.current.delete(index); return; }
    const spoken = stripWithMap(chunk);
    try {
      if (!services) throw new Error('No services yet.');
      const key = await services.makeKey({ text: chunk, voice: data.settings.voice, provider: data.provider });
      const bytes = await services.cache.get(key);
      if (!bytes) { mapRef.current.delete(index); logEvent('Highlight map chunk ' + (index + 1) + ': no cached audio yet (estimated)'); return; }
      const { channels, sampleRate } = await decodeChunk(bytes);
      const silence = findSilences(mixToMono(channels), sampleRate);
      const weights = charWeights(spoken.text);
      const result = alignTimeMap(spoken.text, silence, { weightAt: (i) => weights[i] });
      if (result.ok) {
        mapRef.current.set(index, { state: 'ok', timeToIndex: (t) => { const k = result.timeToIndex(t); return spoken.map[Math.min(k, spoken.text.length)]; }, mapDuration: silence.duration });
        logEvent('Highlight map chunk ' + (index + 1) + ': aligned ' + result.anchors + ' of ' + result.breaks + ' breaks, ' + result.silences + ' pauses');
      } else {
        mapRef.current.set(index, { state: 'fallback', tries });
        logEvent('Highlight map chunk ' + (index + 1) + ': estimated (' + result.reason + '), try ' + tries);
      }
    } catch (e) {
      const reason = (e && e.message ? e.message : 'unknown error').slice(0, 80);
      mapRef.current.set(index, { state: 'fallback', tries });
      logEvent('Highlight map chunk ' + (index + 1) + ': estimated (' + reason + '), try ' + tries);
    }
  };

  const closeClipEditor = () => {
    editorLoadId.current += 1;
    setEditorOpen(false);
    setClipView(null);
    setEditorAudio(null);
    setEditorError('');
    setEditorLoading(false);
    setEditorAudioKey(null);
    logEvent('Clip editor closed');
  };

  useEffect(() => {
    if (editorOpen) closeClipEditor();
  }, [provider.id, settings.voice, settings.chunkSize, text]);

  const loadEditor = async (scope) => {
    const id = ++editorLoadId.current;
    setEditorLoading(true);
    setEditorError('');
    const indexes = scope === 'all' ? chunks.map((_, i) => i)
      : scope === 'ready' ? chunks.map((_, i) => i).slice(0, readyRun(readyFlags(schedState.chunks)))
      : [Number(scope.slice(6))];
    const keysUsed = [];
    const getBytes = async (index) => {
      const key = await services.makeKey({ text: chunks[index], voice: settings.voice, provider });
      const bytes = await services.cache.get(key);
      if (bytes !== null) keysUsed.push(key);
      return bytes;
    };
    try {
      const r = await loadEditorAudio({ indexes, getBytes, decode: decodeChunk, toMonoFn: toMono });
      if (id !== editorLoadId.current) return;
      setEditorAudioKey(r.audio ? audioKeyFrom(keysUsed) : null);
      setEditorAudio(r.audio);
      logEvent('Clip editor: ' + (r.audio ? r.audio.indexes.length : 0) + ' chunk(s) loaded, ' + r.skipped.length + ' without audio');
    } catch (e) {
      if (id !== editorLoadId.current) return;
      setEditorAudio(null);
      setEditorAudioKey(null);
      setEditorError(e.message);
      logEvent('Clip editor failed: ' + e.message);
    } finally {
      if (id === editorLoadId.current) setEditorLoading(false);
    }
  };

  const openClipEditor = () => {
    editorOpenerRef.current = editorTabRef.current;
    const scope = editorScopeOptions(readyFlags(schedState.chunks), editorChunkLabel)[0]?.value || 'all';
    if (playerEngineRef.current) try { playerEngineRef.current.pause(); } catch {}
    if (libraryOpen) setLibraryOpen(false);
    setEditorScope(scope);
    setClipView(null);
    setEditorOpen(true);
    logEvent('Clip editor opened');
    loadEditor(scope);
  };

  const loadMixerVoice = async (scopeId) => {
    const indexes = scopeId === 'all' ? chunks.map((_, i) => i)
      : scopeId === 'ready' ? chunks.map((_, i) => i).slice(0, readyRun(readyFlags(schedState.chunks)))
      : [Number(scopeId.slice(6))];
    const keysUsed = [];
    const getBytes = async (index) => {
      const key = await services.makeKey({ text: chunks[index], voice: settings.voice, provider });
      const bytes = await services.cache.get(key);
      if (bytes !== null) keysUsed.push(key);
      return bytes;
    };
    const r = await loadEditorAudio({ indexes, getBytes, decode: decodeChunk, toMonoFn: toMono });
    if (!r.audio) throw new Error('No chunk is ready yet. Generate at least one chunk first.');
    const seconds = r.audio.samples.length / r.audio.sampleRate;
    if (seconds > MAX_MIX_VOICE_SECONDS) {
      throw new Error('Voice is too long for the Mixer (' + Math.floor(seconds)
        + ' s, maximum 600 s). Choose a single chunk.');
    }
    logEvent('Mixer voice loaded: ' + seconds.toFixed(1) + ' s');
    return { samples: r.audio.samples, rate: r.audio.sampleRate, scopeId, offsets: r.audio.offsets, indexes: r.audio.indexes };
  };

  const pushClipToMixer = (clip) => {
    if (!clip || !clip.samples || clip.samples.length === 0 || !clip.rate) {
      const reason = 'This clip has no audio.';
      logEvent('Push to Mixer failed: ' + reason);
      return reason;
    }
    const existing = pushedVoices.find((voice) => voice.clipId === clip.clipId);
    if (existing) {
      const entry = { ...existing, samples: clip.samples, rate: clip.rate };
      setPushedVoices((prev) => prev.map((voice) => (voice.clipId === clip.clipId ? entry : voice)));
      setPushedVoiceId(entry.value);
      logEvent('Pushed ' + existing.label + ' to the Mixer voice lane');
      return null;
    }
    const label = mixerClipLabel(clip.name, clip.rowNumber, pushedVoices.map((voice) => voice.label));
    const entry = { value: 'clip:' + clip.clipId, label, clipId: clip.clipId, samples: clip.samples, rate: clip.rate };
    setPushedVoices((prev) => [entry, ...prev.filter((voice) => voice.clipId !== clip.clipId)]);
    setPushedVoiceId(entry.value);
    logEvent('Pushed ' + label + ' to the Mixer voice lane');
    return null;
  };

  const openMixer = (force) => {
    if (!force && (libraryOpen || editorOpen)) return;
    mixerOpenerRef.current = mixerTabRef.current;
    if (playerEngineRef.current) try { playerEngineRef.current.pause(); } catch {}
    setMixerOpen(true);
    logEvent('Mixer opened');
  };

  const closeMixer = () => {
    setMixerOpen(false);
    logEvent('Mixer closed');
    focusIfConnected(mixerOpenerRef.current);
  };

  const saveClipFile = async (suggestedName, mime, makeBytes) => {
    let handle = null;
    if (typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function') {
      const ext = suggestedName.slice(suggestedName.lastIndexOf('.') + 1);
      const description = mime === 'application/zip' ? 'ZIP archive'
        : mime === 'text/csv' ? 'CSV file' : ext.toUpperCase() + ' audio';
      try {
        handle = await window.showSaveFilePicker({
          suggestedName,
          types: [{ description, accept: { [mime]: ['.' + ext] } }],
        });
      } catch (e) {
        if (e && e.name === 'AbortError') {
          logEvent('Save cancelled');
          return null;
        }
        const msg = e && e.message ? e.message : 'could not open the save dialog';
        logEvent(msg);
        setNotice(msg);
        return false;
      }
    }
    try {
      const bytes = await makeBytes();
      if (handle) {
        const writable = await handle.createWritable();
        await writable.write(bytes);
        await writable.close();
      } else {
        logEvent('Save dialog not available here; used the browser download instead');
        const blob = new Blob([bytes], { type: mime });
        downloadBlob(suggestedName, blob);
      }
      return true;
    } catch (e) {
      const msg = e && e.message ? e.message : 'error';
      logEvent(msg);
      setNotice(msg);
      return false;
    }
  };

  const clipExportDeps = {
    format: settings.downloadFormat === 'wav' ? 'wav' : 'mp3',
    encode: async (mono, rate, format) => {
      if (format === 'wav') return encodeWav([mono], rate);
      return encodeMp3([floatToInt16(mono)], rate, 128, () => import('@breezystack/lamejs'));
    },
    zip: createZip,
    save: saveClipFile,
  };

  const deriveChunkAudio = async (rawBytes, text) => {
    const { channels, sampleRate } = await decodeChunk(rawBytes);
    const mono = mixToMono(channels);
    const { clean, pauses } = extractPauses(text);
    const mapped = mapPausesToSpoken(clean, pauses);
    const silence = findSilences(mono, sampleRate);
    const fine = findSilences(mono, sampleRate, { minSilence: 0.03 });
    const weights = charWeights(mapped.text);
    const align = alignTimeMap(mapped.text, silence, { weightAt: (i) => weights[i] });
    const r = applyPauses({ samples: mono, rate: sampleRate, text: mapped.text, pauses: mapped.pauses, silence, align, fineSilences: fine, options: { snapRadiusSec: 0.3 } });
    return { bytes: encodeWav([r.samples], sampleRate), report: r.report };
  };
  // Recall replaces the session, so it is blocked while audio or the editor owns playback.
  const recallWorkBlocked = playerState.status === 'playing' || playerState.status === 'paused'
    || schedState.state === 'generating' || schedState.state === 'paused';
  const recallBlockReason = recallWorkBlocked ? 'Stop reading to recall a project.'
    : (editorOpen ? 'Close the clip editor to recall a project.' : '');

  const resetForNewText = () => {
    mixerSessionRef.current = null;
    setPushedClips(null);
    if (schedulerRef.current) {
      try { schedulerRef.current.cancel(); } catch {}
      schedulerRef.current = null;
      readySeenRef.current = [];
      lastPlayheadRef.current = null;
      lastRunChunksRef.current = null;
    }
    resetSchedToIdle();
    setJobError('');
    if (playerEngineRef.current) playerEngineRef.current.reset();
    mapRef.current.clear();
    setPauseNotes({});
    setChunkNotes({});
    setSelIcon(null);
    stopSelectionAudio();
  };

  const cancelProjectConfirm = () => {
    if (confirmTimerRef.current !== null) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
    setProjectConfirm(null);
  };

  const startProjectConfirm = (next) => {
    if (confirmTimerRef.current !== null) clearTimeout(confirmTimerRef.current);
    setProjectConfirm(next);
    confirmTimerRef.current = setTimeout(() => {
      confirmTimerRef.current = null;
      setProjectConfirm(null);
    }, 8000);
  };

  const recallReason = (record) => {
    if (getProvider(providers, record.provider).id !== record.provider) return 'provider not available';
    return recallBlockReason;
  };

  const recallProject = async (record) => {
    try {
      cancelProjectConfirm();
      if (text !== '') saveCurrentProject();
      const next = { ...settings, provider: record.provider, voice: record.voice === '' ? undefined : record.voice, chunkSize: record.chunkSize > 0 ? record.chunkSize : settings.chunkSize };
      if (!saveSettings(storage, next)) {
        setNotice('Could not save the settings in this browser.');
        logEvent('Could not save the settings in this browser.');
        return;
      }
      const loaded = loadSettings(storage);
      setSettings(loaded);
      setVoiceInput(loaded.voice);
      setVoiceCustom(false);
      setChunkInput(loaded.chunkSize);
      setText(record.text);
      resetForNewText();
      const store = projectStoreRef.current;
      const current = store ? await store.list() : projectList;
      const touched = touchRecord(current, record.id, Date.now());
      const updated = touched.find((item) => item.id === record.id);
      if (store && updated) await store.put(updated);
      refreshProjectList();
      setDrawerOpen(false);
      logEvent('Recalled project: ' + record.chars + ' characters');
      setNotice('Project recalled. Press Start Reading to continue.');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
      setJobError(m);
      logEvent(m);
    }
  };

  const forgetProject = async (record) => {
    try {
      cancelProjectConfirm();
      const remaining = removeRecord(projectList, record.id);
      const store = projectStoreRef.current;
      if (store) await store.remove(record.id);
      try { await getMixStore().remove(record.id); } catch (e) { logEvent('Mixer mix remove failed: ' + (e && e.message ? e.message : 'error')); }
      setProjectList(remaining);
      refreshProjectList();
      logEvent('Project forgotten: ' + record.chars + ' characters');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
      setJobError(m);
      logEvent(m);
    }
  };

  const forgetAllProjects = async () => {
    try {
      cancelProjectConfirm();
      const store = projectStoreRef.current;
      if (store) await store.clear();
      for (const record of projectList) {
        try { await getMixStore().remove(record.id); } catch (e) { logEvent('Mixer mix remove failed: ' + (e && e.message ? e.message : 'error')); }
      }
      try { await getMixStore().remove(projectId(cleanText(text))); } catch (e) { logEvent('Mixer mix remove failed: ' + (e && e.message ? e.message : 'error')); }
      setProjectList([]);
      refreshProjectList();
      logEvent('All projects forgotten');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
      setJobError(m);
      logEvent(m);
    }
  };

  const newProjectReason = recallWorkBlocked ? 'Stop reading to start a new project.'
    : (editorOpen ? 'Close the clip editor to start a new project.' : '');

  const newProject = () => {
    try {
      if (text !== '') saveCurrentProject();
      resetForNewText();
      setText('');
      if (storage) saveText(storage, '');
      setNotice('New project started. The previous one is in Settings > Projects.');
      logEvent('New project');
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
      setJobError(m);
      logEvent(m);
    }
  };

  const cancelScheduler = () => {
    if (schedulerRef.current) {
      try { schedulerRef.current.cancel(); } catch (e) {
        logEvent('Scheduler cancel failed: ' + (e && e.message ? e.message : 'error'));
      }
      schedulerRef.current = null;
      readySeenRef.current = [];
      lastPlayheadRef.current = null;
    }
  };

  const focusIfConnected = (el) => {
    if (el && el !== document.body && el.isConnected) el.focus();
  };

  const panelClass = (id, extra) =>
    'panel ' + extra + (dragId === id ? ' dragging' : '') + (drop && drop.id === id ? ' drop-' + drop.side : '');

  const stateWord = {
    idle: 'Idle',
    generating: 'Generating',
    waiting_reset: 'Waiting for daily reset',
    paused: 'Paused',
    error: 'Error',
    done: 'Done',
    cancelled: 'Cancelled',
  }[schedState.state] || 'Idle';
  const jobLive = schedState.chunks.length > 0;
  const readyCount = schedState.chunks.filter((c) => c.status === 'ready').length;
  const notReadyChunks = [];
  for (let i = 0; i < chunks.length; i += 1) {
    if (!(schedState.chunks[i] && schedState.chunks[i].status === 'ready')) notReadyChunks.push(i + 1);
  }
  const allChunksReady = notReadyChunks.length === 0;
  const notReadyTitle = 'Chunks ' + notReadyChunks.slice(0, 5).join(', ') + (notReadyChunks.length > 5 ? ' and ' + (notReadyChunks.length - 5) + ' more' : '') + ' are not ready yet.';
  const noReadyReason = 'No chunk is ready yet. The editor opens as soon as the first chunk has audio.';
  const chunkReady = readyFlags(schedState.chunks);
  const editorScopes = editorScopeOptions(chunkReady, editorChunkLabel);
  const scopeOptions = editorOpen && !editorScopes.some((o) => o.value === editorScope) && (editorScope === 'ready' || editorScope.startsWith('chunk-'))
    ? [...editorScopes, { value: editorScope, label: editorScope === 'ready' ? 'Joined chunks' : editorChunkLabel(Number(editorScope.slice(6))) }]
    : editorScopes;
  const mixerVoiceOptions = [...editorScopes, ...pushedVoices];
  const loadMixerVoiceEntry = async (scopeId) => {
    const pushed = pushedVoices.find((voice) => voice.value === scopeId);
    if (pushed) return { samples: pushed.samples, rate: pushed.rate, scopeId };
    return loadMixerVoice(scopeId);
  };
  const canPause = jobLive && (schedState.state === 'generating' || schedState.state === 'idle');
  const canResume = ['paused', 'cancelled', 'waiting_reset', 'error'].includes(schedState.state);
  const canCancel = jobLive && ['generating', 'idle', 'paused'].includes(schedState.state);
  const pauseReason = canPause ? 'Stop making new audio. The request in progress finishes. Audio already made keeps playing.' : (!jobLive ? 'No job yet. Press Start Reading.' : 'Nothing to pause (' + stateWord + ').');
  const resumeReason = canResume ? 'Continue making audio from the chunk that is playing now.' : 'Nothing to resume (' + stateWord + ').';
  const cancelReason = canCancel ? 'Stop the job. Audio already made is kept.' : (!jobLive ? 'No job yet.' : 'Nothing to cancel (' + stateWord + ').');
  const noteState = ['paused', 'waiting_reset', 'cancelled', 'error'].includes(schedState.state);
  const firstErrChunk = schedState.chunks.find((c) => c && c.error && c.error.message);
  const firstChunkError = firstErrChunk ? (typeof firstErrChunk.error.status === 'number' ? 'HTTP ' + firstErrChunk.error.status + ': ' : '') + firstErrChunk.error.message : '';

  const reading = playerState.total > 0 && (playerState.status === 'playing' || playerState.status === 'paused');
  const readChunk = reading && chunks[playerState.index] ? chunks[playerState.index] : '';
  const editorTextIndex = editorScope.startsWith('chunk-') ? Number(editorScope.slice(6)) : null;
  const editorChunkText = editorTextIndex !== null && chunks[editorTextIndex] ? stripDirectives(chunks[editorTextIndex]) : '';
  const clipViewText = clipView && clipView.chunkIndex != null && chunks[clipView.chunkIndex]
    ? stripDirectives(chunks[clipView.chunkIndex])
    : (clipView ? clipView.text : '');
  const editorPanelShown = reading || (editorOpen && (clipView || editorChunkText));
  const editorPanelText = editorOpen && clipView ? clipViewText : (editorOpen && editorChunkText ? editorChunkText : readChunk);

  const handleVolumeChange = (value) => {
    if (playerEngineRef.current) playerEngineRef.current.setVolume(value);
  };
  const handleSpeedChange = (value) => {
    if (value !== playerState.rate) logEvent(`Speed ${value}x`);
    if (playerEngineRef.current) playerEngineRef.current.setRate(value);
  };

  const handlePlayerToggle = () => {
    if (editorOpen) {
      if (editorActionsRef.current) editorActionsRef.current.toggle();
      return;
    }
    handlePlayPause();
  };
  const handlePlayerStop = () => {
    if (mixerOpen) { mixerCtlRef.current?.stop(); return; }
    if (editorOpen) {
      if (editorActionsRef.current) editorActionsRef.current.stop();
      return;
    }
    if (playerEngineRef.current) playerEngineRef.current.stop();
  };
  const transportPlaying = (mixerOpen || editorOpen) ? panelTransport.playing : playerState.status === 'playing';
  const transportDisabled = (mixerOpen || editorOpen) ? panelTransport.total === 0 : !playerState.total;
  const handleSeekChange = useCallback((value) => {
    if (mixerOpen) { mixerCtlRef.current?.seekTo(value); return; }
    if (editorOpen) { editorActionsRef.current?.seekTo(value); return; }
    if (playerEngineRef.current) playerEngineRef.current.seek(value);
  }, [mixerOpen, editorOpen]);

  const playerControls = (
    <>
      <button
        type="button"
        className="player-control player-stop"
        onClick={handlePlayerStop}
        disabled={transportDisabled}
        title={transportDisabled ? 'No audio loaded' : 'Stop'}
        aria-label="Stop"
      ><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 6h12v12H6z"/></svg></button>
      <button
        type="button"
        className={'player-control play-primary' + (transportPlaying ? ' play-active' : '')}
        onClick={handlePlayerToggle}
        disabled={transportDisabled}
        title={transportDisabled ? 'No audio loaded' : (transportPlaying ? 'Pause' : 'Play')}
        aria-label={transportPlaying ? 'Pause' : 'Play'}
      >
        {transportPlaying
          ? <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
          : <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
      </button>
    </>
  );

  const volumeControl = (
    <div className="slider pill-slider slider-volume" style={{ '--val': playerState.volume }}>
      <input type="range" min="0" max="1" step="0.01" value={playerState.volume} onChange={(e) => handleVolumeChange(Number(e.target.value))} aria-label="Volume" />
      <span className="slider-bubble">{Math.round(playerState.volume * 100)}%</span>
    </div>
  );

  // Ctrl+wheel over the text editor zooms the text. A native non-passive
  // listener: React's root wheel listener can be passive and preventDefault
  // there logs "Unable to preventDefault inside passive event listener
  // invocation". The textarea is always mounted (display:none toggles).
  useEffect(() => {
    const ta = textRef.current;
    if (!ta) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setTextZoom((z) => Math.min(200, Math.max(60, z - e.deltaY * 0.05)));
    };
    ta.addEventListener('wheel', onWheel, { passive: false });
    return () => ta.removeEventListener('wheel', onWheel, { passive: false });
  }, []);

  return (
    <div ref={appRef} className={`app ${textFullscreen ? "text-fullscreen-mode" : ""} ${editorOpen ? "editor-mode" : ""} ${mixerOpen ? "mixer-mode" : ""} ${mixerFullscreen ? "mixer-fullscreen" : ""} ${editorOpen && studioTextOpen ? "text-drawer-open" : ""}`} onClick={(e) => { if (projectConfirm && !e.target.closest('[data-project-confirm]')) cancelProjectConfirm(); if (drawerOpen && !e.target.closest('.drawer') && !e.target.closest('.settings-btn')) { handleSaveSettings(); setDrawerOpen(false); } }} onMouseDown={(e) => { if (shortcutsOpen && !e.target.closest('.shortcuts-panel, .shortcuts-btn')) setShortcutsOpen(false); if (selIcon && !e.target.closest('.sel-speaker')) setSelIcon(null); }} onKeyDown={(e) => { if (e.key === 'Escape' && shortcutsOpen) { e.stopPropagation(); setShortcutsOpen(false); focusIfConnected(shortcutsOpenerRef.current); return; } if (e.key === 'Escape' && libraryOpen) { e.stopPropagation(); setLibraryOpen(false); return; } if (e.key === 'Escape' && mixerOpen) { const tag = e.target instanceof HTMLElement ? e.target.tagName : ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { e.target.blur(); return; } e.stopPropagation(); closeMixer(); return; } if (e.key === 'Escape' && projectConfirm) { cancelProjectConfirm(); return; } if (e.key === 'Escape') setSelIcon(null); }}>
      <header className="topbar">
        <span className="title">Voice</span>
        <span className="version">v{APP_VERSION}</span>
        <select className="provider-select" value={provider.id} onChange={(e) => handleProviderChange(e.target.value)} disabled={switchLocked} title={switchLocked ? 'Wait for the current request to finish, or press Cancel.' : 'Choose the voice provider (free models only).'} aria-label="Voice provider">
          {providers.map((p) => (<option key={p.id} value={p.id}>{providerLabel(p)}</option>))}
        </select>
        {switchLocked ? <span className="provider-reason">Wait for the request or press Cancel.</span> : null}
        <div className="studio-tabs" role="tablist" aria-label="Studio view">
            <button
              ref={mixerTabRef}
              type="button"
              role="tab"
              aria-selected={mixerOpen}
              className="studio-tab"
              disabled={!mixerOpen && (playerState.status === 'playing' || editorScopes.length === 0)}
              title={!mixerOpen ? (playerState.status === 'playing' ? 'Stop playback first.' : editorScopes.length === 0 ? noReadyReason : 'Open the Mixer to put music under the voice') : undefined}
              onClick={mixerOpen ? () => {} : () => { setStudioTextOpen(false); if (editorOpen) closeClipEditor(); if (libraryOpen) setLibraryOpen(false); openMixer(true); }}
            >
              Mixer
            </button>
            <button
              ref={editorTabRef}
              type="button"
              role="tab"
              aria-selected={editorOpen}
              className="studio-tab"
              disabled={!editorOpen && (zipRunning || joinedRunning || editorScopeOptions(readyFlags(schedState.chunks), editorChunkLabel).length === 0 || window.matchMedia('(max-width: 768px)').matches)}
              title={!editorOpen ? (window.matchMedia('(max-width: 768px)').matches ? 'The clip editor works on desktop only (window wider than 768px).' : zipRunning || joinedRunning ? 'A download is being prepared.' : editorScopes.length === 0 ? noReadyReason : 'Open the clip editor to cut the audio into separate clips') : undefined}
              onClick={editorOpen ? () => {} : () => { setStudioTextOpen(true); if (mixerOpen) closeMixer(); openClipEditor(); }}
            >
              Clip editor
            </button>
          </div>
        <span className="req-pill" title={services ? new Date(services.counter.resetAt()).toLocaleString() : ''}>
          Requests: {usedToday} / {settings.dailyLimit}
        </span>
        <button className="icon-btn library-btn" aria-label="Tag library" aria-pressed={libraryOpen} title={mixerOpen ? 'Close the Mixer first.' : editorOpen ? 'Close the clip editor first.' : (libraryOpen ? 'Close tag library' : 'Tag library')} disabled={editorOpen || mixerOpen} onClick={(e) => { e.stopPropagation(); if (editorOpen || mixerOpen) return; const opened = !libraryOpen; setLibraryOpen(opened); logEvent('Tag library panel ' + (opened ? 'opened' : 'closed')); }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16M4 12h16M4 19h10"/></svg></button>
        <button className="icon-btn shortcuts-btn" aria-label="Shortcuts" aria-expanded={shortcutsOpen} title="Shortcuts and tips (press ?)" onClick={(e) => { e.stopPropagation(); const opened = !shortcutsOpen; if (opened) shortcutsOpenerRef.current = document.activeElement; setShortcutsOpen(opened); logEvent('Shortcuts panel ' + (opened ? 'opened' : 'closed')); }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg></button>
        <button className="settings-btn" onClick={() => { if (!drawerOpen) drawerOpenerRef.current = document.activeElement; setDrawerOpen((o) => !o); }} title="Settings"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 14 2h-4a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.62 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.3-.06.62-.06.94s.02.64.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.24l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.05.23.25.4.49.4h4c.24 0 .44-.17.49-.4l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.26.1.55 0 .69-.24l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg></button>
      </header>
      {selIcon ? (() => {
        const st = selectionReadState(selIcon.text, settings.chunkSize);
        const playing = !!selAudioRef.current;
        const title = !st.ok ? st.reason : (selBusy ? 'Generating...' : (playing ? 'Stop' : 'Read selection'));
        const left = Math.max(0, Math.min(selIcon.x + 8, window.innerWidth - 40));
        const top = Math.max(0, Math.min(selIcon.y - 40, window.innerHeight - 40));
        return (
          <button type="button" className="sel-speaker" style={{ left: left, top: top }} title={title} disabled={!st.ok} onMouseDown={(e) => e.preventDefault()} onClick={handleReadSelection}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>
          </button>
        );
      })() : null}
      <div className={'columns' + (resizing ? ' resizing' : '')} ref={columnsRef} style={{ gridTemplateColumns: columnsTemplate(shown) }}>
        <section className={panelClass('text', 'text-panel')} ref={textPanelRef} style={{ gridColumn: order.indexOf('text') * 2 + 1, gridRow: 1 }} onDragOver={onPanelDragOver('text')} onDragLeave={onPanelDragLeave} onDrop={onPanelDrop('text')}>
          <div className="panel-head">
            <button type="button" className="text-panel-collapse" aria-label={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'} title={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'} aria-expanded={studioTextOpen} onClick={() => setStudioTextOpen((open) => !open)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={studioTextOpen ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg></button>
            <span className="panel-title">Text</span>
          </div>
          <div className="find-row">
            <input
              ref={findInputRef}
              className="find-input"
              type="text"
              placeholder="Find in text, or type / to insert a tag or pause"
              value={findQuery}
              disabled={reading}
              title={reading ? 'Find works when reading is stopped' : 'Find in text, or type / to insert a tag or pause'}
              aria-label="Find in text, or type / to insert a tag or pause"
              onChange={handleFindChange}
              onKeyDown={handleFindKeyDown}
            />
            <span className="find-count">{findIndex + 1} / {matches.length}</span>
            <button type="button" className="find-btn" onClick={handleFindPrev} disabled={reading || matches.length === 0} title={reading ? 'Find works when reading is stopped' : (matches.length === 0 ? (findQuery ? 'No matches' : 'Type something to find') : undefined)} aria-label="Previous match">↑</button>
            <button type="button" className="find-btn" onClick={handleFindNext} disabled={reading || matches.length === 0} title={reading ? 'Find works when reading is stopped' : (matches.length === 0 ? (findQuery ? 'No matches' : 'Type something to find') : undefined)} aria-label="Next match">↓</button>
            {findQuery ? <button type="button" className="find-clear" onClick={handleFindClear} disabled={reading} title="Clear find query" aria-label="Clear find query">×</button> : null}
            {slash.active ? (
              <div className="slash-menu" role="listbox">
                {!slashFiltering ? (
                  <div className="slash-tabs">
                    {slashGroups.map((group, gi) => (
                      <button
                        key={group}
                        type="button"
                        role="option"
                        aria-selected={gi === slashIndex}
                        className={slashCategory === group ? 'active' : ''}
                        onMouseDown={(e) => { e.preventDefault(); handleSlashEntry({ kind: 'group', group }, slashFromText); }}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                ) : null}
                {slashGridItems.length ? (
                  <div className="slash-grid">
                    {slashEntriesList.map((item, i) => item.kind === 'group' ? null : (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={i === slashIndex}
                        className={i === slashIndex ? 'active' : ''}
                        disabled={item.disabled}
                        title={item.disabled ? item.reason : undefined}
                        onMouseDown={(e) => { e.preventDefault(); handleSlashEntry(item, slashFromText); }}
                      >
                        {item.label}
                        {item.note ? <span className="slash-note">{item.note}</span> : null}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="slash-hint">Choose a category, or keep typing to filter.</div>
                )}
                <div className="slash-hint">{slash.hint}</div>
              </div>
            ) : null}
          </div>
          <textarea ref={textRef} value={text} spellCheck={settings.spellCheck} onChange={(e) => { setText(e.target.value); setSelectedChars(0); syncEditorSlash(e.target); }} onSelect={(e) => { const s = e.target.selectionStart; const t = e.target.selectionEnd; lastSelRef.current = { start: s, end: t }; setSelectedChars(t > s ? t - s : 0); syncEditorSlash(e.target); }} onMouseUp={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; const ex = e.clientX; const ey = e.clientY; setTimeout(() => { const ta = e.target; const s = ta.selectionStart; const t = ta.selectionEnd; const sel = t > s ? ta.value.slice(s, t) : ''; if (!sel) { setSelIcon(null); return; } const p = selectionTopRight(ta) || { x: ex, y: ey }; setSelIcon({ x: p.x, y: p.y, text: sel }); }, 0); }} style={{ fontSize: `${textZoom}%`, display: editorPanelShown ? 'none' : undefined }} onKeyDown={handleEditorKeyDown} onDragOver={(e) => { e.preventDefault(); setTextDropActive(true); }} onDragEnter={(e) => { e.preventDefault(); setTextDropActive(true); }} onDragLeave={() => setTextDropActive(false)} onDrop={handleDropFile} onKeyUp={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; syncEditorSlash(e.target); }} onBlur={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; setEditorSlash(null); }} className={[textDropActive ? 'drop-active' : '', flashTag ? 'tag-flash' : ''].filter(Boolean).join(' ')} />
          {editorPanelShown ? (
            <TextReadView chunk={editorPanelText} mode={editorOpen && (clipView || editorTextIndex !== null) ? 'none' : settings.highlightMode} engineRef={playerEngineRef} chunkIndex={reading ? playerState.index : 0} mapRef={mapRef} textZoom={textZoom} onZoom={setTextZoom} onSelectText={setSelectedChars} onSelectIcon={setSelIcon} staticRange={editorOpen && clipView ? { start: clipView.start, end: clipView.end } : null} />
          ) : null}
          <div className="row">
            <button onClick={handleStart} disabled={!canStart} className="start-btn start-text-btn" style={{ minWidth: '300px' }}>
              <svg className="start-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              <span className="start-label">Start Reading</span>
            </button>
            <span style={{ flex: 1 }} />
            <div className="stats">
              <span>{plural(stats.characters, 'character')}</span>
              <span>{plural(stats.pages, 'page')}</span>
              <span>{plural(stats.chunks, 'chunk')}</span>
            </div>
            <button className="icon-btn" title="Load file (.txt .md)" aria-label="Load file" onClick={() => fileInputRef.current && fileInputRef.current.click()}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg></button>
            <button className="icon-btn" title="Clear text" aria-label="Clear text" onClick={handleClearText}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
            <button className="icon-btn" title="Fullscreen text (Ctrl+Shift+Space)" aria-label="Toggle text fullscreen" onClick={() => setTextFullscreen((v) => !v)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
          <input ref={fileInputRef} type="file" accept=".txt,.md,text/plain" style={{display:"none"}} onChange={handleLoadFile} />
          </div>
          {startReason ? <div className="reason">{startReason}</div> : null}
          {textFullscreen ? (
            <button className="icon-btn fullscreen-exit" title="Exit fullscreen (Ctrl+Shift+Space)" aria-label="Exit text fullscreen" onClick={(e) => { e.stopPropagation(); setTextFullscreen(false); }}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button>
          ) : null}
          {textFullscreen ? (
            <button type="button" className={'icon-btn fullscreen-play' + (transportPlaying ? ' play-active' : '')} onClick={handlePlayerToggle} disabled={transportDisabled} title={transportDisabled ? 'No audio loaded' : (transportPlaying ? 'Pause' : 'Play')} aria-label={transportPlaying ? 'Pause' : 'Play'}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">{transportPlaying ? <path d="M6 5h4v14H6zM14 5h4v14h-4z"/> : <path d="M8 5v14l11-7z"/>}</svg></button>
          ) : null}
        </section>
        <section className={panelClass('reader', 'reader-panel') + (editorOpen ? ' editor-open' : '') + (libraryOpen && !editorOpen ? ' library-open' : '') + (mixerOpen ? ' mixer-open' : '')} style={{ gridColumn: mixerOpen ? '1 / -1' : order.indexOf('reader') * 2 + 1, gridRow: 1 }} onDragOver={onPanelDragOver('reader')} onDragLeave={onPanelDragLeave} onDrop={onPanelDrop('reader')}>
                  <div className="panel-head studio-head">
                    <div className="studio-head-left">
                      <span className="grip" role="button" tabIndex={0} draggable="true" title="Drag to move this panel. Keyboard: Alt+Left or Alt+Right." aria-label="Move the Reader panel" onDragStart={onGripDragStart('reader')} onDragEnd={onGripDragEnd} onKeyDown={onGripKeyDown('reader')} />
                      <div className="reader-head-titles">
                        <div className="reader-head-line">
                          <span className="panel-title">Reader</span>
                          <span className="now" style={{color:"var(--accent)"}}>{voiceLabel(provider, settings.voice)}</span>
                        </div>
                        {editorOpen ? <span className="editor-subtitle">Clip Editor</span> : null}
                        {libraryOpen && !editorOpen ? <span className="editor-subtitle">Tag Library</span> : null}
                        {mixerOpen ? <span className="editor-subtitle">Mixer</span> : null}
                        {editorOpen && schedState.state === 'generating' && (editorScope === 'ready' || editorScope.startsWith('chunk-')) ? <span className="editor-subtitle">Generation continues. Cuts on a partial scope are saved for that scope only.</span> : null}
                      </div>
                    </div>
                    {mixerOpen || editorOpen ? (
                      <div className="studio-head-actions">
                          <span className="reader-head-slot" ref={setHeadSlot}></span>
                          {editorOpen && libraryOpen ? (<button type="button" className="close-editor-btn" style={{ marginLeft: 'auto' }} onClick={() => { setLibraryOpen(false); }} aria-label="Close tag library" title="Close tag library">Close</button>) : null}
                          <button type="button" className="close-editor-btn" onClick={mixerOpen ? closeMixer : () => { closeClipEditor(); focusIfConnected(editorOpenerRef.current); }} aria-label={mixerOpen ? 'Close mixer' : 'Close editor'} title={mixerOpen ? 'Close mixer' : 'Close editor'}>Close</button>
                        </div>
                    ) : libraryOpen && !editorOpen ? (
                      <div className="studio-head-actions">
                        <button type="button" className="close-editor-btn" style={{ marginLeft: 'auto' }} onClick={() => { setLibraryOpen(false); }} aria-label="Close tag library" title="Close tag library">Close</button>
                      </div>
                    ) : (
                      <></>
                    )}
                  </div>
                  {mixerOpen ? (
                    <MixerErrorBoundary onClose={closeMixer} onError={(error) => logEvent('Mixer error: ' + (error && error.message ? error.message : String(error)))}>
                      <MixerPanel scopeOptions={mixerVoiceOptions} loadVoice={loadMixerVoiceEntry} selectedVoice={pushedVoiceId} logEvent={logEvent} controlRef={mixerCtlRef} onTransport={setPanelTransport} volume={playerState.volume} headSlot={headSlot} saveFile={saveClipFile} downloadFormat={settings.downloadFormat === 'wav' ? 'wav' : 'mp3'} sessionRef={mixerSessionRef} chunkTexts={chunks} pushedClips={pushedClips ? pushedClips.clips : []} pushedClipsRate={pushedClips ? pushedClips.rate : null} projectId={projectId(cleanText(text))} pushedClipsScope={pushedClips ? pushedClips.scopeValue : null} mixerFullscreen={mixerFullscreen} mixerFullscreenError={mixerFullscreenError} onToggleMixerFullscreen={toggleMixerFullscreen} onVideoAvailabilityChange={setMixerHasVideo} />
                    </MixerErrorBoundary>
                  ) : ! (libraryOpen && !editorOpen) ? (
                    <>
                      <div className="chunk-list">
                        {chunks.map((c, i) => {
                          const entry = schedState.chunks[i];
                          const status = entry ? entry.status : 'queued';
                          const entryError = entry ? entry.error : null;
                          const active = i === activeRowIndex(playerState);
                          const progress = status === 'queued' || status === 'generating'
                            ? 0
                            : 100;
                          return active ? (
                            <ActiveChunkRow
                              key={i}
                              store={progressStoreRef.current}
                              index={i}
                              text={c}
                              status={status}
                              errorStatus={entryError && typeof entryError.status === 'number' ? entryError.status : null}
                              errorMessage={entryError ? entryError.message : null}
                              isActive={active}
                              showTransport={active && (reading || schedState.state === 'generating' || schedState.state === 'paused')}
                              canPause={canPause}
                              canResume={canResume}
                              canCancel={canCancel}
                              pauseReason={pauseReason}
                              resumeReason={resumeReason}
                              cancelReason={cancelReason}
                              note={chunkNotes[i]}
                              pauseNote={pauseNotes[i]}
                              onJump={rowJump}
                              onRetry={rowRetry}
                              onResume={rowResume}
                              onPause={rowPause}
                              onCancel={rowCancel}
                              onDownload={rowDownload}
                            />
                          ) : (
                            <ChunkRow
                              key={i}
                              index={i}
                              text={c}
                              status={status}
                              errorStatus={entryError && typeof entryError.status === 'number' ? entryError.status : null}
                              errorMessage={entryError ? entryError.message : null}
                              isActive={active}
                              progress={progress}
                              showTransport={active && (reading || schedState.state === 'generating' || schedState.state === 'paused')}
                              canPause={canPause}
                              canResume={canResume}
                              canCancel={canCancel}
                              pauseReason={pauseReason}
                              resumeReason={resumeReason}
                              cancelReason={cancelReason}
                              note={chunkNotes[i]}
                              pauseNote={pauseNotes[i]}
                              onJump={rowJump}
                              onRetry={rowRetry}
                              onResume={rowResume}
                              onPause={rowPause}
                              onCancel={rowCancel}
                              onDownload={rowDownload}
                            />
                          );
                        })}
                      </div>
                      {editorOpen ? (<ClipEditor audio={editorAudio} loading={editorLoading} error={editorError} scopeValue={editorScope} scopeOptions={scopeOptions} onScopeChange={(v) => { setEditorScope(v); setClipView(null); loadEditor(v); }} chunkTexts={chunks} audioKey={editorAudioKey} clipExportDeps={clipExportDeps} headSlot={headSlot} onClipView={setClipView} speed={playerState.rate} volume={playerState.volume} transportRef={editorActionsRef} onTransportState={setPanelTransport} onPushClip={pushClipToMixer} onSendToMixer={setPushedClips} />) : null}
                    </>
                  ) : (
                    <LibraryPanel base={import.meta.env.BASE_URL} rootOverride={libraryRootOverride} onClose={() => setLibraryOpen(false)} onInsert={insertSlashItem} reading={reading} onLog={logEvent} onStopSelection={stopSelectionAudio} mainActive={playerState.status === 'playing'} selectionActive={selBusy} />
                  )}
                  {(jobError || (noteState && !(editorOpen && schedState.state === 'cancelled'))) && !mixerOpen ? (
                    <div className={'job-note' + (jobError || schedState.state === 'error' ? ' job-note-error' : '')}>
                      {jobError ? <span>{jobError}</span> : <span>{schedState.state === 'cancelled' ? 'CANCELLED' : 'PAUSED (chunk #' + (schedState.chunks.findIndex((c) => c && c.status !== 'ready') + 1 || playerState.index + 1) + ')'}{schedState.state === 'waiting_reset' ? ' - ' + new Date(schedState.resetAt).toLocaleString() : ''}{schedState.state === 'error' && schedState.note ? ' - ' + schedState.note : (schedState.state === 'error' && firstChunkError ? ' - ' + firstChunkError : '')}</span>}
                      {canResume && !editorOpen ? <div className="reader-actions"><button disabled={!canResume} title={resumeReason} onClick={handleResume}>Resume</button></div> : null}
                    </div>
                  ) : null}
                  {! (libraryOpen && !editorOpen) && !mixerOpen ? (
                    <>
                      <div className="reader-card">
                        <div className="card-label">Download</div>
                        <div className="reader-actions">
                          <button onClick={handleDownloadZip} disabled={zipRunning || joinedRunning || readyCount === 0} title={zipRunning || joinedRunning ? 'A download is being prepared.' : readyCount === 0 ? 'No chunk has audio in the cache yet.' : 'Download the ready chunks as one ZIP.'}>All chunks</button>
                          <button onClick={handleDownloadJoined} disabled={zipRunning || joinedRunning || !allChunksReady} title={zipRunning || joinedRunning ? 'A download is being prepared.' : allChunksReady ? 'Download the whole text as one joined audio file.' : notReadyTitle}>All joined</button>
                        </div>
                      </div>
                    </>
                  ) : null}
                </section>
                <div className="col-handle" role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize the two panels" title="Drag to resize. Keyboard: Left or Right arrow, Shift for bigger steps." style={{ gridColumn: 2, gridRow: 1 }} onPointerDown={onHandlePointerDown(0)} onPointerMove={onHandlePointerMove} onPointerUp={onHandlePointerUp} onPointerCancel={onHandlePointerUp} onKeyDown={onHandleKeyDown(0)} />
      </div>
      <footer className="playerbar">
        <button onClick={handleStart} disabled={!canStart} className="start-btn start-bar-btn" title={startReason || 'Start Reading'}><svg className="start-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span className="start-label">Start Reading</span></button>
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
        <span style={{flex:1,textAlign:'center'}}>{notice}</span>
      </footer>
        <aside className={drawerOpen ? 'drawer open' : 'drawer'}>
          <div className="drawer-header">
            <h3>Settings</h3>
            <span className="req-pill mobile-only" title={services ? new Date(services.counter.resetAt()).toLocaleString() : ''}>
              Requests: {usedToday} / {settings.dailyLimit}
            </span>
            <button className="close-btn" onClick={() => { setDrawerOpen(false); focusIfConnected(drawerOpenerRef.current); }} aria-label="Close settings" title="Close settings">×</button>
          </div>
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">API key</span></div>
              <input className="api-key-input" type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="••••••••" aria-label="API key" />
            </div>
            <div className="settings-row buttons-row">
              <div className="row">
                <button className="btn-primary" onClick={handleSaveKey}>Save</button>
                <button className="btn-danger" onClick={handleClearKey}>Clear</button>
              </div>
            </div>
          </section>
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Provider</span></div>
              <div className="segmented-text-picker wide-lg">
                <TextToggle
                  onClick={() => handleProviderChange('fish')}
                  selected={provider.id === 'fish'}
                  disabled={switchLocked}
                  title={switchLocked ? 'Wait for the current request to finish, or press Cancel.' : 'Fish 2.1'}
                  ariaLabel="Fish 2.1"
                >
                  Fish 2.1
                </TextToggle>
                <TextToggle
                  onClick={() => handleProviderChange('fish-s3')}
                  selected={provider.id === 'fish-s3'}
                  disabled={switchLocked}
                  title={switchLocked ? 'Wait for the current request to finish, or press Cancel.' : 'Fish 3'}
                  ariaLabel="Fish 3"
                >
                  Fish 3
                </TextToggle>
                <TextToggle
                  onClick={() => handleProviderChange('heygen')}
                  selected={provider.id === 'heygen'}
                  disabled={switchLocked}
                  title={switchLocked ? 'Wait for the current request to finish, or press Cancel.' : 'HeyGen'}
                  ariaLabel="HeyGen"
                >
                  HeyGen
                </TextToggle>
              </div>
            </div>
            {switchLocked ? <span className="provider-reason">Wait for the request or press Cancel.</span> : null}
            <div className="settings-row voice-row">
              <div className="row-text"><span className="row-label">Voice ({voiceRowLabel})</span></div>
              {namedVoices.length ? (
                <>
                  <select value={voiceSelectValue} onChange={(e) => handleVoiceSelect(e.target.value)} aria-label="Voice" className="short-input voice-select">
                    <option value="">Random (chunk)</option>
                    {namedVoices.map((v) => (<option key={v.id} value={v.id}>{v.name}</option>))}
                    <option value="__custom__">Custom ID...</option>
                  </select>
                  {voiceIsCustom ? (
                    <input type="text" value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} aria-label="Voice ID" className="short-input voice-custom" placeholder="Paste a voice ID" />
                  ) : null}
                </>
              ) : plainVoices.length ? (
                <select value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} aria-label="Voice" className="short-input voice-select">
                  {plainVoices.map((v) => (<option key={v} value={v}>{v}</option>))}
                </select>
              ) : (
                <input type="text" value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} aria-label="Voice" className="short-input voice-select" placeholder="Default voice" />
              )}
            </div>
          </section>
          <section className="settings-card">
            <div className="settings-row duo">
              <div className="row-text"><span className="row-label">Chunk size</span></div>
              <input type="number" value={chunkInput} onChange={(e) => setChunkInput(e.target.value)} className="tiny-input" aria-label="Chunk size" />
              <div className="row-text"><span className="row-label">Lookahead</span></div>
              <input type="number" value={lookInput} onChange={(e) => setLookInput(e.target.value)} className="tiny-input" aria-label="Lookahead" />
            </div>
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Daily limit</span></div>
              <div className="segmented-text-picker">
                <TextToggle
                  onClick={() => setDailyInput(50)}
                  selected={dailyInput === 50}
                  title="50 requests per day"
                  ariaLabel="50 requests per day"
                >
                  50
                </TextToggle>
                <TextToggle
                  onClick={() => setDailyInput(1000)}
                  selected={dailyInput === 1000}
                  title="1000 requests per day (needs $10 lifetime credit)"
                  ariaLabel="1000 requests per day"
                >
                  1000
                </TextToggle>
              </div>
            </div>
            <div className="footnote">1000 needs $10 of lifetime credit purchases on OpenRouter. The app cannot check this.</div>
          </section>
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Font weight</span></div>
              <FontWeightControl initial={settings.fontWeight} onCommit={handleFontWeightCommit} />
            </div>
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Font leading</span></div>
              <LeadingControl initial={settings.leading} onCommit={handleLeadingCommit} />
            </div>
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Highlight</span></div>
              <div className="segmented-text-picker wide-lg">
                <TextToggle
                  onClick={() => handleHighlightModeChange('none')}
                  selected={highlightInput === 'none'}
                  title="No highlight"
                  ariaLabel="No highlight"
                >
                  None
                </TextToggle>
                <TextToggle
                  onClick={() => handleHighlightModeChange('words')}
                  selected={highlightInput === 'words'}
                  title="Highlight words"
                  ariaLabel="Highlight words"
                >
                  Words
                </TextToggle>
                <TextToggle
                  onClick={() => handleHighlightModeChange('sentences')}
                  selected={highlightInput === 'sentences'}
                  title="Highlight sentences"
                  ariaLabel="Highlight sentences"
                >
                  Sentences
                </TextToggle>
              </div>
            </div>
            <div className="settings-row mobile-hide">
              <div className="row-text"><span className="row-label">Spell check</span></div>
              <div className="check-row spell-control">
                <label className="switch">
                  <input type="checkbox" checked={spellCheckInput} onChange={(e) => handleSpellCheckChange(e.target.checked)} aria-label="Spell check" />
                  <span className="slider" />
                </label>
              </div>
            </div>
          </section>
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Download format</span></div>
              <div className="segmented-text-picker wide">
                <TextToggle
                  onClick={() => handleDownloadFormatChange('wav')}
                  selected={downloadFormatInput === 'wav'}
                  title="WAV format"
                  ariaLabel="WAV format"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                  <span>WAV</span>
                </TextToggle>
                <TextToggle
                  onClick={() => handleDownloadFormatChange('mp3')}
                  selected={downloadFormatInput === 'mp3'}
                  title="MP3 format"
                  ariaLabel="MP3 format"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                  <span>MP3</span>
                </TextToggle>
              </div>
            </div>
          </section>
          <section className="settings-card projects-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Projects</span></div>
              <button type="button" className="btn-primary project-btn" disabled={!!newProjectReason} title={newProjectReason || 'Save the current text and start a new project.'} onClick={newProject}>New project</button>
            </div>
            {projectList.length === 0 ? (
              <div className="footnote">No saved projects yet. A project is saved when you press Start Reading.</div>
            ) : (
              <div className="project-list">
                {projectList.map((record) => {
                  const cached = projectCacheCounts[record.id];
                  const source = getProvider(providers, record.provider);
                  const unavailable = source.id !== record.provider;
                  const reason = recallReason(record);
                  return (
                    <div className="settings-row project-row" key={record.id}>
                      <div className="row-text">
                        <span className="row-label">{record.title}</span>
                        <span className="helper">{formatDate(record.savedAt)} · {record.chars} characters · {providerLabel(source)} · {record.voice || 'default voice'}</span>
                        <span className="helper">{unavailable ? 'provider not available' : (cached ? (cached.error ? cached.error : 'audio cached ' + cached.hit + '/' + cached.total) : 'checking...')}</span>
                        {reason ? <span className="helper project-reason">{reason}</span> : null}
                      </div>
                      <div className="project-actions">
                        <button type="button" className="btn-secondary project-btn" disabled={!!reason} title={reason || 'Replace the current text with this project.'} onClick={() => recallProject(record)}>Recall</button>
                        <button type="button" className="btn-danger project-btn" onClick={() => forgetProject(record)}>Forget</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="project-foot">
              <div className="footnote project-cache-line">Audio cache: {(cacheSize / 1024 / 1024).toFixed(2)} MB</div>
              <div className="project-foot-row">
                <button type="button" className="btn-danger" disabled={!projectList.length} title={projectList.length ? 'Remove every saved project. Audio stays in the cache.' : 'No saved projects to forget.'} onClick={() => startProjectConfirm({ kind: 'forgetAll', id: null })}>Forget all</button>
                <button type="button" className="btn-danger" onClick={handleClearCache}>Clear cache</button>
              </div>
              <div className="footnote projects-note" data-project-confirm="">
                {projectConfirm && projectConfirm.kind === 'forgetAll' ? (
                  <span className="project-confirm">
                    <span className="helper">{'Forget all ' + projectList.length + ' projects? Audio stays in the cache.'}</span>
                    <button type="button" className="btn-danger project-btn" onClick={forgetAllProjects}>Forget all</button>
                    <button type="button" className="btn-secondary project-btn" onClick={cancelProjectConfirm}>Keep</button>
                  </span>
                ) : 'Stored in this browser only.'}
              </div>
            </div>
          </section>
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Tag library</span></div>
            </div>
            <div className="settings-row">
              <input className="short-input api-key-input" type="text" value={libraryRootInput} onChange={(e) => setLibraryRootInput(e.target.value)} placeholder={'Default: ' + defaultLibraryRoot} aria-label="Samples location" />
            </div>
            <div className="settings-row buttons-row">
              <div className="row">
                <button className="btn-primary" onClick={handleLibraryRootSave}>Save</button>
                <button className="btn-secondary" disabled={!libraryRootOverride} title={libraryRootOverride ? 'Use the default samples location.' : 'Already using the default location.'} onClick={handleLibraryRootReset}>Reset</button>
              </div>
            </div>
            {libraryRootError ? <div className="err">{libraryRootError}</div> : null}
          </section>
          <div className="settings-footer">
            <button className="btn-primary footer-save" onClick={() => { handleSaveSettings(); setDrawerOpen(false); focusIfConnected(drawerOpenerRef.current); }}>Save settings</button>
          </div>
        </aside>
      <div className={statusIsError ? 'statusbar err' : 'statusbar'} onClick={() => setShowEvents((v) => !v)}>
        {events[0] || 'ready'}
        {selectedChars > 0 ? <span className="status-selected">Selected: {selectedChars} chars</span> : null}
      </div>
      {showEvents ? (
        <div className="eventlist">
          {events.map((e, i) => (<div key={i}>{e}</div>))}
        </div>
      ) : null}
      {shortcutsOpen ? <ShortcutsPanel view={editorOpen ? 'editor' : (mixerOpen ? 'mixer' : (textFullscreen ? 'text' : 'general'))} onClose={() => { setShortcutsOpen(false); focusIfConnected(shortcutsOpenerRef.current); }} /> : null}
    </div>
  );
}
