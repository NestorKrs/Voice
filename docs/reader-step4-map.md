# Reader step 4 map (E4 extraction, fourth move)

Read-only, 2026-12-15, App.jsx 2846 lines (0.2.320-beta); no file changed and no code moved. Baseline: npm test 2319 pass / 0 fail / 10 suites.

## M1 — inline JSX blocks still in App.jsx

| # | Block | Lines | App values (count) | Hooks / ref callbacks / inline effects | Tests reading it (grep -rl by class names and strings) |
| --- | --- | --- | --- | --- | --- |
| 1 | Top bar | 2393-2432 (40) | 24: APP_VERSION, provider, handleProviderChange, switchLocked, providers, providerLabel, mixerOpen, playerState, editorScopes, noReadyReason, zipRunning, joinedRunning, setStudioTextOpen, closeClipEditor, openMixer, libraryOpen, setLibraryOpen, shortcutsOpen, shortcutsOpenerRef, setShortcutsOpen, logEvent, drawerOpen, drawerOpenerRef, setDrawerOpen | none; mixerTabRef/editorTabRef/shortcutsOpenerRef/drawerOpenerRef are ref attributes | headerSwitchFrontPageSource, mixerVideoDockSource, studioTabsSource, editorMixerSwitchSource, mixerFullscreenSource, projectsUiSource |
| 2 | Text panel icon row | 2515-2530 (16) | 15: handleStart, canStart, stats, plural, fileInputRef, handleClearText, setTextFullscreen, transportPlaying, transportDisabled, handlePlayerToggle, textDropActive, flashTag, editorPanelShown, textZoom, editorOpen | none; fileInputRef is a ref attribute | none |
| 3 | Find row with slash menu | 2451-2510 (60) | 19: findInputRef, findQuery, reading, handleFindChange, handleFindKeyDown, findIndex, matches, handleFindPrev, handleFindNext, handleFindClear, slash, slashFiltering, slashGroups, slashIndex, handleSlashEntry, slashFromText, slashGridItems, slashEntriesList, slashCategory | none; findInputRef is a ref attribute | slashMenuSource |
| 4 | Reader panel head | 2540-2567 (28) | 13: mixerOpen, editorOpen, libraryOpen, schedState, voiceLabel, provider, settings, setHeadSlot, closeMixer, closeClipEditor, editorOpenerRef, setLibraryOpen, logEvent | setHeadSlot is an App ref callback, passable as a same-name prop | studioHeaderSource, studioTabsSource, editorMixerSwitchSource, clipEditorSource |
| 5 | Reader panel job note | 2601-2606 (6) | 7: jobError, noteState, editorOpen, schedState, canResume, handleResume, playerState | none | libraryReaderSource, clipEditorSource |
| 6 | Download card | 2607-2617 (11) | 7: handleDownloadZip, zipRunning, joinedRunning, readyCount, handleDownloadJoined, allChunksReady, notReadyTitle | none | libraryReaderSource, headerSwitchFrontPageSource, studioTabsSource, editorMixerSwitchSource, clipEditorGatingSource |
| 7 | API key card | 2648-2659 (12) | 4: keyInput, setKeyInput, handleSaveKey, handleClearKey | none | auditLeftoversSource |
| 8 | Provider/Voice card | 2660-2724 (65) | 11: provider, handleProviderChange, switchLocked, voiceRowLabel, namedVoices, voiceSelectValue, handleVoiceSelect, voiceIsCustom, voiceInput, setVoiceInput, plainVoices | none | libraryLayoutSource (voice-select), fishVoiceRowSource (voice-custom/voice-row/Custom ID...) |
| 9 | Chunk size card | 2725-2754 (30) | 6: chunkInput, setChunkInput, lookInput, setLookInput, dailyInput, setDailyInput | none | none |
| 10 | Font/Leading/Highlight/Spell card | 2755-2802 (48) | 7: settings, handleFontWeightCommit, handleLeadingCommit, highlightInput, handleHighlightModeChange, spellCheckInput, handleSpellCheckChange | none | clipEditorSource (Font weight) |
| 11 | Tag library card | 2823-2837 (15) | 7: libraryRootInput, setLibraryRootInput, defaultLibraryRoot, handleLibraryRootSave, handleLibraryRootReset, libraryRootOverride, libraryRootError | none | libraryPanelSource, headerSwitchFrontPageSource, mixerShellSource, libraryLayoutSource |

The batch's "larger than 15 lines" filter keeps 7 of the 11 (top bar, find row, Reader head, Provider card, Font card, Chunk size card, Text row); job note 6, Download card 11, API key card 12 and Tag library card 15 are at or under it. M2's rule has no line minimum, so all 11 are candidates. The test column is grep hits by class names and strings; some hits may be incidental (they are not block slices), and M4 pins only A and B.

## M2 — ranked by the fixed rule

All 11 are eligible: at most 30 App values, no hook, contiguous JSX, at most 220 lines. Order by (a) fewest App values, (b) fewest tests at risk, (c) earliest in the file. "Tests at risk" is the M1 grep hit count, not a per-assertion check.

| Rank | Block | Values | Tests at risk | Lines |
| --- | --- | --- | --- | --- |
| 1 | API key card | 4 | 1 (auditLeftoversSource) | 12 |
| 2 | Chunk size card | 6 | 0 | 30 |
| 3 | Font/Leading/Highlight/Spell card | 7 | 1 (clipEditorSource) | 48 |
| 4 | Reader panel job note | 7 | 2 (libraryReaderSource, clipEditorSource) | 6 |
| 5 | Tag library card | 7 | 4 | 15 |
| 6 | Download card | 7 | 5 | 11 |
| 7 | Provider/Voice card | 11 | 2 | 65 |
| 8 | Reader panel head | 13 | 4 | 28 |
| 9 | Text panel icon row | 15 | 0 | 16 |
| 10 | Find row with slash menu | 19 | 1 (slashMenuSource) | 60 |
| 11 | Top bar | 24 | 6 | 40 |

## M3 — blocks A and B

A: src/ApiKeyCard.jsx, one named export `ApiKeyCard`, exact props keyInput, setKeyInput, handleSaveKey, handleClearKey. Moved block: App.jsx 2648-2659, byte-identical plus the export keyword. No helper or constant moves with it; the module imports nothing.
B: src/ChunkSizeCard.jsx, one named export `ChunkSizeCard`, exact props chunkInput, setChunkInput, lookInput, setLookInput, dailyInput, setDailyInput. Moved block: App.jsx 2725-2754, byte-identical plus the export keyword. No helper or constant moves with it; the module imports nothing.
Both are eligible: at most 30 values, no hook, contiguous, at most 220 lines. Tasks 2-3 move exactly these two.

## M4 — retarget list

A: tests/auditLeftoversSource.test.mjs, test 3c (lines 35-38). Only its first assertion (`className="api-key-input" type="password"` and `aria-label="API key"`) is about the moved card; retarget that one assertion to the new module and keep the Load file / Clear text assertions on App.jsx (the Text row is not moved). One named retarget, same strictness.
B: none. grep for Chunk size / tiny-input / Lookahead / Daily limit in tests/ exits 1 (0 files).

## Proposal

1. Move the API key card into src/ApiKeyCard.jsx and the Chunk size card into src/ChunkSizeCard.jsx, byte-identical bodies plus the export keyword.
2. Pass the same-named App values as props; both components are hook-free and import nothing.
3. Replace each in App.jsx with one element passing the same values; remove nothing else.
4. Retarget the single auditLeftovers 3c API key assertion to the new module; leave its other two assertions on App.jsx.
5. No behaviour change, no CSS change, no new dependency.

## Stop conditions

- An anchor is not found exactly once, or a block is not contiguous/hook-free.
- The auditLeftovers 3c assertion cannot be retargeted without weakening it or without a new file anchor.
- npm test shows any failure beyond the baseline 2319 pass / 0 fail, or a failure that is not the named retarget.
- A moved body diff shows anything but the export keyword.