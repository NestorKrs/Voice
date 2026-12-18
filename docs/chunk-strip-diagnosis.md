# Chunk strip diagnosis
Date: 2026-12-18. Read-only; no file changed.

## Answers

a) Reader chain: App.jsx 2563 `) : ! (libraryOpen && !editorOpen) ? (` opens the non-library/editor branch; 2564 `<>` opens the fragment; 2565 `<ChunkList` is the chunk-card element opening; 2586 `/>` closes it; 2587 `{editorOpen ? (<ClipEditor ... />) : null}` is the Editor card; 2588 `</>` closes the fragment; 2589 `) : (` and 2590 `<LibraryPanel ... />` are the Tag library branch; 2591 `)}` closes the chain. Inside `<ChunkList>`: ChunkList.jsx 26 `<div className="chunk-list">` and 89 `</div>`; each row is ChunkRow/ActiveChunkRow at chunkRow.jsx 35/36. Nothing else lives in that element; the job-note is outside it at 2592-2597 and the Download card at 2600-2608.

b) Row status: ChunkList.jsx 28-30 `const entry = schedState.chunks[i]; const status = entry ? entry.status : 'queued';` (plus entry.error at 30/42-43/67-68). Derived inside the map, above ChunkList's return at 25; App's schedState is at 213 and playerState at 245, both above the JSX return (2397).

c) Handlers: row click chunkRow.jsx 34 `onClick={() => onJump(index)}` -> App.jsx 1635 `rowJump` -> 753 `jumpToChunk`. Row Play/Pause icon chunkRow.jsx 53-73: disabled 57 `disabled={!canPause && !canResume}`, title 58 `title={canResume ? resumeReason : pauseReason}`, onClick 59 calls `onResume()` when canResume else `onPause()`; wrappers 1637/1638. Download icon chunkRow.jsx 75-83: disabled 77 `disabled={status !== 'ready'}`, title 78, onClick 79 calls `onDownload(index)`; rowDownload 1640 -> handleDownloadChunk 1577. Retry chunkRow.jsx 52: no disabled and no title; onClick calls `onRetry(index)`; rowRetry 1636 -> handleRetry 741.

d) Failure note: chunkNotes state at App.jsx 177; set by handleDownloadChunk's fail helper 1579-1583 under key index with the message (`Chunk N is not ready yet: no audio in the cache.` or the caught error text); rendered ChunkRow.jsx 87 `<div className="err">{note}</div>`. Generation failures are separate: schedState.chunks[i].error passes errorStatus/errorMessage (ChunkList.jsx 42-43/67-68) and ChunkRow.jsx 89 renders `HTTP <status>: <message>` or the message.

e) No App ref, effect or key handler queries the card DOM: no `chunk-list`/`chunk-row` query or ref in App.jsx (grep exit 1). App passes progressStoreRef (2585) and activeRowIndex (2569); ActiveChunkRow reads the progress store via useSyncExternalStore (chunkRow.jsx 97) and App creates the store once (247-248). The panel scroll effect 1353-1359 clears selIcon on any scroll; the textarea scroll effect 1378-1394 scrolls the textarea, not cards. No null guard is needed because nothing touches the cards; removing them cannot break these.

f) Stats row: TextIconRow.jsx 9 `<div className="stats">` with 10-12 the character/page/chunk spans. CSS hide lists: fullscreen 279-281 `.app.text-fullscreen-mode .text-panel .stats,`; editor 640-643 `.app.editor-mode .text-panel .stats,`; phone 829 `.text-panel .stats { display: none; }` in the 768px block. Mixer: no `.stats` rule; the Text panel is display:none by `.columns:has(.reader-panel.mixer-open) > .text-panel` at 328 (and the fullscreen-mixer list at 731). Tag library: no `.stats` rule; 701 hides only `.reader-panel.library-open .chunk-list, .reader-panel.library-open .reader-card`, so the Text panel and its stats row stay visible. So: "Not found in code" for a Mixer or Tag-library stats-row hide rule.

g) Files pinning the card markup/classes: tests/chunkRowSource.test.mjs (6 assertions on chunkRow.jsx plus 2 on the old App inline row), tests/refactorMoves.test.mjs (1 test pins App importing/rendering ChunkList), tests/mixerShellSource.test.mjs (1 test slices the `.reader-panel.editor-open .chunk-list` CSS), tests/libraryReaderSource.test.mjs (1 test named about the chunk list; its assertions are the library conditional, not card markup). Count 4 files.

h) playerState: App.jsx 245 `{ total, index, status, rate, volume, buffering, position, duration }`. The engine reports every change through onChange (1312-1330) and stores every report in the progress store (1317); setPlayerState runs only when a field other than position changed (1319-1330). Position updates come from playerEngine.js 74-83, a timeupdate listener throttled to at least 250 ms. So playerState.position/duration are the last boundary values, not a live tick; the active row and seek bar read the store for live position. This collides with tests/progressStore.test.mjs 129-130, which assert App has no playerState.position/duration.

i) `chunks` is declared at App.jsx 1122 (`const chunks = useMemo(...)`); the playing index is `playerState.index` (state at 245, engine report at 1329). Both are above the JSX return (2397). (A second local `chunks` at 612 belongs to a handler.)

j) `grep -rn "chunk-strip\|chunk-seg" src tests` -> no output, exit 1. Same for `grep -rn "chunkStrip" src tests` -> no output, exit 1.

k) resetForNewText is declared at App.jsx 2117. It clears pauseNotes (2131) and chunkNotes (2132), map, jobError, selection audio and the scheduler, but there is no selected-chunk state today; it does not clear one because none exists. Task 4 adds stripSel and one line here.

## Risks

1. Task 4's progress from playerState.position/duration will not tick live (1319-1330 skips position-only re-renders); the fill updates on boundaries only. The batch names playerState, so implement it and flag the live behaviour.
2. tests/progressStore.test.mjs 129-130 forbids playerState.position/duration in App.jsx; task 4 needs them, so that one absence assertion must be retargeted while keeping the row/seek-bar store assertions.
3. The stats row has no hide rule for Mixer or Tag library; the strip in the Text panel needs an equivalent rule or it stays visible in library mode (design says hidden).
4. The strip is in the Text panel (task 4) while cards are in the Reader panel; stripSel is independent of playerState.index, so the selected segment outline need not match the active row.
5. After task 5, ChunkList.jsx/chunkRow.jsx stay in the tree as dead modules; refactorMoves.test.mjs 11-12 will fail unless retargeted to ChunkStrip, and progressStore.test.mjs needs its one retarget.
6. No live audio, playback or browser layout is provable here; the owner's vship build and live check are the real gate.

## Proposal

Task 4 anchors: import lines after 9/39; `const [stripSel, setStripSel] = useState(-1);` after the state block near 180; component consts directly above `const panelClass =` at 2260; `<ChunkStrip ... />` immediately before `<TextIconRow` at 2521; `setStripSel(-1);` after `setChunkNotes({});` at 2132.

Task 5 anchors: remove `<ChunkList` (2565) through `/>` (2586) and the now-unused `import ChunkList` (39); keep 2564 `<>`/2588 `</>` and the ClipEditor line 2587; remove rowCancel (1639) and its chunkActionsRef entry if the strip does not use it; keep rowJump/rowRetry/rowResume/rowPause/rowDownload.