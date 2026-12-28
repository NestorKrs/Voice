import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { APP_VERSION } from './version.js';
import { loadSettings, saveSettings, loadText, saveText, hasKey, saveKey, clearKey, clearKeyOutcome } from './settingsStore.js';
import { computeStats } from './textStats.js';
import { chunkText, cleanText } from './textPipeline.js';
import { selectionReadState } from './selectionSpeech.js';
import { findMatches, nextIndex } from './textFind.js';
import { scrollTextareaToIndex } from './textScroll.js';
import { chunkStartInText } from './chunkOffset.js';
import { charWeights } from './highlight.js';
import { findSilences } from './silenceMap.js';
import { alignTimeMap } from './alignMap.js';
import { extractPauses, hasPauses } from './pauseMarkers.js';
import { applyPauses, mapPausesToSpoken } from './pauseApply.js';
import { createScheduler } from './scheduler.js';
import { resumeDecision } from './resumePlan.js';
import { stripWithMap, stripDirectives } from './directives.js';
import { createServices } from './wiring.js';
import { createPlayerEngine } from './playerEngine.js';
import { createProgressStore } from './progressStore.js';
import { newlyReady, readyFlags, playheadToSend } from './followPlayback.js';
import { readyRun, editorScopeOptions } from './editorScopes.js';
import { partOptions, preferredPart } from './scopeParts.js';
import { RATES, activeRowIndex } from './playerCore.js';
import { allProviders, loadCustomProviders, getProvider, providerLabel, directiveSupport, voiceLabel } from './providers.js';
import { modelShortLabel, modelStoredVoices } from './modelsModel.js';
import { fetchKokoroVoices } from './kokoro.js';
import { parseSlashInput, moveHighlight, slashGroupNames, slashEntries, slashContext } from './slashMenu.js';
import { insertAt } from './directives.js';
import { PCM_DEFAULT_RATE, PCM_DEFAULT_CHANNELS, audioMime } from './audioFormat.js';
import { chunkFileName, audioKind, convertChunk, encodeWav } from './chunkDownload.js';
import { createMp3Encoder, encodeMp3, pcmToInt16Channels, floatToInt16 } from './mp3Encoder.js';
import { createZip, zipChunks } from './zipStore.js';
import { stripId3, wavHeader, wavParts, joinMode, sameAs } from './joinAudio.js';
import { DEFAULT_ORDER, movePanel, stepPanel, loadOrder, saveOrder } from './panelLayout.js';
import { DEFAULT_WIDTHS, clampWidths, usableWidth, resizeFromHandle, columnsTemplate, editorSplitWidths, loadWidths, saveWidths } from './panelWidths.js';
import { textFileRejection } from './fileTypes.js';
import { FontWeightControl, LeadingControl, TextToggle } from './DisplayControls.jsx';
import { ShortcutsPanel } from './ShortcutsPanel.jsx';
import { nudgeTarget } from './seekNudge.js';
import ClipEditor from './ClipEditor.jsx';
import ChunkStrip from './ChunkStrip.jsx';
import { ChunkFailure } from './ChunkStrip.jsx';
import DownloadMenu from './DownloadMenu.jsx';
import { TextReadView } from './TextReadView.jsx';
import PlayerBar from './PlayerBar.jsx';
import LibraryPanel from './LibraryPanel.jsx';
import ModelsPanel from './ModelsPanel.jsx';
import MixerPanel from './MixerPanel.jsx';
import ProjectsCard from './ProjectsCard.jsx';
import { ApiKeyCard } from './ApiKeyCard.jsx';
import { ChunkSizeCard } from './ChunkSizeCard.jsx';
import { TextIconRow } from './TextIconRow.jsx';
import DownloadFormatCard from './DownloadFormatCard.jsx';
import StatusBar from './StatusBar.jsx';
import { MixerErrorBoundary } from './MixerErrorBoundary.jsx';
import { STORE_KEY, audioKeyFrom } from './clipMarkerStore.js';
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

const SETTINGS_TABS = [
  { id: 'reading', label: 'Reading' },
  { id: 'audio', label: 'Audio' },
  { id: 'projects', label: 'Projects' },
  { id: 'setup', label: 'Setup' },
];

export default function App() {
  const [text, setText] = useState(() => (storage ? loadText(storage) : ''));
  const [settings, setSettings] = useState(() => (storage ? loadSettings(storage) : { voice: '', chunkSize: 2000, lookahead: 2, dailyLimit: 50, highlightMode: 'words' }));
  const [keySet, setKeySet] = useState(() => (storage ? hasKey(storage) : false));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('reading');

  // Escape closes Settings even when a view owns the keydown first; the
  // capture listener runs before the view handlers and only touches the drawer.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      const el = event.target instanceof HTMLElement ? event.target : null;
      const field = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (field) { if (el.closest('.drawer')) el.blur(); return; }
      event.stopPropagation();
      setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [drawerOpen]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [modelsOpen, setModelsOpen] = useState(false);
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
  const [kokoroVoices, setKokoroVoices] = useState([]);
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
  const [, setPauseNotes] = useState({});
  const [chunkNotes, setChunkNotes] = useState({});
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
  const [findOpen, setFindOpen] = useState(false);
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
  const slideTimerRef = useRef(null);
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
  const editorOpenRef = useRef(false);
  useEffect(() => { editorOpenRef.current = editorOpen; }, [editorOpen]);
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
  const editorCacheRef = useRef(null);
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

  useEffect(() => () => {
    if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
  }, []);

  const stats = useMemo(() => computeStats({ text, chunkSize: settings.chunkSize, usedToday, dailyLimit: settings.dailyLimit }), [text, settings.chunkSize, usedToday, settings.dailyLimit]);
  const providers = allProviders(customProviders);
  const provider = getProvider(providers, settings.provider);
  const support = directiveSupport(provider);
  // Kokoro voices are fetched from the local server; Fish and HeyGen are static.
  const textSlash = editorSlash ? parseSlashInput(editorSlash.query, support) : null;
  const slashFromText = !!(textSlash && textSlash.active);
  const slash = slashFromText ? textSlash : { active: false, items: [], hint: '' };
  const slashInput = slashFromText ? editorSlash.query : '';
  const slashItems = slash.items;
  const slashFiltering = slashInput.slice(1).trim() !== '';
  const slashGroups = slashGroupNames(slashItems);
  const slashEntriesList = slashEntries(slashItems, slashInput.slice(1), slashCategory);
  const slashGridItems = slashEntriesList.filter((item) => item.kind !== 'group');

  // Fetch Kokoro voices from the local server when Kokoro is selected.
  useEffect(() => {
    if (provider.id !== 'kokoro') return;
    let cancelled = false;
    fetchKokoroVoices().then((voices) => {
      if (!cancelled) {
        setKokoroVoices(voices);
      }
    }).catch((e) => {
      if (!cancelled) {
        const msg = e && e.message ? e.message : 'Kokoro is not reachable';
        setJobError(msg);
        logEvent(msg);
      }
    });
    return () => { cancelled = true; };
  }, [provider.id]);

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
          const p = getProvider(allProviders(customProviders), record.provider);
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
  }, [drawerOpen, projectList, cacheSize, customProviders]);

  const canStart = !editorOpen && !mixerOpen && text.trim() !== '' && (provider.id === 'kokoro' || keySet) && usedToday < settings.dailyLimit;
  const editorChunkLabel = (i) => 'Part ' + (i + 1);
  const startReason = editorOpen
    ? 'Close the clip editor before starting to read.'
    : mixerOpen
    ? 'Close the Mixer first.'
    : !text.trim()
    ? 'Paste some text first.'
    : !keySet && provider.id !== 'kokoro'
    ? 'Set an API key in Settings.'
    : usedToday >= settings.dailyLimit
    ? 'Daily limit reached.'
    : '';

  const resetSchedToIdle = () => {
    setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] });
  };

  const handleProviderChange = (id, voice) => {
    if (id === provider.id && voice === settings.voice) return;
    const next = getProvider(providers, id);
    logEvent('Provider switched to ' + providerLabel(next));
    try {
      if (!storage) return;
      if (!saveSettings(storage, { ...settings, provider: next.id, voice })) {
        logEvent('Could not save the provider');
        setNotice('Could not save the provider in this browser.');
        return;
      }
      const loaded = loadSettings(storage);
      setSettings(loaded);
      cancelScheduler();
      resetSchedToIdle();
      if (playerEngineRef.current) playerEngineRef.current.stop();
      mapRef.current.clear();
      setPauseNotes({});
      setChunkNotes({});
      setSelIcon(null);
      stopSelectionAudio();
      setJobError('');
      setNotice('Model: ' + providerLabel(next) + ', voice: ' + voiceLabel(next, voice) + '. Press Narrate to continue.');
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

  // Repair a stored (provider, voice) pair that is invalid for its provider
  // (label text as voice, or another provider's named voice): replace it with
  // the provider's default voice (the empty voice, Random) and persist it. A
  // typed custom ID is kept. Kokoro's voices are fetched from the local server
  // later, so a stored Kokoro voice is kept until its list loads.
  useEffect(() => {
    const repaired = modelStoredVoices(providers, kokoroVoices, settings.voices);
    if (repaired === settings.voices) return;
    const next = { ...settings, voices: repaired, voice: repaired[provider.id] || '' };
    if (storage) saveSettings(storage, next);
    setSettings(next);
  }, [provider.id, settings.voice, settings.voices, kokoroVoices, providers]);

  const handleStart = async () => {
    if (libraryOpen) setLibraryOpen(false);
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
    const d = resumeDecision({ hasScheduler: Boolean(schedulerRef.current), state: schedState.state });
    if (!d.ok) {
      setJobError(d.message);
      logEvent(d.message);
      return;
    }
    setJobError('');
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
    if (event.target instanceof HTMLElement && event.target.closest('.drawer')) return;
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
    if (event.target instanceof HTMLElement && event.target.closest('.drawer')) return;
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
      const next = { ...settings, chunkSize: Number(chunkInput), lookahead: Number(lookInput), dailyLimit: Number(dailyInput) };
      saveSettings(storage, next);
      const loaded = loadSettings(storage);
      setSettings(loaded);
      setUsedToday(services ? services.counter.count() : 0);
      if (schedState.state === 'generating') {
        setNotice('Settings saved. They apply on the next Narrate.');
      } else {
        cancelScheduler();
        resetSchedToIdle();
        setPauseNotes({});
        setJobError('');
        setNotice('Settings saved. Press Narrate to use them.');
      }
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setJobError(m);
      logEvent(m);
    }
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
      editorCacheRef.current = null;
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
      setNotice('File loaded. Cache cleared. Press Narrate to analyze it.');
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
  const closeFind = () => { handleFindClear(); setFindOpen(false); };
  const toggleFind = () => { if (findOpen) { closeFind(); return; } setFindOpen(true); };
  useEffect(() => { if (findOpen) findInputRef.current?.focus(); }, [findOpen]);
  const handleFindKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) handleFindPrev(); else handleFindNext();
    } else if (e.key === 'Escape') {
      closeFind();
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
    if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); setTextZoom((z) => Math.min(300, z + 10)); }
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
  const savedScriptWidth = Math.round((shown.left / 100) * (boxWidth || 0) * 10) / 10;
  const split = editorOpen ? editorSplitWidths(boxWidth, savedScriptWidth, studioTextOpen) : null;
  const scriptFirst = !studioTextOpen || order.indexOf('text') === 0;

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

  const clearScriptSelection = useCallback(() => {
    const ta = textRef.current;
    if (ta && typeof ta.setSelectionRange === 'function') ta.setSelectionRange(0, 0);
  }, []);
  const endPanelDrag = useCallback(() => {
    setDragId(null);
    setDrop(null);
    clearScriptSelection();
  }, [clearScriptSelection]);

  const onGripDragStart = (id) => (e) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    const grip = e.currentTarget;
    if (grip) e.dataTransfer.setDragImage(grip, 12, 12);
    setTimeout(() => setDragId(id), 0);
    logEvent('Drag panel ' + id);
  };

  const onGripDragEnd = () => {
    endPanelDrag();
  };

  useEffect(() => {
    window.addEventListener('dragend', endPanelDrag, true);
    return () => window.removeEventListener('dragend', endPanelDrag, true);
  }, [endPanelDrag]);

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
    if (!dragId) { setDrop(null); return; }
    e.preventDefault();
    const side = drop && drop.id === id ? drop.side : 'before';
    const next = movePanel(order, dragId, id, side);
    const moved = next.join() !== order.join();
    endPanelDrag();
    if (moved) applyOrder(next, 'Moved panel ' + dragId + ' ' + side + ' ' + id);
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

  // The strip's click and transport handlers call the latest closures through a
  // ref, so the wrappers stay stable across renders.
  const chunkActionsRef = useRef(null);
  chunkActionsRef.current = { jumpToChunk, handleResume, handlePause };
  const rowJump = useCallback((index) => chunkActionsRef.current.jumpToChunk(index), []);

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
    if (editorOpenRef.current) closeClipEditor();
  }, [provider.id, settings.voice, settings.chunkSize, text]);

  const loadEditor = async (scope) => {
    const id = ++editorLoadId.current;
    setEditorLoading(true);
    setEditorError('');
    const indexes = (scope === 'all' || scope === 'ready')
      ? chunks.map((_, i) => i).slice(0, readyRun(readyFlags(schedState.chunks)))
      : [Number(scope.slice(6))];
    const keysUsed = [];
    const getBytes = async (index) => {
      const key = await services.makeKey({ text: chunks[index], voice: settings.voice, provider });
      const bytes = await services.cache.get(key);
      if (bytes !== null) keysUsed.push(key);
      return bytes;
    };
    // Build cache key from scope and the keys of the chunks to load
    const cacheKey = scope + '|' + keysUsed.join(',');
    const cached = editorCacheRef.current;
    if (cached && cached.key === cacheKey && cached.audio) {
      if (id !== editorLoadId.current) return;
      setEditorAudioKey(cached.audioKey);
      setEditorAudio(cached.audio);
      logEvent('Clip editor ready: 0 ms (cached)');
      if (id === editorLoadId.current) setEditorLoading(false);
      return;
    }
    const start = performance.now();
    try {
      const r = await loadEditorAudio({ indexes, getBytes, decode: decodeChunk, toMonoFn: toMono });
      if (id !== editorLoadId.current) return;
      const audioKey = r.audio ? audioKeyFrom(keysUsed) : null;
      setEditorAudioKey(audioKey);
      setEditorAudio(r.audio);
      const elapsed = Math.round(performance.now() - start);
      logEvent('Clip editor ready: ' + elapsed + ' ms (decoded)');
      // Cache only if no chunks were skipped
      if (r.audio && r.skipped.length === 0) {
        editorCacheRef.current = { key: cacheKey, audio: r.audio, audioKey };
      }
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

  const chunkStatuses = chunks.map((_, index) => {
    const entry = schedState.chunks[index];
    const status = entry ? entry.status : 'queued';
    return status === 'generating' || status === 'ready' || status === 'failed' ? status : 'queued';
  });

  const openClipEditor = () => {
    editorOpenerRef.current = editorTabRef.current;
    const allParts = partOptions(chunkStatuses, -1, false);
    const picked = editorScope.startsWith('chunk-') && allParts.some((part) => part.value === editorScope) ? editorScope : '';
    const preferred = picked || preferredPart(allParts) || 'all';
    if (playerEngineRef.current) try { playerEngineRef.current.pause(); } catch {}
    if (libraryOpen) setLibraryOpen(false);
    setEditorScope(preferred);
    setClipView(null);
    setEditorOpen(true);
    logEvent('Clip editor opened');
    loadEditor(preferred);
  };

  const loadMixerVoice = async (scopeId) => {
    const indexes = (scopeId === 'all' || scopeId === 'ready')
      ? chunks.map((_, i) => i).slice(0, readyRun(readyFlags(schedState.chunks)))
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
    } else {
      const label = mixerClipLabel(clip.name, clip.rowNumber, pushedVoices.map((voice) => voice.label));
      const entry = { value: 'clip:' + clip.clipId, label, clipId: clip.clipId, samples: clip.samples, rate: clip.rate };
      setPushedVoices((prev) => [entry, ...prev.filter((voice) => voice.clipId !== clip.clipId)]);
      setPushedVoiceId(entry.value);
      logEvent('Pushed ' + label + ' to the Mixer voice lane');
    }
    mixerSessionRef.current = null;
    closeClipEditor();
    openMixer(true);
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
  const recallBlockReason = recallWorkBlocked ? 'Stop reading first'
    : (editorOpen ? 'Close editor first' : '');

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

  const reportProjectError = (e) => {
    const m = e && e.message ? e.message : 'error';
    setNotice(m);
    setJobError(m);
    logEvent(m);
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
      setNotice('Project recalled. Press Narrate to continue.');
    } catch (e) {
      reportProjectError(e);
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
      reportProjectError(e);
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
      reportProjectError(e);
    }
  };

  const newProjectReason = recallWorkBlocked ? 'Stop reading first'
    : (editorOpen ? 'Close editor first' : '');

  const newProject = () => {
    try {
      if (text !== '') saveCurrentProject();
      resetForNewText();
      setText('');
      if (storage) saveText(storage, '');
      setNotice('New project started. The previous one is in Settings > Projects.');
      logEvent('New project');
    } catch (e) {
      reportProjectError(e);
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

  const notReadyChunks = [];
  for (let i = 0; i < chunks.length; i += 1) {
    if (!(schedState.chunks[i] && schedState.chunks[i].status === 'ready')) notReadyChunks.push(i + 1);
  }
  const readyCount = schedState.chunks.filter((c) => c.status === 'ready').length;
  const allChunksReady = notReadyChunks.length === 0;
  const notReadyTitle = 'Chunks ' + notReadyChunks.slice(0, 5).join(', ') + (notReadyChunks.length > 5 ? ' and ' + (notReadyChunks.length - 5) + ' more' : '') + ' are not ready yet.';

  const failedIndex = chunks.findIndex((c, i) => schedState.chunks[i] && schedState.chunks[i].status === 'failed');
  const failure = failedIndex >= 0 ? {
    index: failedIndex,
    text: 'Part ' + (failedIndex + 1) + ' failed: ' + (() => {
      const err = schedState.chunks[failedIndex].error;
      return err ? (typeof err.status === 'number' ? 'HTTP ' + err.status + ': ' : '') + err.message : '';
    })(),
    actions: [{
      key: 'retry',
      label: 'Retry',
      onClick: () => handleRetry(failedIndex),
      disabled: false,
      title: undefined,
    }],
  } : null;

  const currentPartIndex = playerState.index;
  const hasCurrentPart = chunks.length > 0 && currentPartIndex >= 0 && currentPartIndex < chunks.length;
  const currentPartEntry = hasCurrentPart ? schedState.chunks[currentPartIndex] : null;
  const currentPartStatus = currentPartEntry ? currentPartEntry.status : 'queued';
  const downloadItems = [
    {
      key: 'current',
      label: 'Current part',
      onClick: () => handleDownloadChunk(currentPartIndex),
      disabled: !hasCurrentPart || currentPartStatus !== 'ready',
      title: !hasCurrentPart ? 'No part to download yet.' : currentPartStatus === 'ready' ? 'Download this chunk' : `Chunk ${currentPartIndex + 1} is not ready yet: no audio in the cache.`,
    },
    {
      key: 'zip',
      label: 'All parts',
      onClick: () => handleDownloadZip(),
      disabled: zipRunning || joinedRunning || readyCount === 0,
      title: zipRunning || joinedRunning ? 'A download is being prepared.' : readyCount === 0 ? 'No chunk has audio in the cache yet.' : 'Download the ready chunks as one ZIP.',
    },
    {
      key: 'joined',
      label: 'All joined',
      onClick: () => handleDownloadJoined(),
      disabled: zipRunning || joinedRunning || !allChunksReady,
      title: zipRunning || joinedRunning ? 'A download is being prepared.' : allChunksReady ? 'Download the whole text as one joined audio file.' : notReadyTitle,
    },
  ];

  const handleStopGeneration = () => {
    try {
      if (schedulerRef.current) schedulerRef.current.cancel();
    } catch (e) {
      setJobError(e && e.message ? e.message : 'error');
    }
    logEvent('Generation stopped');
  };

  const busyIndex = schedState.chunks.findIndex((c) => c && c.status === 'generating');
  const firstUnreadyIndex = schedState.chunks.findIndex((c) => c && c.status !== 'ready' && c.status !== 'played');
  const chunkControl = busyIndex >= 0
    ? { index: busyIndex, kind: 'stop', onClick: handleStopGeneration }
    : (resumeDecision({ hasScheduler: Boolean(schedulerRef.current), state: schedState.state }).ok && !editorOpen && firstUnreadyIndex >= 0
      ? { index: firstUnreadyIndex, kind: 'play', onClick: handleResume }
      : null);

  const panelClass = (id, extra) =>
    'panel ' + extra + (dragId === id ? ' dragging' : '') + (drop && drop.id === id ? ' drop-' + drop.side : '');

  const noReadyReason = 'Not ready';
  const chunkReady = readyFlags(schedState.chunks);
  const editorScopes = editorScopeOptions(chunkReady, editorChunkLabel);
  const editorPartIndex = editorScope.startsWith('chunk-') ? Number(editorScope.slice(6)) : -1;
  const editorParts = partOptions(chunkStatuses, editorPartIndex, false);
  const editorPartTotal = editorScope.startsWith('chunk-') ? chunks.length : readyRun(chunkReady);
  const [mixerScope, setMixerScope] = useState(null);
  const mixerVoiceOptions = [
    ...partOptions(chunkStatuses, -1, false),
    ...(pushedClips && pushedClips.clips.length > 0 ? [{ value: 'clips', label: 'Clips (' + pushedClips.clips.length + ')', disabled: false, title: 'Load the pushed clips as one voice.' }] : []),
    ...pushedVoices,
  ];
  const mixerMarkerScope = pushedVoiceId || mixerVoiceOptions[0]?.value || '';
  function markersFromStoredRecord(storage, audioKey) {
    const raw = storage.getItem(STORE_KEY);
    if (!raw) return null;
    let state = null;
    try { state = JSON.parse(raw); } catch { return null; }
    const entry = state && Array.isArray(state.items) ? state.items.find((item) => item.k === audioKey) : null;
    if (!entry || !Array.isArray(entry.markers) || entry.markers.length === 0) return null;
    return { samples: entry.markers.slice(), rate: entry.rate };
  }
  const [mixerCutMarkers, setMixerCutMarkers] = useState({ samples: [], rate: 1 });
  useEffect(() => {
    const scope = mixerMarkerScope;
    const isAudioScope = scope === 'all' || scope === 'ready' || scope.startsWith('chunk-');
    if (!mixerOpen || !isAudioScope) {
      setMixerCutMarkers({ samples: [], rate: 1 });
      return undefined;
    }
    let cancelled = false;
    const load = async () => {
      const indexes = scope === 'all' ? chunks.map((_, i) => i)
        : scope === 'ready' ? chunks.map((_, i) => i).slice(0, readyRun(readyFlags(schedState.chunks)))
        : [Number(scope.slice(6))];
      const keysUsed = [];
      const keyFor = async (index) => {
        const key = await services.makeKey({ text: chunks[index], voice: settings.voice, provider });
        const bytes = await services.cache.get(key);
        if (bytes !== null) keysUsed.push(key);
        return key;
      };
      try {
        for (const index of indexes) await keyFor(index);
        // Read the saved markers from the store; never decode voice audio for the markers.
        const saved = markersFromStoredRecord(window.localStorage, audioKeyFrom(keysUsed));
        return saved ? { samples: saved.samples, rate: saved.rate } : { samples: [], rate: 1 };
      } catch {
        return { samples: [], rate: 1 };
      }
    };
    load().then((result) => {
      if (!cancelled) setMixerCutMarkers(result);
    });
    return () => { cancelled = true; };
  }, [mixerOpen, mixerMarkerScope, chunks, settings.voice, provider, schedState.chunks]);
  const loadMixerVoiceEntry = async (scopeId) => {
    const pushed = pushedVoices.find((voice) => voice.value === scopeId);
    if (pushed) return { samples: pushed.samples, rate: pushed.rate, scopeId };
    return loadMixerVoice(scopeId);
  };
  const playingIndex = activeRowIndex(playerState);
  const stripOptions = partOptions(chunkStatuses, playingIndex);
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
  const handlePlayerStop = useCallback(() => {
    if (mixerOpen) { mixerCtlRef.current?.stop(); return; }
    if (editorOpen) {
      if (editorActionsRef.current) editorActionsRef.current.stop();
      return;
    }
    if (playerEngineRef.current) playerEngineRef.current.stop();
  }, [mixerOpen, editorOpen]);
  useEffect(() => {
    if (!libraryOpen) return undefined;
    if (playerState.status !== 'playing' && playerState.status !== 'paused') return undefined;
    handlePlayerStop();
    return undefined;
  }, [libraryOpen, playerState.status, handlePlayerStop]);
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
      setTextZoom((z) => Math.min(300, Math.max(60, z - e.deltaY * 0.05)));
    };
    ta.addEventListener('wheel', onWheel, { passive: false });
    return () => ta.removeEventListener('wheel', onWheel, { passive: false });
  }, []);

  const switchStudio = (target) => {
    if (target === 'mixer') {
      if (editorOpen) closeClipEditor();
      if (libraryOpen) setLibraryOpen(false);
      openMixer(true);
      setStudioTextOpen(false);
      return;
    }
    if (target === 'editor') {
      if (mixerOpen) closeMixer();
      if (libraryOpen) setLibraryOpen(false);
      openClipEditor();
      setStudioTextOpen(true);
      return;
    }
    if (mixerOpen) closeMixer();
    if (editorOpen) closeClipEditor();
    if (libraryOpen) setLibraryOpen(false);
    endPanelDrag();
    setStudioTextOpen(true);
  };

  const openModels = () => {
    if (mixerOpen) return;
    if (playerState.status === 'playing' || playerState.status === 'paused') handlePlayerStop();
    setLibraryOpen(false);
    setDrawerOpen(false);
    setModelsOpen(true);
  };

  return (
    <div ref={appRef} className={`app ${textFullscreen ? "text-fullscreen-mode" : ""} ${editorOpen ? "editor-mode" : ""} ${mixerOpen ? "mixer-mode" : ""} ${mixerFullscreen ? "mixer-fullscreen" : ""} ${editorOpen && studioTextOpen ? "text-drawer-open" : ""} ${!mixerOpen && !editorOpen && !libraryOpen && !modelsOpen && !drawerOpen ? "reader-idle" : ""}`} onClick={(e) => { if (projectConfirm && !e.target.closest('[data-project-confirm]')) cancelProjectConfirm(); }} onMouseDown={(e) => { if (shortcutsOpen && !e.target.closest('.shortcuts-panel, .shortcuts-btn')) setShortcutsOpen(false); if (selIcon && !e.target.closest('.sel-speaker')) setSelIcon(null); }} onKeyDown={(e) => { if (e.key === 'Escape' && shortcutsOpen) { e.stopPropagation(); setShortcutsOpen(false); focusIfConnected(shortcutsOpenerRef.current); return; } if (e.key === 'Escape' && libraryOpen) { e.stopPropagation(); setLibraryOpen(false); return; } if (e.key === 'Escape' && modelsOpen) { e.stopPropagation(); setModelsOpen(false); return; } if (e.key === 'Escape' && drawerOpen) { const el = e.target instanceof HTMLElement ? e.target : null; const field = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable); if (field) { if (el.closest('.drawer')) el.blur(); return; } e.stopPropagation(); setDrawerOpen(false); return; } if (e.key === 'Escape' && mixerOpen) { const tag = e.target instanceof HTMLElement ? e.target.tagName : ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { e.target.blur(); return; } e.stopPropagation(); closeMixer(); return; } if (e.key === 'Escape' && projectConfirm) { cancelProjectConfirm(); return; } if (e.key === 'Escape') setSelIcon(null); }}>
      <header className="topbar">
        <span className="title">Voice</span>
        <span className="version">v{APP_VERSION}</span>
        <div className="studio-tabs" role="tablist" aria-label="Studio view">
            <button
              type="button"
              role="tab"
              aria-selected={!mixerOpen && !editorOpen}
              className="studio-tab"
              onClick={() => switchStudio('script')}
            >
              Script
            </button>
            <button
              ref={editorTabRef}
              type="button"
              role="tab"
              aria-selected={editorOpen}
              className="studio-tab"
              title={!editorOpen ? (window.matchMedia('(max-width: 768px)').matches ? 'Desktop only' : zipRunning || joinedRunning ? 'Wait for download' : editorScopes.length === 0 ? noReadyReason : undefined) : undefined}
              onClick={editorOpen ? () => {} : () => switchStudio('editor')}
            >
              Clip editor
            </button>
            <button
              ref={mixerTabRef}
              type="button"
              role="tab"
              aria-selected={mixerOpen}
              className="studio-tab"
              title={!mixerOpen ? (playerState.status === 'playing' ? 'Stop playback first' : editorScopes.length === 0 ? noReadyReason : undefined) : undefined}
              onClick={mixerOpen ? () => {} : () => switchStudio('mixer')}
            >
              Mixer
            </button>
          </div>
        <span className="req-pill" title={services ? new Date(services.counter.resetAt()).toLocaleString() : ''}>
          Requests: {usedToday} / {settings.dailyLimit}
        </span>

        <button className="icon-btn shortcuts-btn" aria-label="Shortcuts" aria-expanded={shortcutsOpen} title="Shortcuts" onClick={(e) => { e.stopPropagation(); const opened = !shortcutsOpen; if (opened) shortcutsOpenerRef.current = document.activeElement; setShortcutsOpen(opened); logEvent('Shortcuts panel ' + (opened ? 'opened' : 'closed')); }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg></button>
        <button className={'settings-btn' + (drawerOpen ? ' active' : '')} aria-pressed={drawerOpen} onClick={() => { if (!drawerOpen) { drawerOpenerRef.current = document.activeElement; setLibraryOpen(false); setModelsOpen(false); } setDrawerOpen((o) => !o); }} title={drawerOpen ? 'Close settings' : 'Settings'}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 14 2h-4a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.62 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.3-.06.62-.06.94s.02.64.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.24l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.05.23.25.4.49.4h4c.24 0 .44-.17.49-.4l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.26.1.55 0 .69-.24l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg></button>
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
      {/* Closed: the columns own the 36px rail; an inline percentage would animate from the old width for one frame. */}
      <div className={'columns' + (resizing ? ' resizing' : '') + (editorOpen && !scriptFirst ? ' editor-first' : '')} ref={columnsRef} style={
        editorOpen
          ? { '--script-w': `${split.script}px`, '--editor-w': `${split.editor}px` }
          : { gridTemplateColumns: columnsTemplate(shown) }
      }>
        <section className={panelClass('text', 'text-panel')} ref={textPanelRef} style={{ gridColumn: order.indexOf('text') * 2 + 1, gridRow: 1 }} onDragOver={onPanelDragOver('text')} onDragLeave={onPanelDragLeave} onDrop={onPanelDrop('text')}>
          <div className="panel-head">
            {editorOpen ? (<button type="button" className="text-panel-collapse" aria-label={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'} title={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'} aria-expanded={studioTextOpen} onClick={() => {
          const open = !studioTextOpen;
          setStudioTextOpen(open);
          const colsEl = columnsRef.current;
          if (colsEl) {
            colsEl.classList.add('sliding');
            if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
            slideTimerRef.current = setTimeout(() => {
              colsEl.classList.remove('sliding');
              slideTimerRef.current = null;
            }, 300);
          }
        }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={studioTextOpen ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg></button>) : null}
            <span className="panel-title" aria-label="Script">Script</span>
            {!editorOpen ? (<button type="button" className="voice-btn" aria-label="Choose model and voice" title={mixerOpen ? 'Close Mixer first' : undefined} disabled={mixerOpen} onClick={openModels}>{modelShortLabel(provider) + (settings.voice ? ' · ' + voiceLabel(provider, settings.voice) : '') + ' ▾'}</button>) : null}
            <div className="stats text-head-stats">
              <span>{plural(stats.characters, 'character')}</span>
              <span>{plural(stats.pages, 'page')}</span>
              <span>{plural(stats.chunks, 'part')}</span>
            </div>
            <div className="text-head-right">
            {findOpen && text !== '' ? (
              <div className="text-find">
                <input
                  ref={findInputRef}
                  className="find-input"
                  type="text"
                  placeholder="Find in text"
                  value={findQuery}
                  disabled={reading}
                  title={reading ? 'Stop reading first' : undefined}
                  aria-label="Find in text"
                  onChange={handleFindChange}
                  onKeyDown={handleFindKeyDown}
                />
                <span className="find-count">{findIndex + 1} / {matches.length}</span>
                <button type="button" className="find-btn" onClick={handleFindPrev} disabled={reading || matches.length === 0} title={reading ? 'Find stopped first' : (matches.length === 0 ? (findQuery ? 'No matches' : 'Type something') : undefined)} aria-label="Previous match">↑</button>
                <button type="button" className="find-btn" onClick={handleFindNext} disabled={reading || matches.length === 0} title={reading ? 'Find stopped first' : (matches.length === 0 ? (findQuery ? 'No matches' : 'Type something') : undefined)} aria-label="Next match">↓</button>
                {findQuery ? <button type="button" className="find-clear" onClick={handleFindClear} disabled={reading} title={reading ? 'Stop reading first' : 'Clear find query'} aria-label="Clear find query">×</button> : null}
              </div>
            ) : null}
            <button type="button" className="icon-btn find-icon-btn text-head-find" aria-label="Find in text" title={text === '' ? 'Nothing to search.' : 'Find in text'} disabled={text === ''} onClick={toggleFind}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>
            {!editorOpen ? (<button className="icon-btn library-btn text-head-tags" aria-label="Tag library" aria-pressed={libraryOpen} title={mixerOpen ? 'Close Mixer first' : libraryOpen ? 'Close tag library' : undefined} disabled={mixerOpen} onClick={(e) => { e.stopPropagation(); if (mixerOpen) return; const opened = !libraryOpen; if (opened) { setModelsOpen(false); setDrawerOpen(false); } if (opened && (playerState.status === 'playing' || playerState.status === 'paused')) handlePlayerStop(); setLibraryOpen(opened); logEvent('Tag library panel ' + (opened ? 'opened' : 'closed')); }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16M4 12h16M4 19h10"/></svg></button>) : null}
            </div>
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
                            {!mixerOpen && (jobError || schedState.state === 'cancelled' || noteState) ? (
                    <div className="chunk-note">
                      <span>{jobError ? jobError : schedState.state === 'cancelled' ? 'Generation stopped. Press the play icon on the part to resume.' : 'PAUSED (chunk #' + (schedState.chunks.findIndex((c) => c && c.status !== 'ready') + 1 || playerState.index + 1) + ')'}{schedState.state === 'waiting_reset' ? ' - ' + new Date(schedState.resetAt).toLocaleString() : ''}{schedState.state === 'error' && schedState.note ? ' - ' + schedState.note : (schedState.state === 'error' && firstChunkError ? ' - ' + firstChunkError : '')}</span>
                    </div>
          ) : null}
<ChunkFailure text={failure ? failure.text : ''} actions={failure ? failure.actions : []} />
          <div className="row write-footer">
            <ChunkStrip options={stripOptions} value={playingIndex >= 0 ? 'chunk-' + playingIndex : null} onSelect={(value) => rowJump(Number(value.slice(6)))} control={chunkControl} label="Parts" />
            <span style={{ flex: 1 }} />
            <DownloadMenu items={downloadItems} />
            <button className="icon-btn" title="Load file" aria-label="Load file" onClick={() => fileInputRef.current && fileInputRef.current.click()}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg></button>
            <button className="icon-btn" title="Clear text" aria-label="Clear text" onClick={handleClearText}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
            <button className="icon-btn" title="Text fullscreen" aria-label="Toggle text fullscreen" onClick={() => setTextFullscreen((v) => !v)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
          </div>
          <TextIconRow fileInputRef={fileInputRef} handleLoadFile={handleLoadFile} />
          {startReason ? <div className="reason">{startReason}</div> : null}
          {textFullscreen ? (
            <button className="icon-btn fullscreen-exit" title="Exit fullscreen (Ctrl+Shift+Space)" aria-label="Exit text fullscreen" onClick={(e) => { e.stopPropagation(); setTextFullscreen(false); }}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button>
          ) : null}
          {textFullscreen ? (
            <button type="button" className={'icon-btn fullscreen-play' + (transportPlaying ? ' play-active' : '')} onClick={handlePlayerToggle} disabled={transportDisabled} title={transportDisabled ? 'No audio loaded' : (transportPlaying ? 'Pause' : 'Play')} aria-label={transportPlaying ? 'Pause' : 'Play'}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">{transportPlaying ? <path d="M6 5h4v14H6zM14 5h4v14h-4z"/> : <path d="M8 5v14l11-7z"/>}</svg></button>
          ) : null}
        </section>
        <section className={panelClass('reader', 'reader-panel') + (editorOpen ? ' editor-open' : '') + (libraryOpen && !editorOpen ? ' library-open' : '') + (modelsOpen && !editorOpen ? ' models-open' : '') + (mixerOpen ? ' mixer-open' : '') + (drawerOpen && !editorOpen && !mixerOpen ? ' settings-open' : '')} style={{ gridColumn: mixerOpen ? '1 / -1' : order.indexOf('reader') * 2 + 1, gridRow: 1 }} onDragOver={onPanelDragOver('reader')} onDragLeave={onPanelDragLeave} onDrop={onPanelDrop('reader')}>
                  <div className="panel-head studio-head">
                    <div className="studio-head-left">
                      <span
                        className="grip"
                        role={mixerOpen ? undefined : 'button'}
                        tabIndex={mixerOpen ? -1 : 0}
                        draggable={!mixerOpen}
                        title={mixerOpen ? 'Not draggable' : 'Move panel'}
                        aria-label={mixerOpen ? 'Mixer panel is not draggable' : 'Move the Reader panel'}
                        aria-disabled={mixerOpen || undefined}
                        onDragStart={mixerOpen ? undefined : onGripDragStart('reader')}
                        onDragEnd={mixerOpen ? undefined : onGripDragEnd}
                        onKeyDown={mixerOpen ? undefined : onGripKeyDown('reader')}
                      />
                      <div className="reader-head-titles">
                        {editorOpen || mixerOpen ? (
                          <span className="edit-title">{editorOpen ? 'Clip editor' : 'Mixer'}</span>
                        ) : (
                          <>
                            <div className="reader-head-line">
                              <span className="panel-title">{modelsOpen ? 'Models' : libraryOpen ? 'Tag library' : 'Reader'}</span>
                              {!modelsOpen && !libraryOpen && <span className="now" style={{color: "var(--accent)"}}>{voiceLabel(provider, settings.voice)}</span>}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {mixerOpen || editorOpen ? (
                      <div className="studio-head-actions">
                          <span className="reader-head-slot" ref={setHeadSlot}></span>
                          {editorOpen && libraryOpen ? (<button type="button" className="close-editor-btn" style={{ marginLeft: 'auto' }} onClick={() => { setLibraryOpen(false); }} aria-label="Close tag library">Close</button>) : null}
                        </div>
                    ) : (libraryOpen || modelsOpen) && !editorOpen ? (
                      <div className="studio-head-actions">
                        <button type="button" className="close-editor-btn" style={{ marginLeft: 'auto' }} onClick={() => { setLibraryOpen(false); setModelsOpen(false); }} aria-label={libraryOpen ? 'Close tag library' : 'Close models'}>Close</button>
                      </div>
                    ) : (
                      <></>
                    )}
                  </div>
                  {mixerOpen ? (
                    <MixerErrorBoundary onClose={closeMixer} onError={(error) => logEvent('Mixer error: ' + (error && error.message ? error.message : String(error)))}>
                      <MixerPanel scopeOptions={mixerVoiceOptions} scopeValue={mixerScope} onScopeChange={setMixerScope} cutMarkers={mixerCutMarkers} loadVoice={loadMixerVoiceEntry} selectedVoice={pushedVoiceId} logEvent={logEvent} controlRef={mixerCtlRef} onTransport={setPanelTransport} volume={playerState.volume} headSlot={headSlot} saveFile={saveClipFile} downloadFormat={settings.downloadFormat === 'wav' ? 'wav' : 'mp3'} sessionRef={mixerSessionRef} chunkTexts={chunks} pushedClips={pushedClips ? pushedClips.clips : []} pushedClipsRate={pushedClips ? pushedClips.rate : null} projectId={projectId(cleanText(text))} pushedClipsScope={pushedClips ? pushedClips.scopeValue : null} mixerFullscreen={mixerFullscreen} mixerFullscreenError={mixerFullscreenError} onToggleMixerFullscreen={toggleMixerFullscreen} onVideoAvailabilityChange={setMixerHasVideo} />
                    </MixerErrorBoundary>
                  ) : drawerOpen && !editorOpen && !mixerOpen ? null : modelsOpen && !editorOpen ? (
                    <ModelsPanel providers={providers} providerId={provider.id} voice={settings.voice} kokoroVoices={kokoroVoices} isBusy={playerState.status === 'playing'} onPick={handleProviderChange} onClose={() => { setModelsOpen(false); }} />
                  ) : ! (libraryOpen && !editorOpen) ? (
                    editorOpen ? (<ClipEditor audio={editorAudio} loading={editorLoading} error={editorError} scopeValue={editorScope} scopeParts={editorParts} partTotal={editorPartTotal} onScopeChange={(v) => { setEditorScope(v); setClipView(null); loadEditor(v); }} chunkTexts={chunks} audioKey={editorAudioKey} clipExportDeps={clipExportDeps} headSlot={headSlot} onClipView={setClipView} speed={playerState.rate} volume={playerState.volume} onVolumeChange={handleVolumeChange} transportRef={editorActionsRef} onTransportState={setPanelTransport} onPushClip={pushClipToMixer} />) : null
                  ) : (
                    <LibraryPanel base={import.meta.env.BASE_URL} rootOverride={libraryRootOverride} onClose={() => setLibraryOpen(false)} onInsert={insertSlashItem} reading={reading} onLog={logEvent} onStopSelection={stopSelectionAudio} mainActive={playerState.status === 'playing'} selectionActive={selBusy} />
                  )}

                  <aside className={drawerOpen ? 'drawer open' : 'drawer'}>
                    <div className="settings-head">
                      <span className="settings-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 14 2h-4a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.62 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.3-.06.62-.06.94s.02.64.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.24l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.05.23.25.4.49.4h4c.24 0 .44-.17.49-.4l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.26.1.55 0 .69-.24l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg></span>
                      <span className="settings-title">Settings</span>
                      <button type="button" className="close-editor-btn" onClick={() => { setDrawerOpen(false); focusIfConnected(drawerOpenerRef.current); }} aria-label="Close settings">Close</button>
                    </div>
                    <div className="settings-tabs slash-tabs library-tabs" role="tablist" aria-label="Settings section">
                      {SETTINGS_TABS.map((t) => (
                        <button key={t.id} type="button" role="tab" aria-selected={settingsTab === t.id} className={settingsTab === t.id ? 'active' : ''} onClick={() => setSettingsTab(t.id)}>{t.label}</button>
                      ))}
                    </div>
                    <div className="settings-body">
                      <div className="settings-tab-panel" role="tabpanel" hidden={settingsTab !== 'reading'}>
                        <div className="library-row settings-row stack">
                          <div className="row-text"><span className="row-label">Font weight</span></div>
                          <FontWeightControl initial={settings.fontWeight} onCommit={handleFontWeightCommit} />
                        </div>
                        <div className="library-row settings-row stack">
                          <div className="row-text"><span className="row-label">Font leading</span></div>
                          <LeadingControl initial={settings.leading} onCommit={handleLeadingCommit} />
                        </div>
                        <div className="library-row settings-row">
                          <div className="row-text"><span className="row-label">Highlight</span></div>
                          <div className="segmented-text-picker">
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
                        <div className="library-row settings-row">
                          <div className="row-text"><span className="row-label">Spell check</span></div>
                          <div className="check-row spell-control">
                            <label className="switch">
                              <input type="checkbox" checked={spellCheckInput} onChange={(e) => handleSpellCheckChange(e.target.checked)} aria-label="Spell check" />
                              <span className="slider" />
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="settings-tab-panel" role="tabpanel" hidden={settingsTab !== 'audio'}>
                        <ChunkSizeCard chunkInput={chunkInput} setChunkInput={setChunkInput} lookInput={lookInput} setLookInput={setLookInput} />
                        <DownloadFormatCard downloadFormatInput={downloadFormatInput} handleDownloadFormatChange={handleDownloadFormatChange} />
                      </div>
                      <div className="settings-tab-panel" role="tabpanel" hidden={settingsTab !== 'projects'}>
                        <ProjectsCard
                          projectList={projectList}
                          projectCacheCounts={projectCacheCounts}
                          providers={providers}
                          getProvider={getProvider}
                          recallReason={recallReason}
                          formatDate={formatDate}
                          recallProject={recallProject}
                          forgetProject={forgetProject}
                          cacheSize={cacheSize}
                          startProjectConfirm={startProjectConfirm}
                          forgetAllProjects={forgetAllProjects}
                          handleClearCache={handleClearCache}
                          projectConfirm={projectConfirm}
                          cancelProjectConfirm={cancelProjectConfirm}
                          newProjectReason={newProjectReason}
                          newProject={newProject}
                        />
                      </div>
                      <div className="settings-tab-panel" role="tabpanel" hidden={settingsTab !== 'setup'}>
                        <ApiKeyCard keyInput={keyInput} setKeyInput={setKeyInput} handleSaveKey={handleSaveKey} handleClearKey={handleClearKey} />
                        <div className="library-row settings-row">
                          <div className="row-text"><span className="row-label">Daily limit</span></div>
                          <div className="segmented-text-picker">
                            <TextToggle
                              onClick={() => setDailyInput(50)}
                              selected={dailyInput === 50}
                              ariaLabel="50 requests per day"
                            >
                              50
                            </TextToggle>
                            <TextToggle
                              onClick={() => setDailyInput(1000)}
                              selected={dailyInput === 1000}
                              ariaLabel="1000 requests per day"
                            >
                              1000
                            </TextToggle>
                          </div>
                        </div>
                        <div className="footnote">1000 needs $10 of lifetime credit purchases on OpenRouter. The app cannot check this.</div>
                        <div className="library-row settings-row">
                          <div className="row-text"><span className="row-label">Tag library</span></div>
                        </div>
                        <div className="library-row settings-row stack">
                          <input className="short-input api-key-input" type="text" value={libraryRootInput} onChange={(e) => setLibraryRootInput(e.target.value)} placeholder={'Default: ' + defaultLibraryRoot} aria-label="Samples location" />
                        </div>
                        <div className="library-row settings-row buttons-row">
                          <div className="row">
                            <button className="btn-secondary" onClick={handleLibraryRootSave}>Save</button>
                            <button className="btn-secondary" disabled={!libraryRootOverride} title={!libraryRootOverride ? 'Already default' : undefined} onClick={handleLibraryRootReset}>Reset</button>
                          </div>
                        </div>
                        {libraryRootError ? <div className="err">{libraryRootError}</div> : null}
                      </div>
                    </div>
                    {settingsTab === 'audio' || settingsTab === 'setup' ? (
                      <div className="settings-footer">
                        <button className="btn-primary footer-save" onClick={() => { handleSaveSettings(); setDrawerOpen(false); focusIfConnected(drawerOpenerRef.current); }}>Save settings</button>
                      </div>
                    ) : null}
                  </aside>
                </section>
                <div className="col-handle" role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize the two panels" title="Resize panels" style={{ gridColumn: 2, gridRow: 1 }} onPointerDown={onHandlePointerDown(0)} onPointerMove={onHandlePointerMove} onPointerUp={onHandlePointerUp} onPointerCancel={onHandlePointerUp} onKeyDown={onHandleKeyDown(0)} />
      </div>
      <PlayerBar
        handleStart={handleStart}
        canStart={canStart}
        startReason={startReason}
        stopSelectionAudio={stopSelectionAudio}
        playerEngineRef={playerEngineRef}
        playerState={playerState}
        playerControls={playerControls}
        handleSeekChange={handleSeekChange}
        volumeControl={volumeControl}
        RATES={RATES}
        handleSpeedChange={handleSpeedChange}
        mixerFullscreenError={mixerFullscreenError}
        notice={notice}
        progressStoreRef={progressStoreRef}
        mixerOpen={mixerOpen}
        editorOpen={editorOpen}
        panelTransport={panelTransport}
      />
        <StatusBar statusIsError={statusIsError} events={events} selectedChars={selectedChars} showEvents={showEvents} setShowEvents={setShowEvents} />
      {shortcutsOpen ? <ShortcutsPanel view={editorOpen ? 'editor' : (mixerOpen ? 'mixer' : (textFullscreen ? 'text' : 'general'))} onClose={() => { setShortcutsOpen(false); focusIfConnected(shortcutsOpenerRef.current); }} /> : null}
    </div>
  );
}
