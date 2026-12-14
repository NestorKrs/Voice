import { useState, useEffect, useRef, useMemo } from 'react';
import { charWeights, charAtFraction, highlightRange, trimRange } from './highlight.js';

// The TTS pauses between sentences, so the linear estimate reaches the next
// sentence before the voice does. Pull the sentence highlight back by this.
const SENTENCE_DELAY = 0.15;

// The weighted lookup slows the word highlight across pauses, so lead it by
// this many seconds to keep it on the voice.
const WORD_LEAD_SECONDS = 0.12;

// A chunk with a silence map already follows the real voice, so its highlight
// gets no sentence delay and no word lead. Kept as a constant so it can be tuned.
const MAP_WORD_LEAD = 0;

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

export function TextReadView({ chunk, mode, engineRef, chunkIndex, mapRef, textZoom, onZoom, onSelectText, onSelectIcon, staticRange = null }) {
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
  }, [chunk, mode, engineRef, chunkIndex, mapRef, staticRange, weights]);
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