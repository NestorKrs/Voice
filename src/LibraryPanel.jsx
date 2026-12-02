import { useEffect, useRef, useState } from 'react';
import { TAG_CATEGORIES } from './deliveryTags.js';
import { loadManifest } from './libraryClient.js';
import { voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState } from './libraryModel.js';

const PREFS_KEY = 'voice.library';
const GENDER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];
// Short display names for the category tabs; a category id without a short name falls back to its TAG_CATEGORIES label.
const CATEGORY_SHORT = { emotion: 'Emotion', delivery: 'Delivery', acoustic: 'Sounds', scenario: 'Scenes', tone: 'Tone' };
const CATEGORY_TABS = [{ id: 'all', label: 'All' }, ...TAG_CATEGORIES.map((c) => ({ id: c.id, label: CATEGORY_SHORT[c.id] || c.label }))];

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
  const listRef = useRef(null);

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

  // Stop sample when panel unmounts (onClose is called by parent)
  useEffect(() => {
    return () => { stopSample(); };
  }, []);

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
    <div className="library-inline" role="region" aria-label="Tag library">
      {/* Toolbar: row 1 voice select + search, row 2 gender + category text tabs. Never shrinks. */}
      <div className="library-toolbar">
        <div className="library-toolbar-row1">
          <select className="library-voice-select" value={prefs.voiceId} onChange={(e) => setPrefs((p) => ({ ...p, voiceId: e.target.value }))} aria-label="Voice" disabled={voices.length === 0}>
            {voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            {voices.length === 0 && <option value="">No voices</option>}
          </select>
          <div className="library-search-wrap">
            <input className="library-search" type="text" placeholder="Search tags" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tags" />
          </div>
        </div>
        <div className="library-toolbar-row2">
          <div className="library-gender-picker" role="group" aria-label="Gender filter">
            {GENDER_TABS.map((g) => (
              <button key={g.id} type="button" className={prefs.gender === g.id ? 'active' : ''} onClick={() => setPrefs((p) => ({ ...p, gender: g.id, voiceId: '' }))}>{g.label}</button>
            ))}
          </div>
          <div className="library-category-tabs" role="tablist" aria-label="Tag categories">
            {CATEGORY_TABS.map((c) => (
              <button key={c.id} type="button" role="tab" className={prefs.category === c.id ? 'active' : ''} onClick={() => setPrefs((p) => ({ ...p, category: c.id }))}>{c.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Status hints (loading, error, no voices, sample error) */}
      <div className="library-status" aria-live="polite">
        {loading ? <span className="library-hint">Loading samples...</span> : null}
        {error ? <span className="library-hint library-error">{error}</span> : null}
        {sampleError ? <span className="library-hint library-error">{sampleError}</span> : null}
        {!loading && !error && manifest && voices.length === 0 ? <span className="library-hint library-error">No voices match this filter.</span> : null}
      </div>

      {/* The list, the ONLY element that scrolls */}
      <div className="library-list" ref={listRef} role="list" aria-label="Tags">
        {rows.map((tag) => {
          const rs = rowState({ tag, voiceId: resolvedVoiceId, root: rootResult.ok ? rootResult.root : '', playing: playingId !== null, reading });
          const isPlaying = playingId === tag.id;
          const hasFile = rs.playReason !== 'Choose a voice.' && !rs.playDisabled;
          return (
            <div
              key={tag.id}
              className={'library-row' + (isPlaying ? ' playing' : '') + (!hasFile ? ' no-file' : '')}
              role="button"
              tabIndex={0}
              aria-disabled={rs.playDisabled ? 'true' : undefined}
              title={rs.playDisabled ? rs.playReason : (isPlaying ? 'Stop' : 'Play')}
              onClick={() => { if (rs.playDisabled) return; playTag(tag); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (rs.playDisabled) return;
                  playTag(tag);
                }
              }}
            >
              {/* Line 1: tag name on the left, then one adjacent group: play/stop icon + Insert */}
              <div className="library-row-line1">
                <span className="library-tag-name">{tag.tag}</span>
                <div className="library-row-actions">
                  <span className="library-play-icon" aria-hidden="true">
                    {isPlaying
                      ? <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 6h12v12H6z"/></svg>
                      : <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
                  </span>
                  <button type="button" className="btn-secondary library-insert-btn" disabled={rs.insertDisabled} title={rs.insertReason || 'Insert tag'} onClick={(e) => { e.stopPropagation(); insertTag(tag); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); }}>Insert</button>
                </div>
              </div>
              {/* Line 2: the sentence in small dim text */}
              <div className="library-row-line2">
                <span className="library-sentence">{tag.sentence}</span>
              </div>
              {/* Line 3: the note in accent colour (only when present) */}
              {tag.note ? <div className="library-row-line3"><span className="library-note">{tag.note}</span></div> : null}
              {/* No file message */}
              {!hasFile && <div className="library-no-file">No sample for this voice.</div>}
            </div>
          );
        })}
        {rows.length === 0 && !loading && !error && manifest && voices.length > 0 && (
          <div className="library-empty">No tags match the current filter.</div>
        )}
      </div>

      {/* "Samples: <root> <folder icon>" footer, dim, pinned to the bottom */}
      <div className="library-footer">
        <div className="library-footer-root">
          <span className="library-footer-label">Samples:</span>
          <span className="library-footer-value" title={displayRoot}>{displayRoot}</span>
          {!editingRoot ? (
            <button type="button" className="icon-btn library-footer-icon" aria-label="Change samples location" title="Change samples location" onClick={() => { setRootInput(prefs.root || ''); setEditingRoot(true); setFooterError(''); }}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            </button>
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
