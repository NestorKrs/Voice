# Codebase map
Built from the code as of version 0.2.372-beta (2026-12-23). One line per src module: path, purpose, exports, the src files that import it, and the test file (ls tests). "tests only" means no src file imports it.

## src modules

- src/App.css - layout styles; no exports; imported by main.jsx through a side-effect `import './App.css'`, not a `from` import; no test file.
- src/App.jsx - the whole page in one component; default export App; imported by main.jsx; 54 test files read src/App.jsx by name (grep -rl "src/App.jsx" tests); source scans include app_catch, pausesWiringSource, spokenTextSource, statusPrefixSource, editorModeSource, spaceToggleSource, shortcutsPanelSource, projectsUiSource, projectsWiringSource, startResetSource, clipEditorGatingSource, resetPathsSource, stopKeepsChunkSource, libraryReaderSource, libraryPanelSource, libraryLayoutSource, slashMenuSource, clipEditorSource, fishVoiceRowSource, staleNotesSource, downloadHelpersSource, favicon, viteBase.
- src/ApiKeyCard.jsx - the API key card (password input, Save/Clear) in the settings drawer; export ApiKeyCard; imported by App.jsx; tests/refactorMoves.test.mjs reads it by path.
- src/DownloadFormatCard.jsx - the Download format card (WAV/MP3 picker) in the settings drawer; default export DownloadFormatCard; imported by App.jsx; tests/refactorMoves.test.mjs reads it by path.
- src/ChunkSizeCard.jsx - the Chunk size / lookahead / daily limit card in the settings drawer; export ChunkSizeCard; imported by App.jsx; tests/refactorMoves.test.mjs reads it by path.
- src/ChunkList.jsx - the reader chunk list (rows plus the chunk-list wrapper); default export ChunkList; imported by App.jsx; tests/chunkRowSource.test.mjs, tests/progressStore.test.mjs and tests/refactorMoves.test.mjs read it by path.
- src/DisplayControls.jsx - the settings drawer's font weight, leading and text toggle controls; exports FontWeightControl, LeadingControl, TextToggle; imported by App.jsx; tests/refactorMoves.test.mjs reads it by path.
- src/ClipEditor.jsx - the clip editor component; default export ClipEditor; imported by App.jsx; 20 test files read src/ClipEditor.jsx by name; tests/clipEditorSource.test.mjs and other source-scan tests.
- src/ErrorBoundary.jsx - top-level error boundary around <App /> with a Reload fallback; default export ErrorBoundary; imported by main.jsx; no test file.
- src/LibraryPanel.jsx - tag library panel; default export LibraryPanel; imported by App.jsx; tests/libraryPanelSource.test.mjs, tests/libraryRowState.test.mjs, tests/libraryReaderSource.test.mjs, tests/libraryLayoutSource.test.mjs.
- src/PlayerBar.jsx - the player bar footer (transport and the start button); default export PlayerBar; imported by App.jsx; tests/mixerBarHiddenSource.test.mjs, tests/mixerFullWidthSource.test.mjs, tests/mixerFullscreenSource.test.mjs, tests/mixerBarControlSource.test.mjs and tests/refactorMoves.test.mjs read it by path.
- src/PlayerSeekBar.jsx - the seek bar and elapsed label; export const PlayerSeekBar (memo); imported by PlayerBar.jsx; tests/progressStore.test.mjs, tests/mixerBarControlSource.test.mjs and tests/clipEditorSource.test.mjs read it by path.
- src/ProjectsCard.jsx - the projects card in the settings drawer; default export ProjectsCard; imported by App.jsx; tests/libraryLayoutSource.test.mjs, tests/projectsUiSource.test.mjs and tests/refactorMoves.test.mjs read it by path.
- src/TextIconRow.jsx - the Text panel icon row (Start Reading, stats, Load/Clear/Fullscreen buttons, hidden file input); export TextIconRow; imported by App.jsx; tests/auditLeftoversSource.test.mjs, tests/clipEditorSource.test.mjs and tests/refactorMoves.test.mjs read it by path.
- src/MixerBlocks.jsx - lane of clip blocks over the Mixer voice strip; default export MixerBlocks; imported by MixerPanel.jsx; tests/mixerBlocksSource.test.mjs.
- src/MixerBrowser.jsx - Mixer folder browser panel; default export MixerBrowser; imported by MixerPanel.jsx; tests/mixerBrowserSource.test.mjs, tests/mixerBrowserTreeSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs, tests/mixerBrowserRememberSource.test.mjs, tests/mixerBrowserErrorIconsSource.test.mjs, tests/mixerBrowserFiveIdeasSource.test.mjs.
- src/MixerErrorBoundary.jsx - error boundary around the whole MixerPanel with a Close fallback; export MixerErrorBoundary; imported by App.jsx; no test file.
- src/MixerPanel.jsx - the Mixer panel component; default export MixerPanel; imported by App.jsx; 98 test files read src/MixerPanel.jsx by name (grep -rl "src/MixerPanel.jsx" tests).
- src/MixerVideo.jsx - Mixer video reference and video audio lane; exports VIDEO_ERROR_TEXT, videoFormatError, MixerVideo, VideoAudioLane; imported by MixerPanel.jsx; 12 test files read src/MixerVideo.jsx by name.
- src/VideoPanelBoundary.jsx - error boundary for the video dock only with a Remove video fallback; export VideoPanelBoundary; imported by MixerPanel.jsx; tests/mixerVideoSplitSource.test.mjs.
- src/VideoRail.jsx - empty-video strip with picker, drag highlight and rejection title; export VideoStrip; imported by MixerPanel.jsx; tests/mixerVideoRailSource.test.mjs.
- src/alignMap.js - aligns punctuation breaks to real pauses by dynamic programming and maps playback time to a character index; exports SKIP_SENTENCE, SKIP_CLAUSE, LONG_BONUS_SENTENCE, LONG_BONUS_CLAUSE, LONG_CAP, MAX_SKIP_BREAKS, MAX_SKIP_SILENCES, EPS, alignTimeMap; imported by ClipEditor.jsx, MixerPanel.jsx, App.jsx; tests/alignMap.test.mjs.
- src/audioCache.js - cache key, memory/IndexedDB stores and the cache facade; exports makeCacheKey, createMemoryStore, createIdbStore, createAudioCache; imported by wiring.js; tests/audioCache.test.mjs.
- src/audioFormat.js - PCM to WAV and audio type detection; exports PCM_DEFAULT_RATE, PCM_DEFAULT_CHANNELS, pcmToWav, parsePcmFormat, audioMime; imported by mp3Encoder.js, chunkDownload.js, speechClient.js, playerEngine.js, mixExport.js, App.jsx; no test file.
- src/chunkDownload.js - file names, WAV/MP3 conversion for chunk download; exports chunkFileName, audioKind, toWavBytes, encodeWav, convertChunk; imported by MixerPanel.jsx, App.jsx; tests/chunkDownload.test.mjs.
- src/chunkOffset.js - character offset of a chunk inside the raw text; exports chunkStartInText; imported by App.jsx; tests/chunkOffset.test.mjs.
- src/chunkRow.jsx - memoized reader chunk row fed by primitives and stable handlers; export ChunkRow; imported by App.jsx; tests/chunkRowSource.test.mjs.
- src/clipCsv.js - cut list CSV building; exports csvEscape, buildCutListCsv; imported by clipExport.js; tests/clipCsv.test.mjs.
- src/clipCuts.js - immutable cut-marker state (add/move/nudge/delete/undo/redo/segments); exports createCuts, msToSamples, samplesToMs, formatTime, addMarker, moveMarker, nudgeMarker, deleteMarker, nearestMarkerIndex, undo, redo, segments, neighborMarker; imported by clipCsv.js, clipDraw.js, ClipEditor.jsx, MixerPanel.jsx; tests/clipCuts.test.mjs.
- src/clipDraw.js - pure clip waveform drawing; exports drawWaveform; imported by ClipEditor.jsx; tests/clipDraw.test.mjs.
- src/clipEditorAudio.js - joins mono parts; exports concatMono; imported by clipEditorLoad.js; tests/clipEditorAudio.test.mjs.
- src/clipEditorLoad.js - joins cached chunk audio for the editor with a length limit; exports MAX_EDIT_SECONDS, loadEditorAudio; imported by App.jsx; tests/clipEditorLoad.test.mjs.
- src/clipExport.js - clip file names, per-clip encode and ZIP entries; exports clipFileNames, buildClipFiles, buildCutListFile, buildZipEntries; imported by ClipEditor.jsx; tests/clipExport.test.mjs.
- src/clipFadePlan.js - per-segment fade in/out plan; exports fadePlan; imported by clipPlayer.js; tests/clipFadePlan.test.mjs.
- src/clipFades.js - per-clip fade state (create/set/realign/gain/export); exports createFades, clipLengths, setFade, realignFades, fadeGain, hasAnyFade, toExportFades; imported by clipPlayer.js, clipFadePlan.js, clipDraw.js, ClipEditor.jsx; tests/clipFades.test.mjs.
- src/clipMarkerStore.js - per-audio saved cut markers in localStorage; exports STORE_KEY, MAX_ENTRIES, audioKeyFrom, createMarkerStore; imported by ClipEditor.jsx, App.jsx; tests/clipMarkerStore.test.mjs.
- src/clipNames.js - clip name from first sentence and realign on cut change; exports firstSentence, realignNames; imported by ClipEditor.jsx; tests/clipNames.test.mjs.
- src/clipOrder.js - visual row reorder; exports reorderIds; imported by ClipEditor.jsx; tests/clipOrder.test.mjs.
- src/clipPlayer.js - clip audio player; exports createClipPlayer; imported by ClipEditor.jsx; tests/clipPlayer.test.mjs.
- src/clipSlices.js - slice/fade and unique names; exports fadeSamples, sliceClip, sliceAll, defaultClipName, safeBaseName, uniqueNames, nameFromText; imported by clipExport.js, mixArrange.js, ClipEditor.jsx, MixerPanel.jsx; tests/clipSlices.test.mjs.
- src/clipSnap.js - key compensation and snap to quiet; exports REACTION_COMP_MS, SNAP_RADIUS_MS, SNAP_FRAME_MS, FADE_MS, compensateKeyPress, snapToQuiet; imported by clipDraw.js, ClipEditor.jsx, MixerPanel.jsx; tests/clipSnap.test.mjs.
- src/clipText.js - maps clip audio to spoken text ranges; exports SNAP_CHARS, MAX_TEXT_CHARS, createClipTextMapper; imported by ClipEditor.jsx, MixerPanel.jsx; tests/clipText.test.mjs.
- src/clipView.js - waveform zoom/pan view math; exports MIN_SPAN, fullView, clampView, zoomAt, wheelFactor, panBy, panByPixels, sampleAtX, xAtSample, ensureVisible, isFullView; imported by clipDraw.js, ClipEditor.jsx, MixerPanel.jsx; tests/clipView.test.mjs.
- src/deliveryTags.js - delivery tag catalog; exports TAG_CATEGORIES, RETEST_TAGS, TAGS_TESTED_ON, allTags, isKnownTag; imported by slashMenu.js, libraryModel.js, LibraryPanel.jsx; tests/deliveryTags.test.mjs.
- src/directives.js - tag/break parsing, normalize, safe split, strip with map; exports TAG_RE, BREAK_RE, formatBreak, formatTag, findBreaks, normalizeBreaks, directiveRanges, safeSplitIndex, stripWithMap, stripDirectives, hasSpeakableText, insertAt; imported by pauseMarkers.js, textPipeline.js, pauseApply.js, slashMenu.js, libraryModel.js, srt.js, ClipEditor.jsx, App.jsx; tests/directives.test.mjs.
- src/editorScopes.js - clip editor scope options from ready chunks; exports readyRun, editorScopeOptions; imported by App.jsx; tests/editorScopes.test.mjs.
- src/fileTypes.js - rejects non .txt/.md drops; exports textFileRejection; imported by App.jsx; tests/fileTypes.test.mjs.
- src/followPlayback.js - ready flags and playhead-to-send gate; exports readyFlags, newlyReady, playheadToSend; imported by App.jsx; tests/followPlayback.test.mjs.
- src/highlight.js - word/sentence highlight ranges and weights; exports sentenceRanges, trimRange, highlightRange, charWeights, charAtFraction; imported by ClipEditor.jsx, MixerPanel.jsx, App.jsx; tests/highlight.test.mjs.
- src/joinAudio.js - ID3 strip, WAV header, join mode and same-format check; exports stripId3, wavHeader, wavParts, joinMode, sameAs; imported by App.jsx; tests/joinAudio.test.mjs.
- src/libraryClient.js - fetches the library manifest; exports loadManifest; imported by LibraryPanel.jsx; tests/libraryClient.test.mjs.
- src/libraryModel.js - library root, manifest parsing, voices/tags/samples and row state; exports libraryRoot, parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, resolveVoiceId, rowState, normalizeLibraryPrefs, withLibraryRoot; imported by libraryClient.js, LibraryPanel.jsx, App.jsx; tests/libraryModel.test.mjs, tests/libraryManifest.test.mjs.
- src/kokoro.js - Kokoro local engine voices and speech; exports fetchKokoroVoices, requestKokoroSpeech; imported by speechClient.js and App.jsx; tests/kokoro.test.mjs.
- src/main.jsx - React entry; imports App, ErrorBoundary, App.css, theme.css; no exports; no test file.
- src/mixArrange.js - arranges clip ranges into one mono buffer for the Mixer; exports MAX_ARRANGED_SECONDS, arrangeClips, defaultLayout, arrangedSeconds; imported by MixerPanel.jsx; tests/mixArrange.test.mjs.
- src/mixBoxSelect.js - pure box-select geometry for the Mixer SFX/music lanes; exports normalizeBox, boxStyle, boxExceeded, rectsIntersect, hitItems, mergeSelection, isInteractiveTarget; imported by MixerPanel.jsx; tests/mixBoxSelect.test.mjs.
- src/mixBrowse.js - pure browsing helpers for the Mixer folder panel; exports AUDIO_EXTENSIONS, MAX_BROWSE_ENTRIES, isMediaName, isAudioName, sortEntries, filterEntries, capEntries, toggleSelection; imported by mixBrowseTree.js, MixerBrowser.jsx; tests/mixBrowse.test.mjs, tests/mixBrowseStore.test.mjs, tests/mixBrowseTree.test.mjs.
- src/mixBrowseStore.js - IndexedDB store for the remembered Mixer folder root handle; exports createBrowseStore; imported by MixerBrowser.jsx; tests/mixBrowseStore.test.mjs.
- src/mixBrowseTree.js - pure tree model for the Mixer folder panel; exports nodeId, parentOf, toggleExpanded, flattenRows, typeJump, keyAction; imported by MixerBrowser.jsx; tests/mixBrowseTree.test.mjs.
- src/mixClipPlan.js - pure preview/export plan for the six-track Mixer; exports CROSSFADE_STEP_SEC, crossfadePoints, buildClipPlan; no src importer (stage 1 is tests only); tests/mixClipPlan.test.mjs.
- src/mixClips.js - pure clip and track rules for the six-track Mixer; exports TRACK_COUNT, MAX_CLIPS, MAX_CLIP_SECONDS, MAX_CLIP_BYTES, MAX_TOTAL_SECONDS, MAX_OVERLAP_SECONDS, CLIP_NAME_MAX, FADE_STEP, clipLimitReason, clipSecondsReason, clipBytesReason, totalSecondsReason, overlapReason, threeReason, containReason, beyondMixReason, missingReason, moveDeltaReason, updateMissingReason, moveMissingReason, duplicateMissingReason, trackReason, normalizeClip, normalizeTracks, clipLength, clipEnd, mixEnd, totalDecodedSeconds, pruneSources, validatePlacement, addClip, updateClip, removeClips, moveClips, duplicateClips; no src importer (stage 1 is tests only); tests/mixClips.test.mjs.
- src/mixClipsSave.js - migrates a saved v1/v2 record to the six-clip shape; exports WARN_EFFECTS_NOT_SAVED, WARN_MUSIC_NOT_SAVED, migrateSaved; no src importer (stage 1 is tests only); tests/mixClipsSave.test.mjs.
- src/mixCore.js - mixes a mono voice track with optional music into a stereo pair; exports mixDown; imported by mixExport.js (tests only in src); tests/mixCore.test.mjs.
- src/mixDrag.js - pure drag maths for the Mixer (pixel to seconds, trim handles, fade handles); exports pxToSec, trimDragLeft, trimDragRight, fadeDrag; imported by mixerGestures.js, MixerPanel.jsx; tests/mixDrag.test.mjs.
- src/mixDuck.js - ducking envelope for mixing voice under music; exports DUCK_FRAME_MS, DEFAULT_DUCK, duckEnvelope, gainAtSample, resampleMono, combineDuck, alignDuckToMix; imported by mixCore.js, mixSfxRender.js, MixerPanel.jsx; tests/mixDuck.test.mjs, tests/mixDuckAlign.test.mjs, tests/mixDuckSmooth.test.mjs, tests/mixVideoDuck.test.mjs.
- src/mixEdgeCrop.js - pure edge-crop maths for the Mixer; exports edgeCropMove; imported by mixerGestures.js, MixerPanel.jsx; tests/mixEdgeCrop.test.mjs.
- src/mixEngine.js - live mix engine over an AudioContext-like object; exports createMixEngine; imported by MixerPanel.jsx; tests/mixEngine.test.mjs, tests/mixEngineLimiter.test.mjs, tests/mixEngineSfx.test.mjs.
- src/mixExport.js - renders a voice+music mix and encodes a stereo WAV; exports renderMix, encodeStereoWav; imported by MixerPanel.jsx; tests/mixExport.test.mjs.
- src/mixHistory.js - pure immutable undo/redo history over plain state objects; exports createHistory, push, undo, redo, canUndo, canRedo; imported by MixerPanel.jsx; tests/mixHistory.test.mjs.
- src/mixLayout.js - pure layout helpers for the Mixer strip; exports clipLayout, peakWindow; imported by mixerDraw.js, MixerPanel.jsx; tests/mixLayout.test.mjs.
- src/mixLoad.js - music file guard and loader for the mixer; exports MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS, MUSIC_EXTENSIONS, musicFileRejection, loadMusicFile; imported by mixSfxLane.js, mixBrowse.js, MixerPanel.jsx; tests/mixLoad.test.mjs.
- src/mixLaneSize.js - lane height from the video size slider; exports BASE_LANE_PX, laneHeightPx; imported by MixerPanel.jsx; tests/mixLaneSize.test.mjs and tests/mixerVideoUiSource.test.mjs.
- src/mixPlan.js - pure mix plan shared by the live preview graph and the offline export graph; exports MAX_MIX_VOICE_SECONDS, MAX_FADE_SECONDS, DEFAULT_PARAMS, normalizeParams, clampStartSec, parseOffsetTime, buildMixPlan, fadeValueAt, scheduleAt, peakBound; imported by mixExport.js, mixEngine.js, MixerPanel.jsx, App.jsx; tests/mixPlan.test.mjs.
- src/mixPositionStore.js - persisted Mixer play position in localStorage; exports STORE_KEY, readMixerPosition, writeMixerPosition, restoreMixerPosition; imported by MixerPanel.jsx; tests/mixPositionStore.test.mjs.
- src/mixRange.js - pure preview-range maths for the Mixer; exports MIN_RANGE_SECONDS, normalizeRange, setIn, setOut, clearRange, loopTarget, startPosition, sliceRange, rangeSuffix; imported by MixerPanel.jsx; tests/mixRange.test.mjs.
- src/mixSaveModel.js - the saved-mix record shape; exports SAVE_VERSION, toSavedMix, fromSavedMix; imported by MixerPanel.jsx; tests/mixSaveModel.test.mjs.
- src/mixSession.js - in-memory Mixer session snapshot and SESSION_FIELDS; exports SESSION_FIELDS, takeSnapshot, readSnapshot; imported by mixSaveModel.js, MixerPanel.jsx; tests/mixSession.test.mjs.
- src/mixSfx.js - pure sound-effects clip model for the Mixer sfx lane; exports MAX_SFX_CLIPS, MAX_SFX_CLIP_SECONDS, sfxClipLength, normalizeSfxClip, addSfxClip, removeSfxClip, updateSfxClip, totalSfxSeconds, packRows; imported by mixSfxPlan.js, mixSfxState.js, mixSfxRender.js, mixEngine.js, mixSfxLane.js, MixerPanel.jsx; tests/mixSfx.test.mjs, tests/mixSfxExport.test.mjs, tests/mixSfxLane.test.mjs, tests/mixSfxPlan.test.mjs, tests/mixSfxRender.test.mjs, tests/mixSfxState.test.mjs.
- src/mixSfxLane.js - pure helpers and loader for Mixer sound-effect lane files; exports MAX_SFX_BYTES, MAX_SFX_TOTAL_SECONDS, MAX_SFX_RETAINED_SECONDS, SFX_MAX_ROWS, sfxFileRejection, checkEffectAdd, newSfxRecord, placeOffset, pruneRetained, loadSfxFile, rowsNeeded, placeEffects, fitMove, round3, duplicateRecords, groupMoveDelta; imported by MixerPanel.jsx; tests/mixSfxLane.test.mjs.
- src/mixSfxPlan.js - pure effects schedule plan for the Mixer sfx lane; exports sfxGainAt, sfxGainPoints, sfxSchedule; imported by mixEngine.js; tests/mixSfxPlan.test.mjs.
- src/mixSfxRender.js - pure sound-effects bus renderer for the Mixer; exports renderSfxBus; imported by mixExport.js; tests/mixSfxRender.test.mjs.
- src/mixSfxState.js - plain-number history records for Mixer effect clips; exports sfxToPresent, sfxFromPresent, sfxSameRecords; imported by mixSfxLane.js, MixerPanel.jsx; tests/mixSfxState.test.mjs.
- src/mixSnap.js - pure snap maths for the Mixer; exports SNAP_PX, snapSeconds, snapClipOffset; imported by mixerGestures.js, MixerPanel.jsx; tests/mixSnap.test.mjs.
- src/mixStore.js - the saved-mix store in its own IndexedDB database; exports MIX_DB, MIX_STORE, createMixStore; imported by MixerPanel.jsx, App.jsx; tests/mixStore.test.mjs.
- src/mixTimeline.js - pure timeline maths for the Mixer; exports MAX_MIX_SECONDS, mixSeconds, clipEndSec, padToSeconds; imported by mixExport.js, MixerPanel.jsx; tests/mixTimeline.test.mjs.
- src/mixTrim.js - pure trim maths for the Mixer's music clip; exports MIN_TRIM_SECONDS, clampTrim, trimmedSeconds, sliceTrim; imported by mixDrag.js, mixSfx.js, mixSfxRender.js, mixerGestures.js, MixerPanel.jsx; tests/mixTrim.test.mjs.
- src/mixVideo.js - pure video rules for the Mixer; exports VIDEO_EXTENSIONS, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, MAX_VIDEO_SPLIT_BYTES, MAX_VIDEO_SPLIT_SECONDS, isVideoName, videoRejection, videoSplitRejection, videoTargetSec, needsResync, videoRailWidth; imported by mixBrowse.js, MixerBrowser.jsx, VideoRail.jsx, MixerVideo.jsx, MixerPanel.jsx; tests/mixVideo.test.mjs.
- src/mixVideoWidth.js - pure video width limits for the Mixer dock; exports VIDEO_MIN_PX, VIDEO_MAX_FRACTION, LANES_MIN_PX, FOLDER_PANEL_PX, videoWidthLimits, videoWidthPx; imported by MixerPanel.jsx; tests/mixVideoWidth.test.mjs.
- src/mixView.js - pure ruler tick maths for the Mixer's zoomed view; exports formatTickLabel, rulerTicks; imported by mixerDraw.js; tests/mixView.test.mjs.
- src/mixerClipLabel.js - label for a clip pushed to the Mixer voice lane; exports mixerClipLabel; imported by App.jsx; tests/mixerClipLabel.test.mjs.
- src/mixerCues.js - pure caption cue lookup; exports captionCueAt; imported by MixerVideo.jsx; tests/mixerSubtitleScrub.test.mjs.
- src/mixerDraw.js - pure Mixer canvas drawing; exports drawVoiceLane, drawMusicLane, drawRuler, drawSfxLane; imported by MixerPanel.jsx; tests/mixerDraw.test.mjs, tests/mixerDrawFix.test.mjs.
- src/mixerGestures.js - pure Mixer drag factories (playhead scrub, trim, fade, block); exports createPlayheadDrag, createTrimDrag, createFadeDrag, createBlockDrag; imported by MixerPanel.jsx; tests/mixerGestures.test.mjs.
- src/mixerTime.js - pure timeline pointer math; exports timeFromX, xFromTime; imported by mixerGestures.js, MixerPanel.jsx; tests/mixerTimelineSource.test.mjs.
- src/mp3Encoder.js - lazy lamejs MP3 encode and PCM/WAV int16 conversion; exports createMp3Encoder, encodeMp3, floatToInt16, pcmToInt16Channels, wavToInt16; imported by chunkDownload.js, MixerPanel.jsx, App.jsx; tests/mp3Encoder.test.mjs.
- src/panelLayout.js - panel order persistence; exports DEFAULT_ORDER, ORDER_KEY, normalizeOrder, movePanel, stepPanel, loadOrder, saveOrder; imported by App.jsx; tests/panelLayout.test.mjs.
- src/panelWidths.js - panel width math and persistence; exports SIDE_MIN_PX, SIDE_MAX_PCT, MID_MIN_PX, MID_MAX_PCT, DEFAULT_WIDTHS, WIDTHS_KEY, middlePct, usableWidth, limitsFor, clampWidths, resizeFromHandle, columnsTemplate, loadWidths, saveWidths; imported by App.jsx; tests/panelWidths.test.mjs.
- src/pauseApply.js - applies extra pause markers to decoded audio; exports mapPausesToSpoken, applyPauses; imported by App.jsx; tests/pauseApply.test.mjs.
- src/pauseMarkers.js - extracts break markers and strips for request; exports extractPauses, hasPauses, stripForRequest; imported by App.jsx; tests/pauseMarkers.test.mjs.
- src/playerCore.js - player state reducer and estimates; exports RATES, createInitialState, reduce, getView, wantedWindow, estimateTimes, activeRowIndex; imported by playerEngine.js, App.jsx; tests/playerCore.test.mjs.
- src/playerEngine.js - two-slot audio player; exports createPlayerEngine; imported by App.jsx; tests/playerEngine.test.mjs, tests/playerEngineReset.test.mjs.
- src/progressStore.js - tiny external store for player progress so the seek bar and active row update without re-rendering App; exports createProgressStore; imported by App.jsx; tests/progressStore.test.mjs.
- src/projectHistory.js - project list records (make/upsert/touch/remove/format); exports MAX_PROJECTS, projectId, projectTitle, makeRecord, upsertRecord, touchRecord, removeRecord, normalizeList, formatDate; imported by projectStore.js, App.jsx; tests/projectHistory.test.mjs.
- src/projectStore.js - project persistence in IndexedDB; exports createProjectStore; imported by App.jsx; tests/projectStore.test.mjs.
- src/providers.js - provider list and directive support; exports CUSTOM_KEY, FORMATS, BUILTIN_PROVIDERS, isFreeModel, providerIdFor, normalizeProvider, directiveSupport, allProviders, loadCustomProviders, saveCustomProviders, getProvider, providerLabel, voiceLabel; imported by speechClient.js, App.jsx; tests/providers.test.mjs.
- src/requestCounter.js - per-UTC-day request counter; exports utcDayKey, nextResetUtcMs, createRequestCounter; imported by wiring.js, scheduler.js; tests/requestCounter.test.mjs.
- src/scheduler.js - makes chunks ahead of the playhead, pauses on cap; exports createScheduler; imported by App.jsx; tests/scheduler.test.mjs, tests/schedulerPause.test.mjs.
- src/seekNudge.js - seek nudge target from position and delta; exports nudgeTarget; imported by App.jsx; tests/seekNudge.test.mjs.
- src/selectionSpeech.js - selection read state; exports selectionReadState; imported by App.jsx; tests/selectionSpeech.test.mjs.
- src/sentenceCuts.js - sentence cuts for the clip editor; exports cutsAtSentences; imported by ClipEditor.jsx; tests/sentenceCuts.test.mjs.
- src/settingsStore.js - settings, key and text in localStorage; exports DEFAULT_SETTINGS, loadSettings, saveSettings, loadText, saveText, hasKey, saveKey, clearKey, clearKeyOutcome, readKey; imported by wiring.js, App.jsx; tests/settingsStore.test.mjs.
- src/shortcuts.js - keyboard shortcut catalog grouped by view; exports SHORTCUT_GROUPS, groupsFor, allShortcuts; imported by App.jsx; tests/shortcuts.test.mjs, tests/shortcutsPanelSource.test.mjs.
- src/ShortcutsPanel.jsx - shortcuts panel component; exports ShortcutsPanel; imported by App.jsx; tests/shortcutsPanelSource.test.mjs.
- src/StatusBar.jsx - the status bar and event log; default export StatusBar; imported by App.jsx; tests/refactorMoves.test.mjs reads it by path.
- src/silenceMap.js - RMS pause finder; exports SILENCE_FRAME_SECONDS, DEFAULT_MIN_SILENCE, defaultThreshold, findSilences; imported by ClipEditor.jsx, MixerPanel.jsx, App.jsx; tests/silenceMap.test.mjs.
- src/slashMenu.js - / command menu model; exports BREAK_PRESETS, parseSlashInput, moveHighlight, slashGroupNames, slashEntries, slashContext; imported by App.jsx; tests/slashMenu.test.mjs, tests/slashMenuSource.test.mjs.
- src/speechClient.js - the only network module; exports MODEL, ENDPOINT, classifyError, requestSpeech; imported by wiring.js; tests/speechClient.test.mjs.
- src/srt.js - SRT building for clip exports and Mixer cue rules; exports formatSrtTime, wrapMixerText, buildMixerCues, buildMixerSrt, srtUnavailableReason, buildSrt; imported by ClipEditor.jsx, MixerPanel.jsx; tests/srt.test.mjs, tests/srtExportSource.test.mjs.
- src/studioTabs.js - studio tabs and download rules; exports STUDIO_TABS, studioTab, otherTab, tabState, studioDownload; tests only (no src file imports it); tests/studioTabs.test.mjs, tests/studioTabsSource.test.mjs.
- src/textFind.js - plain-text find helpers; exports findMatches, nextIndex; imported by App.jsx; tests/textFind.test.mjs.
- src/textPipeline.js - clean and split text; exports cleanText, chunkText; imported by textStats.js, selectionSpeech.js, projectHistory.js, App.jsx; tests/textPipeline.test.mjs.
- src/TextReadView.jsx - read-only chunk view with the word/sentence highlight; exports TextReadView; imported by App.jsx; tests/textReadViewMoveSource.test.mjs.
- src/textScroll.js - scrolls a textarea to an index; exports scrollTextareaToIndex; imported by App.jsx; no test file.
- src/textStats.js - text/chunk/limit stats; exports computeStats; imported by App.jsx; tests/textStats.test.mjs.
- src/theme.css - theme variables and dark palette; no exports; imported by main.jsx through a side-effect import; tests/themeTokens.test.mjs reads it as text.
- src/version.js - app version from package.json; exports APP_VERSION; imported by App.jsx; tests/version.test.mjs.
- src/videoSizing.js - pure video sizing for the Mixer dock; exports VIDEO_PANEL_MIN_WIDTH_PX, videoAspect, isPortraitVideo, portraitFillWidthPx; imported by MixerPanel.jsx; tests/videoSizing.test.mjs.
- src/waveformPeaks.js - downsampled min/max peaks; exports toMono, buildPeaks, peaksForRange; imported by mixerDraw.js, clipDraw.js, ClipEditor.jsx, MixerPanel.jsx, App.jsx; tests/waveformPeaks.test.mjs.
- src/wiring.js - builds services and the speak function; exports makeSpeak, keyArgs, createServices; imported by App.jsx; tests/wiring.test.mjs.
- src/zipStore.js - stored ZIP writer; exports crc32, createZip, zipChunks; imported by App.jsx; tests/zipStore.test.mjs.

## Historical component block ranges (0.2.310-beta; not current)

The current tree is 0.2.325-beta: src/App.jsx 2797 lines, src/MixerPanel.jsx 3948 lines, src/ClipEditor.jsx 1624 lines. The ranges below are the 0.2.310 snapshot kept for traceability; they are not current ranges and are not to be used as current block boundaries.

- src/App.jsx (2987 lines, historical): imports 1-50; module-level storage/services 52-53, plural 55, formatClock 57, selectionTopRight 64, PlayerSeekBar 108, ActiveChunkRow 123, FontWeightControl 134, LeadingControl 151, TextToggle 168, MAP_MAX_TRIES 183, mixToMono 186, downloadBlob 198; App default export at 209; 72 `useState(` calls; 49 `const (handle|on)...` handlers; 30 `useEffect(` calls; main JSX return at 2440, file ends 2987.
- src/MixerPanel.jsx (3845 lines, historical): imports 1-46; constants 48-60 (DRAG_THRESHOLD_PX, DRAG_COMMIT_MS, POSITION_COMMIT_MS, SFX_ROW_HEIGHT, SFX_MAX_ROWS, getSfxRowTop); MixerPanel default export at 62; 56 useState calls; 74 `const (handle|on)...` handlers; 34 `useEffect(` calls; JSX return at 3361, file ends 3845.
- src/ClipEditor.jsx (1624 lines, historical): imports 1-21; constants 23-24 (SHORT_CLIP_MS, POSITION_COMMIT_MS); ClipEditor default export at 26; 26 useState calls; 5 `const (handle|on)...` handlers; 24 `useEffect(` calls; JSX return at 1330, file ends 1624.

## Dead or unwired code

- src/studioTabs.js: tests only, no src importer; two source tests forbid the app import (tests/editorMixerSwitchSource.test.mjs, tests/studioTabsSource.test.mjs). Deliberate leftover.
- src/mixCore.js and src/mixEngine.js and src/mixExport.js: each has a src importer now (mixExport.js from MixerPanel.jsx, mixEngine.js from MixerPanel.jsx, mixCore.js from mixExport.js), so none is tests only.

## How data flows

- text -> cleanText/chunkText (textPipeline) -> chunks; chunks -> scheduler (createScheduler) with lookahead; scheduler -> cache (audioCache) raw audio under the clean-text key, derived audio under the chunk key; cache -> playerEngine (two slots) and buildChunkMap/alignMap for the highlight; cache -> loadEditorAudio -> ClipEditor; LibraryPanel -> libraryClient/libraryModel -> insert tag text at the cursor; MixerPanel -> mixEngine/mixPlan/mixSfxPlan -> AudioContext, mixExport for offline render.