# Reader step 3 map (20261214-5)

Read-only map of the current App.jsx (2876 lines at 0.2.319-beta). Line numbers are current, not stale. No file was edited for this map.

## Baseline

`npm test` once, unfiltered, before any edit: 2317 pass, 0 fail, 10 suites. No failing names. Only a new failure beyond this list halts the batch.

## M1 - candidate blocks in the App return (the batch's named list, plus the reader body/job note that hold the Editor element)

| block | lines (count) | App-scope values read (n) | hook / ref callback / inline effect | tests that read it (grep -rl by class name/string) |
| --- | --- | --- | --- | --- |
| top bar (header) | 2391-2430 (40) | APP_VERSION, provider, handleProviderChange, switchLocked, providers, providerLabel, mixerOpen, editorOpen, libraryOpen, setLibraryOpen, playerState, handlePlayerStop, logEvent, shortcutsOpen, setShortcutsOpen, shortcutsOpenerRef, drawerOpen, setDrawerOpen, drawerOpenerRef, mixerTabRef, editorTabRef, editorScopes, zipRunning, joinedRunning, noReadyReason, closeClipEditor, openMixer, closeMixer, openClipEditor, setStudioTextOpen, usedToday, settings, services (33) | none | 6+ files (topbar/studio-tabs/library-btn/shortcuts-btn) |
| Text panel icon row | 2513-2528 (16) | handleStart, canStart, stats, fileInputRef, handleClearText, setTextFullscreen, transportPlaying, transportDisabled, handlePlayerToggle (9) | none | 1 (auditLeftoversSource) |
| find row with slash menu | 2449-2508 (60) | findInputRef, findQuery, reading, handleFindChange, handleFindKeyDown, matches, findIndex, handleFindPrev, handleFindNext, handleFindClear, slash, slashIndex, slashCategory, handleSlashEntry, slashFromText, slashFiltering, slashGroups, slashGridItems, slashEntriesList (19) | none | 5 (slashMenuSource, libraryLayout, mixerKeys, libraryReader, projectsUi) |
| status bar and its event log | 2864-2872 (9) | statusIsError, setShowEvents, events, selectedChars, showEvents (5) | none | 0 |
| Reader panel head | 2538-2565 (28) | editorOpen, libraryOpen, mixerOpen, schedState, editorScope, voiceLabel, provider, settings, closeMixer, closeClipEditor, editorOpenerRef, setLibraryOpen, setHeadSlot (13) | none (setHeadSlot is a state setter used as a ref callback, passable under the same name) | 6+ (studio-head/reader-head-slot/reader-head-titles) |
| Reader panel body (holds the ClipEditor "Editor" element) | 2566-2598 (33) | mixerOpen, libraryOpen, editorOpen, chunks, schedState, playerState, activeRowIndex, chunkNotes, pauseNotes, canPause, canResume, canCancel, pauseReason, resumeReason, cancelReason, rowJump, rowRetry, rowResume, rowPause, rowCancel, rowDownload, reading, progressStoreRef, editorAudio, editorLoading, editorError, editorScope, scopeOptions, audioKey, clipExportDeps, headSlot, setClipView, editorActionsRef, setPanelTransport, pushClipToMixer, setPushedClips (38) | none | 4 (chunk-list/clip-editor/library-panel) |
| Reader panel job note | 2599-2604 (6) | jobError, noteState, editorOpen, schedState, mixerOpen, playerState, firstChunkError, canResume, resumeReason, handleResume (10) | none | 2 (libraryReader, clipEditorSource) |
| Download card | 2607-2613 (7) | zipRunning, joinedRunning, readyCount, handleDownloadZip, allChunksReady, notReadyTitle (6) | none | 2 (headerSwitchFrontPage, clipEditorGating) |
| API key card | 2646-2657 (12) | keyInput, setKeyInput, handleSaveKey, handleClearKey, keySet (5) | none | 1 (auditLeftoversSource) |
| Provider/Voice card | 2658-2722 (65) | provider, handleProviderChange, switchLocked, voiceRowLabel, namedVoices, plainVoices, voiceSelectValue, voiceInput, setVoiceInput, voiceCustom, voiceIsCustom, handleVoiceSelect (12) | none | 2 (libraryLayout, fishVoiceRowSource) |
| Chunk size card | 2723-2752 (30) | chunkInput, setChunkInput, lookInput, setLookInput, dailyInput, setDailyInput (6) | none | 0 |
| Font/Leading/Highlight/Spell card | 2753-2800 (48) | settings, handleFontWeightCommit, handleLeadingCommit, highlightInput, handleHighlightModeChange, spellCheckInput, handleSpellCheckChange (7) | none | 0 in the settings card (clipEditorSource hits are the ClipEditor's own controls) |
| Download format card | 2801-2825 (25) | downloadFormatInput, handleDownloadFormatChange (2) | none | 0 |
| Tag library card | 2845-2859 (15) | libraryRootInput, setLibraryRootInput, defaultLibraryRoot, handleLibraryRootSave, handleLibraryRootReset, libraryRootOverride, libraryRootError (7) | none | 2 (libraryLayout, libraryRootSaveSource) |

Excluded: ProjectsCard 2826-2844 (already moved in 20261214-4). The drawer header 2639-2645 and settings footer 2860-2862 are not cards and not candidates.

## M2 - ranked by the fixed rule (eligible: <=30 values, no hook, contiguous JSX, <=220 lines; then fewest tests, then earliest)

| rank | block | values | test files | earliest line |
| --- | --- | --- | --- | --- |
| 1 | Download format card | 2 | 0 | 2801 |
| 2 | status bar and event log | 5 | 0 | 2864 |
| 3 | API key card | 5 | 1 | 2646 |
| 4 | Chunk size card | 6 | 0 | 2723 |
| 5 | Download card | 6 | 2 | 2607 |
| 6 | Font/Leading/Highlight/Spell card | 7 | 0 | 2753 |
| 7 | Tag library card | 7 | 2 | 2845 |
| 8 | Text panel icon row | 9 | 1 | 2513 |
| 9 | Provider/Voice card | 12 | 2 | 2658 |
| 10 | Reader panel head | 13 | 6 | 2538 |
| 11 | find row with slash menu | 19 | 5 | 2449 |

Not eligible: top bar (33 values) and reader panel body (38 values) both exceed 30.

## M3 - the two moves

Block A (rank 1): the Download format card, 2801-2825. New module `src/DownloadFormatCard.jsx`, default export `DownloadFormatCard`. Props with the same names as App scope: `downloadFormatInput`, `handleDownloadFormatChange`. The module imports `TextToggle` from `./DisplayControls.jsx` (the only component the body uses). Body byte-identical plus the export keyword; no new state, refs, hooks or effects.

Block B (rank 2): the status bar and its event log, 2864-2872. New module `src/StatusBar.jsx`, default export `StatusBar`. Props with the same names: `statusIsError`, `events`, `selectedChars`, `showEvents`, `setShowEvents`. Body byte-identical plus the export keyword; no new state, refs, hooks or effects.

## M4 - test files to retarget for A and B

- Download format card: grep -rl for "Download format", "WAV format", "MP3 format" in tests/ -> 0 files. No retarget.
- status bar and event log: grep -rl for "statusbar", "eventlist", "status-selected" in tests/ -> 0 files. No retarget.
If a move still breaks a source scan, retarget that one test to the new file with the same assertion and name it in the report.

## Proposal

Move A and B as pure moves: copy each block byte-identical into a new module with the export keyword, pass the same-named values as props, replace the block in App.jsx with one element, and remove imports that become unused. No behaviour, speed or cleanup change. Task 4 appends two move tests to tests/refactorMoves.test.mjs. Bookkeeping: one PATCH bump 0.2.319 -> 0.2.320, one CHANGELOG line, backup counter +1, docs/refactor-handoff.md updated per task, then docs/handoff.md, docs/codebase-map.md and the docs/batch.md status line. The owner's vship build is the real check; .jsx cannot be compiled here.

## Stop conditions

Any anchor not found exactly once, any step failure, any new test failure beyond the baseline (none), or B no longer eligible after Task 2: halt, paste the raw output, write BATCH HALTED at that task, still update the handoff and the batch status line. If fewer than two eligible blocks, say so and move only what is eligible.