import { useEffect, useRef, useState } from 'react';
import { TAG_CATEGORIES } from './deliveryTags.js';
import { loadManifest } from './libraryClient.js';
import { parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState } from './libraryModel.js';

const PREFS_KEY = 'voice.library';
const GENDER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];
const CATEGORY_TABS = [{ id: 'all', label: 'All' }, ...TAG_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))];

function readPrefs() {
  try {
    return normalizeLibraryPrefs(JSON.parse(localStorage.getItem(PREFS_KEY) || 'null'));
  } catch {
    return normalizeLibraryPrefs(null);
  }
}

export default function LibraryPanel({ base, onClose, onInsert, reading, onLog, onStopSelection, mainActive, selectionActive }) {
  const [manifest, setManifest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [prefs, setPrefs] = useState(readPrefs);
  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState(null);
  const [sampleError, setSampleError] = useState('');
  const [footerError, setFooterError] = useState('');
  const [editingRoot, setEditingRoot] = useState(false);
  const [rootInput, setRootInput] = useState('');
  const audioRef = useRef(null);
  const fallbackTimeoutRef = useRef(null);

  const stopSample = () => {
    const a = audioRef.current;
    if (a) {
      try { a.pause(); } catch {}
      try { a.src = ''; } catch {}
      a.onended = null;
      a.onerror = null;
    }
    if (fallbackTimeoutRef.current) {
      clearTimeout(fallbackTimeoutRef.current);
      fallbackTimeoutRef.current = null;
    }
    setPlayingId(null);
  };

  // One shared audio element for the panel's lifetime.
  useEffect(() => {
    audioRef.current = new Audio();
    return () => {
      const a = audioRef.current;
      if (a) { try { a.pause(); } catch {} try { a.src = ''; } catch {} }
      audioRef.current = null;
    };
  }, []);

  // Compute the library root from base/origin/override
  const computeRoot = (override) => libraryRoot({ baseUrl: base, origin: window.location.origin, override });

  // Load the manifest the first time the panel opens, or when root changes.
  useEffect(() => {
    let alive = true;
    const rootResult = computeRoot(prefs.root);
    if (!rootResult.ok) {
      if (!alive) return;
      setError(rootResult.reason);
      setLoading(false);
      return;
    }
    const root = rootResult.root;
    loadManifest(root).then((r) => {
      if (!alive) return;
      if (r.ok) { setManifest(r.manifest); setError(''); }
      else setError(r.reason);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [base, prefs.root]);

  // Persist prefs.
  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }, [prefs]);

  // Resolve voiceId to a valid voice in the manifest for the current gender filter.
  // This runs whenever manifest, gender, or stored voiceId changes.
  const resolvedVoiceId = manifest ? resolveVoiceId(manifest, prefs) : prefs.voiceId;

  // If resolved voiceId differs from stored, update prefs (but avoid infinite loop)
  useEffect(() => {
    if (manifest && resolvedVoiceId !== prefs.voiceId) {
      setPrefs(p => ({ ...p, voiceId: resolvedVoiceId }));
    }
  }, [manifest, resolvedVoiceId, prefs.voiceId]);

  // Starting main playback or a selection read stops any sample.
  useEffect(() => { if (mainActive) stopSample(); }, [mainActive]);
  useEffect(() => { if (selectionActive) stopSample(); }, [selectionActive]);

  const playTag = (tag) => {
    if (playingId === tag.id) { stopSample(); return; }
    onStopSelection();
    const rootResult = computeRoot(prefs.root);
    if (!rootResult.ok) { setSampleError(rootResult.reason); return; }
    const url = sampleUrl(rootResult.root, manifest, tag.id, resolvedVoiceId);
    if (!url) { setSampleError('No sample recorded for this voice.'); return; }
    setSampleError('');
    const a = audioRef.current;
    if (!a) return;
    // Clear previous handlers before setting new ones
    a.onended = null;
    a.onerror = null;
    a.onended = () => {
      a.onended = null;
      setPlayingId(null);
    };
    a.onerror = () => {
      const msg = a.error && a.error.message ? a.error.message : (a.error && a.error.code ? 'code ' + a.error.code : 'audio error');
      const reason = 'Sample failed to play (' + msg + ') from ' + url + '.';
      setSampleError(reason);
      onLog(reason);
      setPlayingId(null);
    };
    a.src = url;
    // Wait for the audio to be loadable before playing to avoid "Empty src attribute" race
    // and to catch decode errors early (FFmpegDemuxer errors).
    const onCanPlay = () => {
      a.removeEventListener('canplay', onCanPlay);
      a.play().catch(() => {
        const msg = a.error && a.error.message ? a.error.message : (a.error && a.error.code ? 'code ' + a.error.code : 'audio error');
        const reason = 'Sample failed to play (' + msg + ') from ' + url + '.';
        setSampleError(reason);
        onLog(reason);
        setPlayingId(null);
      });
    };
    a.addEventListener('canplay', onCanPlay, { once: true });
    // Fallback: if canplay doesn't fire within 2s, try playing anyway
    fallbackTimeoutRef.current = setTimeout(() => {
      a.removeEventListener('canplay', onCanPlay);
      a.play().catch(() => {
        const msg = a.error && a.error.message ? a.error.message : (a.error && a.error.code ? 'code ' + a.error.code : 'audio error');
        const reason = 'Sample failed to play (' + msg + ') from ' + url + '.';
        setSampleError(reason);
        onLog(reason);
        setPlayingId(null);
      });
    }, 2000);
    a.addEventListener('play', () => {
      if (fallbackTimeoutRef.current) {
        clearTimeout(fallbackTimeoutRef.current);
        fallbackTimeoutRef.current = null;
      }
    }, { once: true });
    setPlayingId(tag.id);
    onLog('Library sample: ' + tag.id + ' / ' + resolvedVoiceId);
  };

  const insertTag = (tag) => {
    if (reading) return;
    onInsert({ kind: 'tag', snippet: formatInsert(tag.tag), label: tag.tag });
  };

  const close = () => { stopSample(); onClose(); };

  const handleRootSave = () => {
    const rootResult = computeRoot(rootInput.trim());
    if (!rootResult.ok) {
      setFooterError(rootResult.reason);
      return;
    }
    setFooterError('');
    setPrefs((p) => ({ ...p, root: rootResult.root }));
    setEditingRoot(false);
    setRootInput('');
  };

  const handleRootReset = () => {
    setFooterError('');
    setPrefs((p) => ({ ...p, root: undefined }));
    setEditingRoot(false);
    setRootInput('');
  };

  const rootResult = computeRoot(prefs.root);
  const displayRoot = rootResult.ok ? rootResult.root : (prefs.root || '(invalid)');

  const voices = manifest ? voicesFor(manifest, prefs.gender) : [];
  const rows = manifest ? tagsFor(manifest, { category: prefs.category, voiceId: resolvedVoiceId, query }) : [];

  return (
    <div className="library-panel" role="dialog" aria-modal="false" aria-label="Tag library" onKeyDown={(e) => {
      if (e.key === 'Escape') { e.stopPropagation(); stopSample(); onClose(); }
    }}>
      <div className="library-head">
        <span className="library-title">Tag library</span>
        <button className="icon-btn" title="Close tag library" aria-label="Close tag library" onClick={close}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>

      <div className="library-filters">
        <div className="segmented-text-picker">
          {GENDER_TABS.map((g) => (
            <button key={g.id} type="button" className={'segmented-text-button' + (prefs.gender === g.id ? ' active' : '')} onClick={() => setPrefs((p) => ({ ...p, gender: g.id, voiceId: '' }))}>{g.label}</button>
          ))}
        </div>
        <select className="library-voice" value={prefs.voiceId} onChange={(e) => setPrefs((p) => ({ ...p, voiceId: e.target.value }))} aria-label="Voice">
          {voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        <input className="library-search" type="text" placeholder="Search tags" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tags" />
      </div>

      <div className="slash-tabs library-tabs">
        {CATEGORY_TABS.map((c) => (
          <button key={c.id} type="button" className={prefs.category === c.id ? 'active' : ''} onClick={() => setPrefs((p) => ({ ...p, category: c.id }))}>{c.label}</button>
        ))}
      </div>

      {loading ? <div className="library-hint">Loading samples...</div> : null}
      {error ? <div className="library-hint library-error">{error}</div> : null}
      {sampleError ? <div className="library-hint library-error">{sampleError}</div> : null}
      {!loading && !error && manifest && voices.length === 0 ? <div className="library-hint library-error">No voices match this filter.</div> : null}

      <div className="library-rows">
        {rows.map((tag) => {
          const rs = rowState({ tag, voiceId: resolvedVoiceId, root: rootResult.ok ? rootResult.root : '', playing: playingId !== null, reading });
          return (
            <div className="library-row" key={tag.id}>
              <div className="library-row-main">
                <span className="library-tag">{tag.tag}</span>
                <span className="library-sentence">{tag.sentence}</span>
                {tag.note ? <span className="library-note">{tag.note}</span> : null}
              </div>
              <div className="library-row-actions">
                <button type="button" className="icon-btn" disabled={rs.playDisabled} title={rs.playReason || (playingId === tag.id ? 'Stop' : 'Play')} aria-label={playingId === tag.id ? 'Stop' : 'Play'} onClick={() => playTag(tag)}>
                  {playingId === tag.id
                    ? <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 6h12v12H6z"/></svg>
                    : <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
                </button>
                <button type="button" className="btn-secondary library-insert" disabled={rs.insertDisabled} title={rs.insertReason || 'Insert tag'} onClick={() => insertTag(tag)}>Insert</button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="library-footer">
        <div className="library-footer-root">
          <span className="library-footer-label">Samples:</span>
          <span className="library-footer-value">{displayRoot}</span>
          {!editingRoot ? (
            <button type="button" className="btn-secondary library-footer-change" onClick={() => { setRootInput(prefs.root || ''); setEditingRoot(true); setFooterError(''); }}>Change</button>
          ) : (
            <>
              <input type="text" className="library-footer-input" value={rootInput} onChange={(e) => setRootInput(e.target.value)} placeholder="/library/ or https://..." aria-label="Library root" />
              <button type="button" className="btn-primary library-footer-save" onClick={handleRootSave}>Save</button>
              <button type="button" className="btn-secondary library-footer-reset" onClick={handleRootReset}>Reset</button>
            </>
          )}
        </div>
        {footerError ? <div className="library-footer-error">{footerError}</div> : null}
      </div>
    </div>
  );
}