import { useEffect, useRef, useState } from 'react';
import { toggleSelection } from './mixBrowse.js';
import { isVideoName } from './mixVideo.js';
import { nodeId, toggleExpanded, flattenRows, keyAction, typeJump } from './mixBrowseTree.js';
import { createBrowseStore } from './mixBrowseStore.js';

// Read-only folder tree for the Mixer. Folders are read lazily on expand;
// a file is only read (getFile) at button, drag-drop or preview time.
// This panel never writes and never makes a network request.
const folderSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>);
const noteSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>);
const chevronSvg = (<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>);
const musicSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>);
const effectSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>);
const playSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>);
const stopSvg = (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="6" width="12" height="12" /></svg>);
const TREE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];

export default function MixerBrowser({ logEvent, dragRef, onUseAsMusic, onUseAsVideo, onAddEffect, onError, musicName = '', effectNames = [] }) {
  const [rootName, setRootName] = useState('');
  const [loaded, setLoaded] = useState({});
  const [expanded, setExpanded] = useState([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [focusId, setFocusId] = useState(null);
  const [remembered, setRemembered] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [recents, setRecents] = useState([]);
  const [sizes, setSizes] = useState({});
  const previewUrlRef = useRef('');
  const audioRef = useRef(null);
  const handlesRef = useRef(new Map());
  const rowRefs = useRef(new Map());
  const dragSeqRef = useRef(0);
  const browseStoreRef = useRef(null);
  const treeScrollRef = useRef(null);
  const typeBufferRef = useRef({ text: '', timer: null });
  const scrollTimerRef = useRef(null);
  const sizesRequestedRef = useRef(new Set());
  const getBrowseStore = () => {
    if (!browseStoreRef.current) browseStoreRef.current = createBrowseStore({ idb: window.indexedDB });
    return browseStoreRef.current;
  };

  const canOpenFolders = typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
  const formatSize = (bytes) => {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };
  const persistFolderState = (nextExpanded) => {
    const top = treeScrollRef.current ? treeScrollRef.current.scrollTop : 0;
    getBrowseStore().setFolderState(nextExpanded, top).catch((e) => fail(e && e.message ? e.message : String(e)));
  };
  const rows = flattenRows({ loaded, expanded, query });
  const folderOpen = rootName !== '' || Object.prototype.hasOwnProperty.call(loaded, '');

  const fail = (message) => {
    logEvent(message);
    if (onError) onError(message);
  };

  const getFileSafe = async (handle, name) => {
    try {
      return await handle.getFile();
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser file failed: ' + name + ' ' + message);
      return null;
    }
  };

  const readDirectory = async (handle, parentId) => {
    const list = [];
    for await (const entry of handle.values()) {
      handlesRef.current.set(nodeId(parentId, entry.name), entry);
      list.push({ name: entry.name, kind: entry.kind === 'directory' ? 'directory' : 'file' });
    }
    return list;
  };

  const loadRoot = async (handle, name, restore = null) => {
    setLoaded({});
    setExpanded(restore && Array.isArray(restore.expanded) ? restore.expanded : []);
    setSelected([]);
    setFocusId(null);
    handlesRef.current.clear();
    const entries = await readDirectory(handle, '');
    setRootName(name);
    setLoaded({ '': entries });
    if (restore && restore.scrollTop) {
      const top = restore.scrollTop;
      setTimeout(() => { if (treeScrollRef.current) treeScrollRef.current.scrollTop = top; }, 0);
    }
  };

  const openFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'read' });
      await loadRoot(handle, handle.name);
      setQuery('');
      try {
        await getBrowseStore().put(handle, handle.name);
        await getBrowseStore().addRecent(handle, handle.name);
        setRecents(await getBrowseStore().listRecents());
      } catch (e) {
        const message = e && e.message ? e.message : String(e);
        fail(message);
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser open failed: ' + message);
    }
  };

  const reconnectFolder = async () => {
    if (!remembered) return;
    try {
      const permission = await remembered.handle.requestPermission({ mode: 'read' });
      if (permission === 'granted') {
        const record = remembered;
        setRemembered(null);
        await loadRoot(record.handle, record.name, record);
      } else {
        fail('Permission was not granted for ' + remembered.name + '.');
      }
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
    }
  };

  const reconnectRecent = (item) => async () => {
    try {
      const permission = await item.handle.queryPermission({ mode: 'read' });
      if (permission === 'granted') {
        setRemembered(null);
        await loadRoot(item.handle, item.name);
      } else if (permission === 'prompt') {
        setRemembered(item);
      } else {
        fail('Permission was not granted for ' + item.name + '.');
      }
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const recentItems = await getBrowseStore().listRecents();
        if (!cancelled && recentItems.length > 0) setRecents(recentItems);
        const record = await getBrowseStore().get();
        if (!record || cancelled) return;
        const permission = await record.handle.queryPermission({ mode: 'read' });
        if (cancelled) return;
        if (permission === 'granted') {
          await loadRoot(record.handle, record.name, record);
        } else if (permission === 'prompt') {
          setRemembered(record);
        }
      } catch (e) {
        if (cancelled) return;
        const message = e && e.message ? e.message : String(e);
        fail(message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const readSubfolder = async (row) => {
    const handle = handlesRef.current.get(row.id);
    if (!handle) return true;
    try {
      const entries = await readDirectory(handle, row.id);
      setLoaded((prev) => ({ ...prev, [row.id]: entries }));
      return true;
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser folder failed: ' + row.name + ' ' + message);
      setExpanded((prev) => toggleExpanded(prev, row.id));
      return false;
    }
  };

  const toggleDirectory = async (row) => {
    const next = toggleExpanded(expanded, row.id);
    setExpanded(next);
    persistFolderState(next);
    if (!expanded.includes(row.id) && !Object.prototype.hasOwnProperty.call(loaded, row.id)) await readSubfolder(row);
  };

  const selectedHandles = () => selected
    .map((id) => handlesRef.current.get(id))
    .filter(Boolean);

  const onFileDragStart = (row) => (event) => {
    const handles = selected.includes(row.id) ? selectedHandles() : [handlesRef.current.get(row.id)].filter(Boolean);
    if (handles.length === 0) return;
    dragSeqRef.current += 1;
    dragRef.current = { handles, at: dragSeqRef.current };
    event.dataTransfer.setData('application/x-voice-browser', String(dragSeqRef.current));
    event.dataTransfer.effectAllowed = 'copy';
    const ghost = document.createElement('div');
    ghost.className = 'mixer-browser-ghost';
    ghost.textContent = handles.length > 1 ? handles.length + ' files' : row.name;
    document.body.appendChild(ghost);
    event.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => ghost.remove(), 0);
  };

  const onFileDragEnd = () => {
    dragRef.current = null;
  };

  const useAsMusic = (row) => async (event) => {
    event.stopPropagation();
    const handle = handlesRef.current.get(row.id);
    if (!handle) return;
    const file = await getFileSafe(handle, row.name);
    if (file) onUseAsMusic(file);
  };

  const useAsVideo = (row) => async (event) => {
    event.stopPropagation();
    const handle = handlesRef.current.get(row.id);
    if (!handle) return;
    const file = await getFileSafe(handle, row.name);
    if (file && onUseAsVideo) onUseAsVideo(file);
  };

  const addAsEffect = (row) => async (event) => {
    event.stopPropagation();
    const handles = selected.includes(row.id) && selectedHandles().length > 0 ? selectedHandles() : [handlesRef.current.get(row.id)].filter(Boolean);
    const files = [];
    for (const handle of handles) {
      const file = await getFileSafe(handle, handle.name);
      if (file) files.push(file);
    }
    if (files.length > 0) onAddEffect(files);
  };

  const releasePreviewUrl = () => { if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = ''; } };
  const stopPreview = () => { if (audioRef.current) audioRef.current.pause(); releasePreviewUrl(); setPlayingId(null); };
  const getPreviewAudio = () => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.onended = () => { releasePreviewUrl(); setPlayingId(null); };
      audio.onerror = () => {
        const message = audio.error && audio.error.message ? audio.error.message : 'Preview failed';
        releasePreviewUrl(); setPlayingId(null); fail(message);
        logEvent('Mixer browser preview failed: ' + message);
      };
      audioRef.current = audio;
    }
    return audioRef.current;
  };
  const runPreviewToggle = async (row) => {
    if (playingId === row.id) { stopPreview(); return; }
    const handle = handlesRef.current.get(row.id);
    if (!handle) return;
    try {
      stopPreview();
      const file = await handle.getFile();
      const url = URL.createObjectURL(file);
      previewUrlRef.current = url;
      const audio = getPreviewAudio();
      audio.src = url;
      setPlayingId(row.id);
      await audio.play();
    } catch (e) {
      releasePreviewUrl();
      setPlayingId(null);
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser preview failed: ' + row.name + ' ' + message);
    }
  };
  const togglePreview = (row) => async (event) => { event.stopPropagation(); await runPreviewToggle(row); };
  const ensureSize = async (row) => {
    if (sizesRequestedRef.current.has(row.id)) return;
    sizesRequestedRef.current.add(row.id);
    const handle = handlesRef.current.get(row.id);
    if (!handle) return;
    try {
      const file = await handle.getFile();
      const label = formatSize(file.size);
      if (label) setSizes((prev) => ({ ...prev, [row.id]: label }));
    } catch {
      // Size is only tooltip metadata; a failed read leaves the plain name.
    }
  };
  useEffect(() => () => { if (audioRef.current) audioRef.current.pause(); releasePreviewUrl(); }, []);

  const focusRow = (id) => {
    setFocusId(id);
    setTimeout(() => {
      const el = rowRefs.current.get(id);
      if (el) el.focus();
    }, 0);
  };

  const onTreeKeyDown = (event) => {
    const index = rows.findIndex((r) => r.id === focusId);
    if (event.key === ' ') {
      if (index < 0) return;
      const row = rows[index];
      if (row.kind !== 'file') return;
      event.preventDefault();
      setSelected((prev) => toggleSelection(prev, row.id, true));
      return;
    }
    if (event.key === 'Enter') {
      if (index < 0) return;
      event.preventDefault();
      const row = rows[index];
      if (row.kind === 'file') runPreviewToggle(row);
      else if (row.kind === 'directory') toggleDirectory(row);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const buf = typeBufferRef.current;
      if (buf.timer) clearTimeout(buf.timer);
      buf.text += event.key;
      buf.timer = setTimeout(() => { buf.text = ''; }, 800);
      const jump = typeJump(rows, index, buf.text);
      if (jump && rows[jump.focus]) focusRow(rows[jump.focus].id);
      return;
    }
    if (!TREE_KEYS.includes(event.key)) return;
    event.preventDefault();
    if (index < 0) return;
    const action = keyAction(rows, index, event.key);
    if (!action) return;
    if (action.focus != null) {
      if (rows[action.focus]) focusRow(rows[action.focus].id);
    } else if (action.expand) {
      const row = rows[index];
      const next = expanded.includes(action.expand) ? expanded : toggleExpanded(expanded, action.expand);
      setExpanded(next);
      persistFolderState(next);
      if (!Object.prototype.hasOwnProperty.call(loaded, action.expand)) readSubfolder(row);
    } else if (action.collapse) {
      const next = toggleExpanded(expanded, action.collapse);
      setExpanded(next);
      persistFolderState(next);
    }
  };

  const focusedIndex = rows.findIndex((r) => r.id === focusId);
  const firstFocusable = rows.findIndex((r) => r.kind === 'directory' || r.kind === 'file');
  const tabbableIndex = focusedIndex >= 0 ? focusedIndex : firstFocusable;

  const renderRow = (row, index) => {
    const style = { paddingLeft: (8 + row.depth * 14) + 'px' };
    if (row.kind === 'directory') {
      return (
        <div
          key={row.id}
          role="treeitem"
          aria-level={row.depth + 1}
          aria-expanded={row.expanded}
          className="mixer-browser-row mixer-browser-folder"
          style={style}
          tabIndex={index === tabbableIndex ? 0 : -1}
          ref={(el) => { if (el) rowRefs.current.set(row.id, el); else rowRefs.current.delete(row.id); }}
          draggable={row.kind === 'file'}
          onClick={() => toggleDirectory(row)}
          onDoubleClick={() => toggleDirectory(row)}
          onFocus={() => setFocusId(row.id)}
        >
          <span className={'mixer-browser-chevron' + (row.expanded ? ' mixer-browser-chevron-open' : '')}>{chevronSvg}</span>
          <span className="mixer-browser-icon">{folderSvg}</span>
          <span className="mixer-browser-name" title={row.name}>{row.name}</span>
        </div>
      );
    }
    if (row.kind === 'file') {
      const isSelected = selected.includes(row.id);
      const isPlaying = playingId === row.id;
      const isMusic = musicName !== '' && row.name === musicName;
      const isEffect = effectNames.includes(row.name);
      const sizeLabel = sizes[row.id] || '';
      return (
        <div
          key={row.id}
          role="treeitem"
          aria-level={row.depth + 1}
          aria-selected={isSelected}
          className={'mixer-browser-row' + (isSelected ? ' mixer-browser-row-selected' : '') + (isPlaying ? ' mixer-browser-row-selected mixer-browser-playing' : '')}
          style={style}
          tabIndex={index === tabbableIndex ? 0 : -1}
          ref={(el) => { if (el) rowRefs.current.set(row.id, el); else rowRefs.current.delete(row.id); }}
          draggable={row.kind === 'file'}
          onClick={(event) => setSelected((prev) => toggleSelection(prev, row.id, event.ctrlKey || event.metaKey || event.shiftKey))}
          onDoubleClick={() => runPreviewToggle(row)}
          onMouseEnter={() => ensureSize(row)}
          onFocus={() => { setFocusId(row.id); ensureSize(row); }}
          onDragStart={onFileDragStart(row)}
          onDragEnd={onFileDragEnd}
        >
          <span className="mixer-browser-icon">{noteSvg}</span>
          <span className="mixer-browser-name" title={sizeLabel ? row.name + ' (' + sizeLabel + ')' : row.name}>{row.name}</span>
          {isMusic ? <span className="mixer-browser-badge mixer-browser-badge-music" title="Current music" aria-label="Current music" /> : null}
          {isEffect ? <span className="mixer-browser-badge mixer-browser-badge-sfx" title="In sound effects" aria-label="In sound effects" /> : null}
          <span className="mixer-browser-actions">
            <button type="button" className="icon-btn mixer-browser-action" title={isPlaying ? 'Stop preview' : 'Play preview'} aria-label={isPlaying ? 'Stop preview' : 'Play preview'} onClick={togglePreview(row)}>{isPlaying ? stopSvg : playSvg}</button>
            <button type="button" className="icon-btn mixer-browser-action" title={isVideoName(row.name) ? 'Use as video' : 'Use as music'} aria-label={isVideoName(row.name) ? 'Use as video' : 'Use as music'} onClick={isVideoName(row.name) ? useAsVideo(row) : useAsMusic(row)}>{musicSvg}</button>
            <button type="button" className="icon-btn mixer-browser-action" title="Add as sound effect" aria-label="Add as sound effect" onClick={addAsEffect(row)}>{effectSvg}</button>
          </span>
        </div>
      );
    }
    return (
      <div
        key={row.id}
        role="treeitem"
        aria-level={row.depth + 1}
        aria-hidden={false}
        className="mixer-browser-row mixer-browser-dimrow"
        style={style}
        draggable={row.kind === 'file'}
      >
        <span className="mixer-browser-name" title={row.name}>{row.name}</span>
      </div>
    );
  };

  if (!folderOpen) {
    return (
      <div className="mixer-browser" data-no-box>
        <div className="mixer-browser-empty">
          <div className="mixer-browser-dimline">Open a folder with your music and sound effects.</div>
          <span className="mixer-browser-empty-actions">
            <button
              type="button"
              disabled={!canOpenFolders}
              title={canOpenFolders ? undefined : 'This browser cannot open folders. Use Brave or Chrome.'}
              onClick={openFolder}
            >Open folder</button>
            {remembered ? <button type="button" onClick={reconnectFolder}>Reconnect {remembered.name}</button> : null}
          </span>
          {recents.length > 0 ? (
            <span className="mixer-browser-recents">
              <span className="mixer-browser-dimline">Recent folders:</span>
              {recents.map((item) => (
                <button key={item.name} type="button" className="mixer-browser-recent" title={item.name} onClick={reconnectRecent(item)}>{item.name}</button>
              ))}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mixer-browser" data-no-box>
      <div className="mixer-browser-head">
        <span className="mixer-browser-icon">{folderSvg}</span>
        <span className="mixer-browser-root" title={rootName}>{rootName}</span>
        <button
          type="button"
          className="mixer-browser-change"
          disabled={!canOpenFolders}
          title={canOpenFolders ? undefined : 'This browser cannot open folders. Use Brave or Chrome.'}
          onClick={openFolder}
        >Change folder</button>
      </div>
      <input
        className="mixer-browser-filter"
        type="text"
        aria-label="Filter files"
        placeholder="Filter files"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() ? <div className="mixer-browser-dimline">Filter searches opened folders only.</div> : null}
      <div
        className="mixer-browser-list"
        role="tree"
        aria-label="Folder tree"
        onKeyDown={onTreeKeyDown}
        ref={treeScrollRef}
        onScroll={(event) => {
          if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
          const top = event.currentTarget.scrollTop;
          scrollTimerRef.current = setTimeout(() => {
            getBrowseStore().setFolderState(expanded, top).catch((e) => fail(e && e.message ? e.message : String(e)));
          }, 300);
        }}
      >
        {rows.map(renderRow)}
      </div>
      <div className="mixer-browser-dimline">Drag a file onto SFX or MUSIC.</div>
    </div>
  );
}
