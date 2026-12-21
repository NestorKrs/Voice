// The docked audio library under the Mixer lanes: recursive folder scan,
// instant filter and sort, mini waveforms, one-click preview, and SFX/music
// adds. Audio-only and read-only: it never writes the folder and never fetches.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { buildLibraryView, formatDuration, isAudioName } from './audioLibrary.js';
import { scanDirectory } from './audioLibraryScan.js';
import { createPeakQueue } from './peakQueue.js';
import { buildPeaks, peaksForRange, toMono } from './waveformPeaks.js';
import { EDITOR_COLORS } from './editorColors.js';
import { createBrowseStore } from './mixBrowseStore.js';

const MAX_WAVE_BYTES = 30 * 1024 * 1024;
const PEAK_COLUMNS = 240;
const ROW_HEIGHT = 32;
const PREFS_KEY = 'voice.mixerLibrary';
const SORT_MODES = ['name', 'newest', 'duration'];

const folderIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>);
const playIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>);
const stopIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="6" width="12" height="12" /></svg>);
const noteIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>);
const plusIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>);
const clockIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>);
const chevronDownIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>);
const chevronUpIcon = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 15l6-6 6 6" /></svg>);

const readPrefs = () => { try { return JSON.parse(window.localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; } };
const writePrefs = (prefs) => { try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* preferences only */ } };
const entryFile = async (entry) => (entry.file ? entry.file : entry.handle ? entry.handle.getFile() : null);
const withDuration = (entry, durationSec) => {
  const next = { ...entry, durationSec };
  if (entry.handle) next.handle = entry.handle;
  return next;
};
const HAS_FALLBACK = typeof document !== 'undefined' && 'webkitdirectory' in document.createElement('input');

function drawWave(canvas, peaks, progress) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const draw = (color, upto) => {
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.beginPath();
    const n = peaks && peaks.min ? peaks.min.length : 0;
    for (let x = 0; x < w; x += 1) {
      if (upto != null && x / w > upto) break;
      const i = n ? Math.min(n - 1, Math.floor((x / w) * n)) : 0;
      const lo = n ? peaks.min[i] : 0;
      const hi = n ? peaks.max[i] : 0;
      g.moveTo(x, h / 2 - hi * h / 2);
      g.lineTo(x, h / 2 - lo * h / 2);
    }
    g.stroke();
  };
  g.clearRect(0, 0, w, h);
  draw(EDITOR_COLORS.waveDim, 1);
  if (progress != null) draw(EDITOR_COLORS.wave, progress);
}

function Row({ entry, selected, progress, used, queue, onSelect, onTogglePreview, onAddSfx, onAddMusic, onDuration, onPeakError }) {
  const ref = useRef(null);
  const canvasRef = useRef(null);
  const [peaks, setPeaks] = useState(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const load = () => queue.request(entry, (result) => {
      if (result.error) { onPeakError(result.error); return; }
      setPeaks(result.peaks || null);
      if (Number.isFinite(result.durationSec)) onDuration(entry.id, result.durationSec);
    });
    if (!('IntersectionObserver' in window)) { load(); return undefined; }
    const io = new IntersectionObserver((items) => {
      if (items.some((item) => item.isIntersecting)) { io.disconnect(); load(); }
    }, { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [entry.id, entry, queue, onPeakError, onDuration]);
  useEffect(() => { if (canvasRef.current) drawWave(canvasRef.current, peaks, progress); }, [peaks, progress]);
  return (
    <div ref={ref} role="option" aria-selected={selected} className={'lib-row' + (selected ? ' is-selected' : '') + (progress != null ? ' is-previewing' : '')}
      tabIndex={selected ? 0 : -1} onMouseDown={(event) => { event.preventDefault(); onSelect(); }} onClick={() => onTogglePreview()}>
      <button type="button" className="lib-play" title={progress != null ? 'Stop preview' : 'Play preview'} aria-label={progress != null ? 'Stop preview' : 'Play preview'} onClick={(event) => { event.stopPropagation(); onTogglePreview(); }}>{progress != null ? stopIcon : playIcon}</button>
      <canvas ref={canvasRef} className="lib-wave" width={120} height={24} aria-hidden="true" />
      {used ? <span className="lib-used" title={used} aria-label={used} /> : null}
      <span className="lib-name" title={entry.path}>{entry.name}</span>
      <span className="lib-dur">{formatDuration(entry.durationSec)}</span>
      <span className="lib-actions">
        <button type="button" className="icon-btn lib-add" title="Add as sound effect" aria-label="Add as sound effect" onClick={(event) => { event.stopPropagation(); onAddSfx(); }}>{plusIcon}</button>
        <button type="button" className="icon-btn lib-add" title="Add as music" aria-label="Add as music" onClick={(event) => { event.stopPropagation(); onAddMusic(); }}>{noteIcon}</button>
      </span>
    </div>
  );
}

export const AudioLibrary = forwardRef(function AudioLibrary({ api, open, onOpenChange, logEvent }, ref) {
  const [entries, setEntries] = useState([]);
  const [folderName, setFolderName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [remembered, setRemembered] = useState(null);
  const [recents, setRecents] = useState([]);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState(() => {
    const saved = String(readPrefs().sort || 'name').toLowerCase();
    return SORT_MODES.includes(saved) ? saved : 'name';
  });
  const [selected, setSelected] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const previewIdRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [hasScanned, setHasScanned] = useState(false);
  const hasOpenedRef = useRef(false);
  const fallbackRef = useRef(null);
  const storeRef = useRef(null);
  const scanRef = useRef(null);
  const audioRef = useRef(null);
  const urlRef = useRef('');
  const filterInputRef = useRef(null);
  const barMainRef = useRef(null);
  const listRef = useRef(null);
  const wheelAccum = useRef(0);
  const usage = api.usage || { music: null, sfx: [] };

  const [queue] = useState(() => {
    const ctx = { current: null };
    const decode = async (entry) => {
      if (entry.size > MAX_WAVE_BYTES) return { peaks: null, durationSec: null };
      const file = await entryFile(entry);
      if (!file) return { peaks: null, durationSec: null };
      if (!ctx.current) ctx.current = new (window.AudioContext || window.webkitAudioContext)();
      const buffer = await ctx.current.decodeAudioData(await file.arrayBuffer());
      const channels = [];
      for (let c = 0; c < buffer.numberOfChannels; c += 1) channels.push(buffer.getChannelData(c));
      const mono = toMono(channels);
      const range = peaksForRange(buildPeaks(mono), mono, 0, mono.length, PEAK_COLUMNS);
      return { peaks: { min: range.min, max: range.max }, durationSec: buffer.duration };
    };
    return createPeakQueue({ decode, concurrency: 2 });
  });
  const entriesRef = useRef([]);
  useEffect(() => { entriesRef.current = entries; }, [entries]);
  const lookupEntry = (id) => entriesRef.current.find((entry) => entry.id === id) || null;

  const getStore = useCallback(() => {
    if (!storeRef.current) storeRef.current = createBrowseStore({ idb: window.indexedDB });
    return storeRef.current;
  }, []);
  const getAudio = () => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.volume = 0.8;
      audio.onended = () => stopPreview();
      audio.onerror = () => { stopPreview(); setMessage('Preview failed.'); };
      audio.addEventListener('timeupdate', () => { if (audio.duration) setProgress(Math.min(1, audio.currentTime / audio.duration)); });
      audioRef.current = audio;
    }
    return audioRef.current;
  };
  const stopPreview = useCallback(() => {
    const audio = audioRef.current;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = ''; }
    setPreviewId(null);
    previewIdRef.current = null;
    setProgress(0);
    if (api.onPreview) api.onPreview({ preview: null });
  }, [api]);
  useImperativeHandle(ref, () => ({
    stopPreview,
    focusFilter: () => { filterInputRef.current?.focus(); },
    focusBar: () => { barMainRef.current?.focus(); }
  }), [stopPreview]);

  const loadRoot = useCallback(async (handle, name) => {
    if (scanRef.current) scanRef.current.abort();
    const controller = new AbortController();
    scanRef.current = controller;
    setEntries([]);
    setFolderName(name);
    setMessage('');
    setRemembered(null);
    setScanning(true);
    try {
      const result = await scanDirectory(handle, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setEntries(result.entries);
      setHasScanned(true);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      setMessage(e && e.message ? e.message : String(e));
    } finally {
      if (!controller.signal.aborted) setScanning(false);
    }
  }, []);
  const saveFolder = async (handle) => {
    try {
      const store = getStore();
      await store.put(handle, handle.name);
      await store.addRecent(handle, handle.name);
    } catch (e) {
      logEvent('Audio library: folder not saved: ' + (e && e.message ? e.message : String(e)));
    }
  };
  const pickFolder = async () => {
    if (window.showDirectoryPicker) {
      let handle;
      try {
        handle = await window.showDirectoryPicker({ mode: 'read' });
      } catch (e) {
        if (e && e.name === 'AbortError') { logEvent('Folder choice cancelled'); return; }
        setMessage(e && e.message ? e.message : String(e));
        return;
      }
      await saveFolder(handle);
      await loadRoot(handle, handle.name);
      return;
    }
    if (HAS_FALLBACK) { if (fallbackRef.current) fallbackRef.current.click(); return; }
    setMessage('This browser cannot open folders. Use the Choose file buttons on the lanes.');
  };
  const allowRemembered = async () => {
    if (!remembered) return;
    try {
      const state = await remembered.handle.requestPermission({ mode: 'read' });
      if (state === 'granted') { setRemembered(null); await loadRoot(remembered.handle, remembered.name); }
      else setMessage('Permission was not granted for ' + remembered.name + '.');
    } catch (e) { setMessage(e && e.message ? e.message : String(e)); }
  };
  const openRecent = async (item) => {
    try {
      const state = await item.handle.queryPermission({ mode: 'read' });
      if (state === 'granted') await loadRoot(item.handle, item.name);
      else if (state === 'prompt') setRemembered(item);
      else setMessage('Permission was not granted for ' + item.name + '.');
    } catch (e) { setMessage(e && e.message ? e.message : String(e)); }
  };
  const onFallbackFiles = (event) => {
    const files = Array.from(event.target.files || []).filter((file) => isAudioName(file.name));
    const next = files.map((file) => ({ id: file.name + ':' + file.size, name: file.name, path: file.webkitRelativePath || file.name, size: file.size, lastModified: file.lastModified, file }));
    setEntries(next);
    setFolderName('Local files');
    setHasScanned(true);
    setMessage('');
    event.target.value = '';
  };
  const addSfxEntry = async (entry) => { const file = await entryFile(entry); if (file) api.addSfx(file); };
  const addMusicEntry = async (entry) => { const file = await entryFile(entry); if (file) api.addMusic(file); };
  const onDuration = useCallback((id, durationSec) => setEntries((prev) => prev.map((entry) => entry.id === id && !Number.isFinite(entry.durationSec) ? withDuration(entry, durationSec) : entry)), []);
  const onPeakError = useCallback((text) => setMessage(text), []);
  const startPreview = async (entry) => {
    const file = await entryFile(entry);
    if (!file) return;
    stopPreview();
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    const audio = getAudio();
    audio.src = url;
    previewIdRef.current = entry.id;
    setPreviewId(entry.id);
    setProgress(0);
    try { await audio.play(); if (api.onPreview) api.onPreview({ preview: entry.id }); }
    catch (e) { stopPreview(); setMessage(e && e.message ? e.message : String(e)); }
  };
  const usedTitles = (entry) => {
    const titles = [];
    if (usage.music && usage.music === entry.name) titles.push('Used as music');
    const count = usage.sfx.filter((name) => name === entry.name).length;
    if (count > 0) titles.push('Used as sound effect' + (count > 1 ? ' x' + count : ''));
    return titles.length ? titles.join(' · ') : null;
  };

  // Recents are cheap and need no folder; the remembered folder scan waits for
  // the first open so a closed library starts no scan or decode work.
  useEffect(() => {
    const cancelledRef = { current: false };
    (async () => {
      try {
        const store = getStore();
        const items = await store.listRecents();
        if (cancelledRef.current) return;
        setRecents(items);
      } catch (e) {
        if (!cancelledRef.current) setMessage(e && e.message ? e.message : String(e));
      }
    })();
    return () => { cancelledRef.current = true; };
  }, [getStore]);

  const restoreCancelled = useRef(false);
  useEffect(() => {
    if (!open) return undefined;
    if (hasOpenedRef.current) return undefined;
    hasOpenedRef.current = true;
    restoreCancelled.current = false;
    (async () => {
      try {
        const store = getStore();
        const record = await store.get();
        if (restoreCancelled.current || !record) return;
        const state = await record.handle.queryPermission({ mode: 'read' });
        if (restoreCancelled.current) return;
        if (state === 'granted') await loadRoot(record.handle, record.name);
        else if (state === 'prompt') setRemembered(record);
      } catch (e) {
        if (!restoreCancelled.current) setMessage(e && e.message ? e.message : String(e));
      }
    })();
    return () => { restoreCancelled.current = true; };
  }, [open, loadRoot, getStore]);

  useEffect(() => () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.removeAttribute('src'); }
    if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = ''; }
  }, []);

  const view = buildLibraryView({ entries, filter, sort });
  const selectedIndex = view.rows.findIndex((r) => r.id === selected);
  const toggle = () => onOpenChange(!open);
  const onListKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (view.rows.length === 0) return;
      const idx = view.rows.findIndex((r) => r.id === selected);
      setSelected(view.rows[Math.min(idx + 1, view.rows.length - 1)].id);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (view.rows.length === 0) return;
      const idx = view.rows.findIndex((r) => r.id === selected);
      setSelected(view.rows[Math.max(idx - 1, 0)].id);
    }
  };

  useEffect(() => {
    if (!open || selectedIndex < 0) return;
    const list = listRef.current;
    if (list) list.scrollTop = selectedIndex * ROW_HEIGHT;
  }, [selectedIndex, open]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const dy = event.deltaMode === 1 ? event.deltaY * ROW_HEIGHT : event.deltaY;
      wheelAccum.current += dy;
      const maxScroll = list.scrollHeight - list.clientHeight;
      if (wheelAccum.current >= ROW_HEIGHT) {
        list.scrollTop = Math.min(list.scrollTop + ROW_HEIGHT, maxScroll);
        wheelAccum.current = 0;
      } else if (wheelAccum.current <= -ROW_HEIGHT) {
        list.scrollTop = Math.max(list.scrollTop - ROW_HEIGHT, 0);
        wheelAccum.current = 0;
      }
    };
    list.addEventListener('wheel', onWheel, { passive: false });
    return () => list.removeEventListener('wheel', onWheel, { passive: false });
  }, []);

  const barCount = hasScanned
    ? (filter.trim() ? view.rows.length + ' of ' + entries.length + ' files' : entries.length + ' files')
    : null;

  return (
    <div className="lib-panel" onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onOpenChange(false); } }}>
      <div className={'lib-body' + (open ? ' is-open' : '')}>
        <div className="lib-body-inner">
          {recentsOpen ? (
            <div className="lib-recents">
              {recents.length === 0 ? <span className="lib-msg">No recent folders.</span> : recents.map((item) => (
                <button key={item.name} type="button" className="lib-recent" title={item.name} onClick={() => openRecent(item)}>{item.name}</button>
              ))}
            </div>
          ) : null}
          <div ref={listRef} className="lib-list" id="lib-list" role="listbox" aria-label="Audio files" inert={open ? undefined : ''} aria-hidden={!open} style={{ height: view.rows.length ? undefined : 'auto' }} onKeyDown={onListKeyDown}>
            {scanning ? <div className="lib-empty">Scanning... <button type="button" className="lib-stop" onClick={() => { if (scanRef.current) scanRef.current.abort(); setScanning(false); }}>Stop</button></div> : null}
            {!scanning && !folderName && !remembered ? <div className="lib-empty lib-dashed"><span>Choose a folder with your sounds and music</span><button type="button" className="lib-primary" onClick={pickFolder}>Choose folder</button></div> : null}
            {!scanning && remembered ? <div className="lib-empty"><span>Allow access to {remembered.name}</span><button type="button" className="lib-primary" onClick={allowRemembered}>Allow</button></div> : null}
            {!scanning && folderName && entries.length === 0 && !filter.trim() ? <div className="lib-empty">No files found</div> : null}
            {!scanning && folderName && filter.trim() && view.rows.length === 0 ? <div className="lib-empty">No files match</div> : null}
            {view.capped ? <div className="lib-capped">Showing the first 500 files</div> : null}
            {view.rows.map((entry) => (
              <Row key={entry.id} entry={entry} selected={selected === entry.id} progress={previewId === entry.id ? progress : null} queue={queue}
                onSelect={() => setSelected(entry.id)} onTogglePreview={() => {
                  const live = lookupEntry(entry.id) || entry;
                  if (previewIdRef.current === live.id) stopPreview();
                  else startPreview(live);
                }}
                onAddSfx={() => addSfxEntry(lookupEntry(entry.id) || entry)} onAddMusic={() => addMusicEntry(lookupEntry(entry.id) || entry)}
                onDuration={onDuration} onPeakError={onPeakError} used={usedTitles(entry)} />
            ))}
          </div>
          {message ? <div className="lib-msg" role="alert">{message}</div> : null}
        </div>
      </div>
      <div className="lib-bar">
        <button ref={barMainRef} type="button" className="lib-bar-main" aria-expanded={open} aria-controls="lib-list" aria-label="Audio library" title="Audio library" onClick={toggle}>
          <span className="lib-bar-icon">{folderIcon}</span>
          <span className="lib-bar-label">AUDIO LIBRARY</span>
          <span className="lib-bar-name" title={folderName}>{folderName || 'No folder'}</span>
          {barCount ? <span className="lib-bar-count">{barCount}</span> : null}
        </button>
        {open ? (
          <>
            <input ref={filterInputRef} className="lib-filter" type="text" aria-label="Filter files" placeholder="Filter files" value={filter} onChange={(event) => {
              const next = event.target.value;
              setFilter(next);
              const rows = buildLibraryView({ entries, filter: next, sort }).rows;
              setSelected(rows.length ? rows[0].id : null);
            }} />
            {filter ? <button type="button" className="lib-clear" aria-label="Clear filter" title="Clear filter" onClick={() => setFilter('')}>×</button> : null}
            <select className="lib-sort" aria-label="Sort files" value={sort} onChange={(event) => { const next = event.target.value; setSort(next); writePrefs({ sort: next }); const rows = buildLibraryView({ entries, filter, sort: next }).rows; setSelected(rows.length ? rows[0].id : null); }}>
              <option value="name">Name</option><option value="newest">Newest</option><option value="duration">Duration</option>
            </select>
            <button type="button" className="icon-btn lib-recents-btn" title="Recent folders" aria-label="Recent folders" onClick={() => setRecentsOpen((value) => !value)}>{clockIcon}</button>
            <button type="button" className="icon-btn lib-change" title="Change folder" aria-label="Change folder" onClick={pickFolder}>{folderIcon}</button>
          </>
        ) : null}
        <button type="button" className="lib-chevron" aria-label={open ? 'Hide audio library' : 'Show audio library'} onClick={toggle}>{open ? chevronUpIcon : chevronDownIcon}</button>
      </div>
      <input ref={fallbackRef} type="file" multiple hidden webkitdirectory="true" onChange={onFallbackFiles} />
    </div>
  );
});