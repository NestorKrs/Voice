export function TextIconRow({ handleStart, canStart, stats, plural, fileInputRef, handleClearText, setTextFullscreen, handleLoadFile }) {
  return (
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
  );
}