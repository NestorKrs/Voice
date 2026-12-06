# Codebase map

Built from the code, as of version 0.2.182-beta. One line per src module: path, purpose, exports, importers. "tests only" means no src file imports it.

## src modules

- src/alignMap.js - aligns punctuation breaks to real pauses by dynamic programming; exports SKIP_SENTENCE, SKIP_CLAUSE, LONG_BONUS_SENTENCE, LONG_BONUS_CLAUSE, LONG_CAP, MAX_SKIP_BREAKS, MAX_SKIP_SILENCES, EPS, alignTimeMap; imported by App.jsx, ClipEditor.jsx; tests/alignMap.test.mjs.
- src/audioCache.js - cache key, memory/IndexedDB stores and the cache facade; exports makeCacheKey, createMemoryStore, createIdbStore, createAudioCache; imported by wiring.js; tests/audioCache.test.mjs.
- src/audioFormat.js - PCM to WAV and audio type detection; exports PCM_DEFAULT_RATE, PCM_DEFAULT_CHANNELS, pcmToWav, parsePcmFormat, audioMime; imported by speechClient.js, playerEngine.js, mp3Encoder.js, chunkDownload.js, App.jsx; no test file.
- src/chunkDownload.js - file names, WAV/MP3 conversion for chunk download; exports chunkFileName, audioKind, toWavBytes, encodeWav, convertChunk; imported by App.jsx; tests/chunkDownload.test.mjs.
- src/chunkOffset.js - character offset of a chunk inside the raw text; exports chunkStartInText; imported by App.jsx; tests/chunkOffset.test.mjs.
- src/clipCsv.js - cut list CSV building; exports csvEscape, buildCutListCsv; imported by clipExport.js; tests/clipCsv.test.mjs.
- src/clipCuts.js - cut marker state (add/move/nudge/delete/undo/redo/segments); exports createCuts, msToSamples, samplesToMs, formatTime, addMarker, moveMarker, nudgeMarker, deleteMarker, nearestMarkerIndex, undo, redo, segments; imported by clipCsv.js, clipTime.js, ClipEditor.jsx; tests/clipCuts.test.mjs.
- src/clipEditorAudio.js - joins mono parts; exports concatMono; imported by clipEditorLoad.js; tests/clipEditorAudio.test.mjs.
- src/clipEditorLoad.js - joins cached chunk audio for the editor with length limit; exports MAX_EDIT_SECONDS, loadEditorAudio; imported by App.jsx; tests/clipEditorLoad.test.mjs.
- src/clipExport.js - clip file names, per-clip encode and ZIP entries; exports clipFileNames, buildClipFiles, buildCutListFile, buildZipEntries; imported by ClipEditor.jsx; tests/clipExport.test.mjs.
- src/clipFadePlan.js - per-segment fade in/out plan; exports fadePlan; imported by clipPlayer.js; tests/clipFadePlan.test.mjs.
- src/clipFades.js - per-clip fade state (create/set/realign/gain/export); exports createFades, clipLengths, setFade, realignFades, fadeGain, hasAnyFade, toExportFades; imported by clipPlayer.js, clipFadePlan.js, ClipEditor.jsx; tests/clipFades.test.mjs.
- src/clipMarkerStore.js - per-audio saved cut markers in localStorage; exports STORE_KEY, MAX_ENTRIES, audioKeyFrom, createMarkerStore; imported by App.jsx, ClipEditor.jsx; tests/clipMarkerStore.test.mjs.
- src/clipNames.js - clip name from first sentence and realign on cut change; exports firstSentence, realignNames; imported by ClipEditor.jsx; tests/clipNames.test.mjs.
- src/clipOrder.js - visual row reorder; exports reorderIds; imported by ClipEditor.jsx; tests/clipOrder.test.mjs.
- src/clipPlayer.js - clip audio player; exports createClipPlayer; imported by ClipEditor.jsx; tests/clipPlayer.test.mjs.
- src/clipSlices.js - slice/fade and unique names; exports fadeSamples, sliceClip, sliceAll, defaultClipName, safeBaseName, uniqueNames, nameFromText; imported by clipExport.js, ClipEditor.jsx; tests/clipSlices.test.mjs.
- src/clipSnap.js - key compensation and snap to quiet; exports REACTION_COMP_MS, SNAP_RADIUS_MS, SNAP_FRAME_MS, FADE_MS, compensateKeyPress, snapToQuiet; imported by ClipEditor.jsx; tests/clipSnap.test.mjs.
- src/clipText.js - maps clip audio to spoken text ranges; exports SNAP_CHARS, MAX_TEXT_CHARS, createClipTextMapper; imported by ClipEditor.jsx; tests/clipText.test.mjs.
- src/clipTime.js - parses typed cut times; exports parseTime; imported by nothing in src (tests only); tests/clipTime.test.mjs.
- src/clipView.js - waveform zoom/pan view math; exports MIN_SPAN, fullView, clampView, zoomAt, wheelFactor, panBy, panByPixels, sampleAtX, xAtSample, ensureVisible, isFullView; imported by ClipEditor.jsx; tests/clipView.test.mjs.
- src/deliveryTags.js - delivery tag catalog; exports TAG_CATEGORIES, RETEST_TAGS, TAGS_TESTED_ON, allTags, isKnownTag; imported by slashMenu.js, libraryModel.js, LibraryPanel.jsx; tests/deliveryTags.test.mjs.
- src/directives.js - tag/break parsing, normalize, safe split, strip with map; exports TAG_RE, BREAK_RE, formatBreak, formatTag, findBreaks, normalizeBreaks, directiveRanges, safeSplitIndex, stripWithMap, stripDirectives, hasSpeakableText, insertAt; imported by pauseMarkers.js, textPipeline.js, slashMenu.js, pauseApply.js, libraryModel.js, ClipEditor.jsx, App.jsx; tests/directives.test.mjs.
- src/editorScopes.js - clip editor scope options from ready chunks; exports readyRun, editorScopeOptions; imported by App.jsx; tests/editorScopes.test.mjs.
- src/fileTypes.js - rejects non .txt/.md drops; exports textFileRejection; imported by App.jsx; tests/fileTypes.test.mjs.
- src/followPlayback.js - ready flags and playhead-to-send gate; exports readyFlags, newlyReady, playheadToSend; imported by App.jsx; tests/followPlayback.test.mjs.
- src/highlight.js - word/sentence highlight ranges and weights; exports sentenceRanges, trimRange, highlightRange, charWeights, charAtFraction; imported by App.jsx, ClipEditor.jsx; tests/highlight.test.mjs.
- src/joinAudio.js - ID3 strip, WAV header, join mode and same-format check; exports stripId3, wavHeader, wavParts, joinMode, sameAs; imported by App.jsx; tests/joinAudio.test.mjs.
- src/libraryClient.js - fetches the library manifest; exports loadManifest; imported by LibraryPanel.jsx; tests/libraryClient.test.mjs.
- src/libraryModel.js - library root, manifest parsing, voices/tags/samples and row state; exports libraryRoot, parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, resolveVoiceId, rowState, normalizeLibraryPrefs, withLibraryRoot; imported by libraryClient.js, LibraryPanel.jsx, App.jsx; tests/libraryModel.test.mjs, tests/libraryManifest.test.mjs.
- src/mixCore.js - music mix-down; exports mixDown; imported by nothing in src (tests only); tests/mixCore.test.mjs.
- src/mixDuck.js - ducking envelope; exports DUCK_FRAME_MS, DEFAULT_DUCK, duckEnvelope, gainAtSample; imported by mixCore.js; tests/mixDuck.test.mjs.
- src/mixEngine.js - live mix graph engine; exports createMixEngine; imported by nothing in src (tests only); tests/mixEngine.test.mjs.
- src/mixLoad.js - music file load and validation; exports MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS, MUSIC_EXTENSIONS, musicFileRejection, loadMusicFile; imported by nothing in src (tests only); tests/mixLoad.test.mjs.
- src/mixPlan.js - mix parameter normalization and schedule; exports MAX_MIX_VOICE_SECONDS, DEFAULT_PARAMS, normalizeParams, clampStartSec, parseOffsetTime, buildMixPlan, fadeValueAt, scheduleAt, peakBound; imported by mixEngine.js; tests/mixPlan.test.mjs.
- src/mp3Encoder.js - lazy lamejs MP3 encode; exports createMp3Encoder, encodeMp3, floatToInt16, pcmToInt16Channels, wavToInt16; imported by chunkDownload.js, App.jsx; tests/mp3Encoder.test.mjs.
- src/panelLayout.js - panel order persistence; exports DEFAULT_ORDER, ORDER_KEY, normalizeOrder, movePanel, stepPanel, loadOrder, saveOrder; imported by App.jsx; tests/panelLayout.test.mjs.
- src/panelWidths.js - panel width math and persistence; exports SIDE_MIN_PX, SIDE_MAX_PCT, MID_MIN_PX, MID_MAX_PCT, DEFAULT_WIDTHS, WIDTHS_KEY, middlePct, usableWidth, limitsFor, clampWidths, resizeFromHandle, columnsTemplate, loadWidths, saveWidths; imported by App.jsx; tests/panelWidths.test.mjs.
- src/pauseApply.js - maps pauses to spoken text and inserts silence; exports mapPausesToSpoken, applyPauses; imported by App.jsx; tests/pauseApply.test.mjs.
- src/pauseMarkers.js - extracts break markers and strips for request; exports extractPauses, hasPauses, stripForRequest; imported by App.jsx; tests/pauseMarkers.test.mjs.
- src/phoneView.js - phone media query check; exports isPhoneView; imported by nothing in src (tests only); tests/phoneView.test.mjs.
- src/playerCore.js - player state reducer and estimates; exports RATES, createInitialState, reduce, getView, wantedWindow, estimateTimes, activeRowIndex; imported by playerEngine.js, App.jsx; tests/playerCore.test.mjs.
- src/playerEngine.js - two-slot audio player; exports createPlayerEngine; imported by App.jsx; tests/playerEngine.test.mjs, tests/playerEngineReset.test.mjs.
- src/projectHistory.js - project list records (make/upsert/touch/remove/format); exports MAX_PROJECTS, projectId, projectTitle, makeRecord, upsertRecord, touchRecord, removeRecord, normalizeList, formatDate; imported by projectStore.js, App.jsx; tests/projectHistory.test.mjs.
- src/projectStore.js - project persistence in IndexedDB; exports createProjectStore; imported by App.jsx; tests/projectStore.test.mjs.
- src/providers.js - provider list and directive support; exports CUSTOM_KEY, FORMATS, BUILTIN_PROVIDERS, isFreeModel, providerIdFor, normalizeProvider, directiveSupport, allProviders, loadCustomProviders, saveCustomProviders, getProvider, providerLabel, voiceLabel; imported by speechClient.js, App.jsx; tests/providers.test.mjs.
- src/requestCounter.js - per-UTC-day request counter; exports utcDayKey, nextResetUtcMs, createRequestCounter; imported by wiring.js, scheduler.js; tests/requestCounter.test.mjs.
- src/scheduler.js - makes chunks ahead of the playhead, pauses on cap; exports createScheduler; imported by App.jsx; tests/scheduler.test.mjs, tests/schedulerPause.test.mjs.
- src/seekNudge.js - seek nudge target from position and delta; exports nudgeTarget; imported by App.jsx; tests/seekNudge.test.mjs.
- src/selectionSpeech.js - selection read state; exports selectionReadState; imported by App.jsx; tests/selectionSpeech.test.mjs.
- src/settingsStore.js - settings, key and text in localStorage; exports DEFAULT_SETTINGS, loadSettings, saveSettings, loadText, saveText, hasKey, saveKey, clearKey, readKey; imported by wiring.js, App.jsx; tests/settingsStore.test.mjs.
- src/shortcuts.js - keyboard shortcut catalog grouped by view; exports SHORTCUT_GROUPS, groupsFor, allShortcuts; imported by App.jsx; tests/shortcuts.test.mjs.
- src/silenceMap.js - RMS pause finder; exports SILENCE_FRAME_SECONDS, DEFAULT_MIN_SILENCE, defaultThreshold, findSilences; imported by App.jsx, ClipEditor.jsx; tests/silenceMap.test.mjs.
- src/slashMenu.js - / command menu model; exports BREAK_PRESETS, parseSlashInput, moveHighlight, slashGroupNames, slashEntries, slashContext; imported by App.jsx; tests/slashMenu.test.mjs, tests/slashMenuSource.test.mjs.
- src/speechClient.js - the only network module; exports MODEL, ENDPOINT, classifyError, requestSpeech; imported by wiring.js; tests/speechClient.test.mjs.
- src/textFind.js - find matches and next index; exports findMatches, nextIndex; imported by App.jsx; tests/textFind.test.mjs.
- src/textPipeline.js - clean and split text; exports cleanText, chunkText; imported by textStats.js, selectionSpeech.js, projectHistory.js, App.jsx; tests/textPipeline.test.mjs.
- src/textScroll.js - scrolls a textarea to an index; exports scrollTextareaToIndex; imported by App.jsx; no test file.
- src/textStats.js - text/chunk/limit stats; exports computeStats; imported by App.jsx; tests/textStats.test.mjs.
- src/timeMap.js - older linear time-to-index map; exports buildTimeMap; imported by nothing in src (tests only); tests/timeMap.test.mjs.
- src/version.js - app version from package.json; exports APP_VERSION; imported by App.jsx; tests/version.test.mjs.
- src/waveformPeaks.js - downsampled min/max peaks; exports toMono, buildPeaks, peaksForRange; imported by App.jsx, ClipEditor.jsx; tests/waveformPeaks.test.mjs.
- src/wiring.js - builds services and the speak function; exports makeSpeak, keyArgs, createServices; imported by App.jsx; tests/wiring.test.mjs.
- src/zipStore.js - stored ZIP writer; exports crc32, createZip, zipChunks; imported by App.jsx; tests/zipStore.test.mjs.
- src/App.jsx - the whole page in one component; default export App; entry from main.jsx; many source-scan tests (app_catch, pausesWiringSource, spokenTextSource, statusPrefixSource, editorModeSource, spaceToggleSource, shortcutsPanelSource, projectsUiSource, projectsWiringSource, startResetSource, clipEditorGatingSource, resetPathsSource, stopKeepsChunkSource, libraryReaderSource, libraryPanelSource, libraryLayoutSource, slashMenuSource, clipEditorSource, fishVoiceRowSource, staleNotesSource, downloadHelpersSource, favicon, viteBase).
- src/ClipEditor.jsx - clip editor component; default export ClipEditor; imported by App.jsx; tests/clipEditorSource.test.mjs and other source-scan tests.
- src/LibraryPanel.jsx - tag library panel; default export LibraryPanel; imported by App.jsx; tests/libraryPanelSource.test.mjs, tests/libraryRowState.test.mjs, tests/libraryReaderSource.test.mjs, tests/libraryLayoutSource.test.mjs.
- src/main.jsx - React entry; imports App, App.css, theme.css; no exports; no test file.
- src/App.css, src/theme.css - layout and theme; no exports; no test file.

## App.jsx map (as of 0.2.182-beta)

- 1-42: imports.
- 44-46: storage and services.
- 49-96: formatClock, selectionTopRight.
- 98-147: module-level FontWeightControl, LeadingControl, TextToggle.
- 149-159: highlight timing constants (SENTENCE_DELAY, WORD_LEAD_SECONDS, MAP_WORD_LEAD, MAP_MAX_TRIES).
- 161-195: mixToMono, renderHighlighted.
- 197-283: module-level TextReadView.
- 285-325: module-level ShortcutsPanel.
- 327-338: module-level downloadBlob helper.
- 339-470: state declarations (text, settings, key, panels, library, find, notes, schedState, projects, player, editor).
- 471-600: refs, logEvent and early effects.
- 601-2260: handlers (handleProviderChange 601, handlePauseReport 633, handleStart 691, handleResume 788, handlePause 805, handleCancel 818, handleRetry 828, jumpToChunk 840, handlePlayPause 850, handleSaveKey 961, handleClearKey 975, handleSaveSettings 988, handleVoiceSelect 1014, handleLibraryRootSave 1026, handleLibraryRootReset 1045, handleClearCache 1059, handleClearText 1074, handleDropFile 1092, handleLoadFile 1126, insertSlashAt 1146, syncEditorSlash 1201, handleSlashEntry 1209, handleFindChange 1219, jumpToMatch 1241, handleFindNext/Prev/Clear 1258-1260, handleFindKeyDown 1261, handleEditorKeyDown 1284, player and editor effects 1318-1400, handleFontWeightCommit 1507, handleLeadingCommit 1517, handleHighlightModeChange 1527, handleSpellCheckChange 1539, handleDownloadFormatChange 1551, handleDownloadChunk 1579, handleDownloadZip 1632, handleDownloadJoined 1701, stopSelectionAudio 1810, handleReadSelection 1816, buildChunkMap 1874, closeClipEditor 1912, openClipEditor 1958, deriveChunkAudio 2021, resetForNewText 2039, handleVolumeChange 2222, handleSpeedChange 2225, handlePlayerToggle 2230, handlePlayerStop 2237).
- 2176-2177: panelClass.
- 2279-2760: JSX (app root 2280, top bar 2281, Text panel 2308, find row 2313, Reader panel 2401, player bar 2485, Settings drawer 2502, status bar 2750).

## Dead or unwired code

- src/clipTime.js, src/mixCore.js, src/mixEngine.js, src/mixLoad.js, src/phoneView.js, src/timeMap.js: imported only by tests, not by the app.

## How data flows

- text -> cleanText/chunkText (textPipeline) -> chunks.
- chunks -> scheduler (createScheduler) with lookahead window.
- scheduler -> cache: raw audio under the clean-text key, derived audio under the chunk key.
- cache -> playerEngine (two slots) and buildChunkMap/alignMap for the highlight.
- cache -> loadEditorAudio -> ClipEditor for the clip editor.
- LibraryPanel -> libraryClient/libraryModel -> insert tag text at the textarea selection.