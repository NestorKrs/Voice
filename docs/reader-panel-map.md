# Reader panel map (E4 extraction)

Read-only, 2026-12-14, App.jsx 3167 lines (0.2.308-beta); no file changed, no tests run.

## 1. Grep hits (grep -nE "TextReadView|ShortcutsPanel|FontWeightControl|LeadingControl|TextToggle|renderHighlighted|ChunkRow|ActiveChunkRow|PlayerSeekBar|findMatches|jumpToMatch|handleFind" src/App.jsx)

```
7:import { findMatches, nextIndex } from './textFind.js';
37:import { ChunkRow } from './chunkRow.jsx';
107:const PlayerSeekBar = memo(function PlayerSeekBar({ store, panelActive, panelPosition, panelDuration, onSeek }) {
121:// itself and forwards the other (primitive, stable) props to ChunkRow.
122:const ActiveChunkRow = memo(function ActiveChunkRow({ store, status, isActive, ...rest }) {
129:  return <ChunkRow {...rest} status={status} isActive={isActive} progress={progress} />;
133:function FontWeightControl({ initial, onCommit }) {
150:function LeadingControl({ initial, onCommit }) {
167:function TextToggle({ children, onClick, selected, disabled, title, ariaLabel }) {
213:function renderHighlighted(text, range, hlRef) {
232:function TextReadView({ chunk, mode, engineRef, chunkIndex, mapRef, textZoom, onZoom, onSelectText, onSelectIcon, staticRange = null }) {
327:          {hlRange ? renderHighlighted(chunk, r, hlRef) : null}
336:function ShortcutsPanel({ view, onClose }) {
1355:  const matches = useMemo(() => findMatches(text, findQuery), [text, findQuery]);
1430:  const handleFindChange = (e) => {
1439:    const list = findMatches(text, q);
1452:  const jumpToMatch = (idx) => {
1469:  const handleFindNext = () => { jumpToMatch(nextIndex(findIndex, matches.length, 1)); };
1470:  const handleFindPrev = () => { jumpToMatch(nextIndex(findIndex, matches.length, -1)); };
1471:  const handleFindClear = () => { setFindQuery(''); setEditorSlash(null); setSlashCategory(null); setFindIndex(-1); findLoggedRef.current = false; };
1472:  const handleFindKeyDown = (e) => {
1484:        handleFindClear();
1490:      if (e.shiftKey) handleFindPrev(); else handleFindNext();
1492:      handleFindClear();
2690:              onChange={handleFindChange}
2691:              onKeyDown={handleFindKeyDown}
2694:            <button ... aria-label="Previous match">↑</button>
2695:            <button ... aria-label="Next match">↓</button>
2696:            {findQuery ? <button ... onClick={handleFindClear} ...>×</button> : null}
2742:            <TextReadView chunk={editorPanelText} mode={...} engineRef={playerEngineRef} chunkIndex={reading ? playerState.index : 0} mapRef={mapRef} textZoom={textZoom} onZoom={setTextZoom} onSelectText={setSelectedChars} onSelectIcon={setSelIcon} staticRange={...} />
2813:                            <ActiveChunkRow
2839:                            <ChunkRow
2897:        <PlayerSeekBar store={progressStoreRef.current} ... onSeek={handleSeekChange} />
2933-3084: 12 `<TextToggle ...>` JSX occurrences (font-weight, leading, highlight mode, spell check, download format)
3018:              <FontWeightControl initial={settings.fontWeight} onCommit={handleFontWeightCommit} />
3022:              <LeadingControl initial={settings.leading} onCommit={handleLeadingCommit} />
3164:      {shortcutsOpen ? <ShortcutsPanel view={...} onClose={...} /> : null}
```

2694-2696 and 2933-3084 are the long JSX lines, shortened here with `...`; the exact text is in the file.

## 2. Module-level components and helpers (line, size, props, reads outside, App() closure)

- 51-52 storage/services - 2 lines, no props; read by App's lazy initializers; no App() closure.
- 54 plural - 1 line; (n, word) -> string; pure; no App() closure.
- 56-59 formatClock - 4 lines; (seconds) -> "m:ss"; pure; no App() closure.
- 63-102 selectionTopRight - 40 lines; (textarea) -> {x,y}|null; reads DOM and getComputedStyle; no App() closure.
- 107-118 PlayerSeekBar - 12 lines; props store, panelActive, panelPosition, panelDuration, onSeek; reads useSyncExternalStore and formatClock; no App() closure.
- 122-130 ActiveChunkRow - 9 lines; props store, status, isActive, ...rest (forwarded to ChunkRow); reads useSyncExternalStore; no App() closure.
- 133-147 FontWeightControl - 15 lines; props initial, onCommit; own state + effect; no App() closure.
- 150-164 LeadingControl - 15 lines; same shape as FontWeightControl; no App() closure.
- 167-180 TextToggle - 14 lines; props children, onClick, selected, disabled, title, ariaLabel; pure; no App() closure.
- 184-193 highlight constants - 10 lines; SENTENCE_DELAY/WORD_LEAD_SECONDS/MAP_WORD_LEAD read by TextReadView, MAP_MAX_TRIES by App only; no App() closure.
- 196-206 mixToMono - 11 lines; (channels) -> Float32Array; pure; no App() closure.
- 213-230 renderHighlighted - 18 lines; (text, range, hlRef) -> nodes; pure apart from the ref; no App() closure.
- 232-333 TextReadView - 102 lines; props chunk, mode, engineRef, chunkIndex, mapRef, textZoom, onZoom, onSelectText, onSelectIcon, staticRange; reads SENTENCE_DELAY/WORD_LEAD_SECONDS/MAP_WORD_LEAD (184-192) and highlight.js; no App() closure.
- 336-376 ShortcutsPanel - 41 lines; props view, onClose; reads groupsFor from shortcuts.js; no App() closure.
- 378-387 downloadBlob - 10 lines; (name, blob) -> void; pure DOM; no App() closure.
- 389-3167 App - 2779 lines; default export; owns every state, effect and handler below; the only closure for the rest of the file.

## 3. Reader-panel handlers and state that stay inside App()

- find: state 424-425 (findQuery, findIndex), matches useMemo 1355; handleFindChange 1430 (2 uses: JSX 2690, keyDown 2691); jumpToMatch 1452 (3: definition, Next 1469, Prev 1470); handleFindNext 1469, handleFindPrev 1470, handleFindClear 1471 (4 uses incl. 1484/1492 and JSX 2696), handleFindKeyDown 1472 (2: definition, JSX 2691); findQuery also feeds the / menu at 667/671; JSX 2686-2696 renders the row.
- chunk list: chunks useMemo 1354; reading 2531; readChunk 2532; editorPanelText 2539; JSX 2813 (ActiveChunkRow) and 2839 (ChunkRow) render the rows; readChunk/editorPanelText feed TextReadView at 2742.
- download: handleDownloadFormatChange 1781, handleDownloadChunk 1809 (3 uses), handleDownloadZip 1874 (2), handleDownloadJoined 1943 (2), all calling module downloadBlob 378 (5 call sites); stopSelectionAudio 2052; handleReadSelection 2058 (2: definition and the speaker button at 2669).
- selection: selectedChars/setSelectedChars 419 (4 uses: reset 1371, textarea 2740, TextReadView onSelectText 2742); selIcon/setSelIcon 420 (12 uses: resets 762/1289/1320/1347/1579/2060/2362, scroll reset 1588, JSX 2621, speaker 2669, TextReadView onSelectIcon 2742).

## 4. Tests that read App.jsx per module-level component

- TextReadView: none. No test names it and no test slices across 232-333.
- ShortcutsPanel: tests/shortcutsPanelSource.test.mjs (pins app.includes('ShortcutsPanel') and the App.jsx groupsFor import at line 34).
- FontWeightControl / LeadingControl / TextToggle: tests/clipEditorSource.test.mjs:507-508 slices each block between those declarations.
- downloadBlob: tests/downloadHelpersSource.test.mjs (definition count 1, 5 call sites).
- PlayerSeekBar / ActiveChunkRow: tests/progressStore.test.mjs:100-117 slices PlayerSeekBar->ActiveChunkRow and ActiveChunkRow->'<ActiveChunkRow'.
- ChunkRow: tests/chunkRowSource.test.mjs (pins the App import) and progressStore.test.mjs.
- mixToMono / renderHighlighted: none.
- App itself: 51 test files read src/App.jsx by name.

## 5. Extraction risk, smallest first

1. TextReadView (102 lines): App.jsx + new src/TextReadView.jsx; props as listed; 0 tests name it and 0 slices cross it; body unchanged, but the three constants at 184/188/192 must travel with it (same values, same lines).
2. ShortcutsPanel (41 lines): App.jsx + new src/ShortcutsPanel.jsx; props view, onClose; 1 test names it and pins the App.jsx groupsFor import, so that assertion moves to the new file; body unchanged.
3. FontWeightControl/LeadingControl/TextToggle (14-15 lines each): App.jsx + a new file; tests/clipEditorSource.test.mjs:507-508 slices between them, so the move retargets two slices; small size but slice anchors make it riskier than it looks.
4. Chunk list rows: ChunkRow is already src/chunkRow.jsx; ActiveChunkRow would move too; tests/progressStore.test.mjs:100-117 slices the pair, so they must move together or not at all.
5. find (state + 6 handlers): not a component; moving it moves state out of App and changes App's hooks order, and the / menu still reads findQuery at 667/671, so it is not a pure move. Highest risk.
6. Reader panel JSX (2742 etc.): not a component; moving JSX changes the render tree and many source scans. Last.

## Move list for the first step

Move TextReadView to src/TextReadView.jsx. It is already module-level (App.jsx:232), closes over nothing declared inside App(), and 0 test files name it or slice across its body, so it is the safest first step.
File: src/TextReadView.jsx, one named export `TextReadView`.
Exact imports: `import { useState, useEffect, useRef, useMemo } from 'react';`, `import { charWeights, charAtFraction, highlightRange, trimRange } from './highlight.js';`, and the three constants moved verbatim: `const SENTENCE_DELAY = 0.15;`, `const WORD_LEAD_SECONDS = 0.12;`, `const MAP_WORD_LEAD = 0;`.
Exact props: chunk (string), mode ('words'|'sentences'|'none'), engineRef (ref to the player engine), chunkIndex (number|null), mapRef (ref to the highlight map), textZoom (number), onZoom (fn), onSelectText (fn), onSelectIcon (fn), staticRange (null|{start,end}).
Unsafe if: MAP_MAX_TRIES is moved (it is used only by App at 990 and 2124-2127, not by this component); App() state or a setter is added to the body; any constant value or line changes; a future test slices across 232-333 (none exists today).