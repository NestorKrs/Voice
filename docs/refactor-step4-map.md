# Refactor Step 4 Map — What Remains After DisplayControls, ChunkRow, PlayerSeekBar

Generated from batch 20261214-3. Read-only analysis.

---

## App.jsx (≈2906 lines, 144 KB)

**Top-level blocks outside App component:** imports (53 modules), storage/services singletons, `plural` helper, `selectionTopRight(ta)`, `MAP_MAX_TRIES=2`, `mixToMono`, `downloadBlob`.

**App component state/refs (lines 128–312):** ~85 `useState`/`useRef` declarations covering text/settings, panel toggles (drawerOpen, libraryOpen, mixerOpen, panelTransport), settings inputs, selection/audio, find/slash/flash refs, async status, event log, panel order/refs, cachedCountTokenRef, scheduler + highlight map refs, stores/timers, focus/portal refs, editor/mixer state.

**Derived values & constants (lines 313–450):** `logEvent`, fullscreen listeners, fontWeight/leading effects, core state, project list cache, ResizeObserver, stats/providers/support, voiceRowLabel/voiceList, slash menu vars, drawer cache count effect.

**Major handlers (lines 494–1950):** ~25 handlers including provider/settings/session handlers, playback controls (start/resume/pause/cancel/retry/jump), space/seek/mixerUndo/shortcuts listeners, key/save/settings/voice/library handlers, drop/load file, slash menu/find, editor/mixer load, commit handlers, chunkActionsRef + 6 stable wrappers, download zip/joined, selection audio.

**Effects (lines 1950–2100):** browser zoom block, fullscreen keydown, CSS var apply, debounced text save, cache size, ResizeObserver, playerEngine creation, setTotal, reset on provider/voice/chunkSize, textPanel scroll, scheduler playhead follow, textarea restore, highlight map builder.

**Render sections (lines 2100–2906):** Header/reader head, Text panel (textarea, find, slash), Settings drawer (DisplayControls moved), Chunk list (ChunkRow/ActiveChunkRow), ClipEditor, LibraryPanel, Job note/Reader actions, Download card, Resize handle, Player bar (Start, prev/next, PlayerSeekBar, volume).

---

## MixerPanel.jsx (≈3846 lines, 193 KB)

**Props:** 18 props including scopeOptions, loadVoice, controlRef, onTransport, volume, headSlot, saveFile, sessionRef, chunkTexts, pushedClips, projectId, mixerFullscreen, onVideoAvailabilityChange.

**Top-level constants:** DRAG_THRESHOLD_PX, DRAG_COMMIT_MS, POSITION_COMMIT_MS, signedOffsetText, SFX_ROW_HEIGHT, SFX_MAX_ROWS, getSfxRowTop.

**State/refs (lines 66–242):** ~80 `useState`/`useRef` covering restored snapshot, scope/voiceText/dragOffset, music/voice/effects/video state, transport/position/range, SFX clips/selection, video/audio state, refs for snapshots, clips, gestures, boxes, buffers, history, canvases, lanes, requests, mixStore, projectId, engine, playing, range, drag/pan/playhead, zoom, resize.

**Major handler groups:** snapshot restore, box-selection (boxItems, applyBoxHits, gesture handlers), selection sync, showStatus/music clip state (trimStartOf, musicClipState, mixerPresent, commit/apply/presentWithRange, commitRange, pushRangeHistory), undo/redo, mix export (getMixMusic, ensureDuckEnv, onDownloadMix), voice loading (loadVoiceInto, onScopeChange), music file (applyMusicFile, removeMusic), video (logVideoStep, applyVideoFile, splitVideoAudio, removeVideo, drag), drop zones (music/sfx/video/browser), panel drop, effects (applyEffectFiles, removeSfxByIds, openSfxPicker), SFX per-clip editing (commitSfx, drag/trim/fade handlers), SFX drop, keyboard shortcuts, mount effects (auto-scope, scope disappearance, ResizeObserver), engine lifecycle, SFX→engine effect, params→plan effect.

**Render structure:** header (scope dropdown, transport, fullscreen), timeline ruler, voice/music/SFX/video lanes, video dock, browser modal, status bar, ruler canvas.

---

## ClipEditor.jsx (≈1624 lines, 73 KB)

**Props:** 15 props including audio, loading, error, scopeValue/Options, onScopeChange, chunkTexts, audioKey, clipExportDeps, transportRef, onTransportState, onPushClip, onSendToMixer.

**State/refs:** 30 refs (root, list, reorder, canvas, observer, view, drag, scrub, marker/fade, player, loop, cuts, store, timers, confirm, restoring, playhead, time) + 25 state vars (width, view, dragging, playPos/Status, loop, cuts/preview, names, fades, playingClip, sliceMode, hover, dragPreview, shift, messages, selectedClips, rowOrder, drag/dropIndex, exportMsg, selectedMarker, confirmDelete).

**Derived values:** total/rate/displayRate, peaks, message, view, minSpan, cutsRefCurrent, displayCuts, clipSegments, committedFadeSegments, dragFadeSegments, deleteTolerance, deleteIndex, orderedSegments, shownSegments, loopState, nowIndex/Chunk/Text, spokenTexts, textMapper, clipTexts/List, rowFileNames, clipList, nowClip/Chunk/Text/Range, viewStart/End.

**Paint helpers:** `paintPlayhead`, `paintTime`, `paintTransport`, useLayoutEffect.

**Frame/gesture system:** `pendingRef`, `frameRef`, `requestFrame` — single animation frame coalescing.

**Major handlers:** clip list (handleRowClick, toggleClip/SelectAll, drag reorder), waveform canvas, markers (turnOffBlade, onPointerDown/Move/End, add/move/nudge/delete/undo/redo/togglePlay), fades (fadeDrag, fadeDragEnd, handleFadeDrag), transport (togglePlay, playClip, stopAll, handleSeek/RateChange/VolumeChange), export (handleExport/Clip/DownloadClip/Zip), scope (onScopeChange), keyboard (Space, arrows, I/O, Delete), save (debounced to mixStore).

**Render:** header (mode label, scope dropdown, export, transport), waveform canvas with ruler, clip list (reorderable rows with selection dots, drag handles, fade strips), export message strip.

---

## Next Five Extractions Ranked

| Rank | Candidate | Est. Lines | Props/Params | Risk | Notes |
|------|-----------|------------|--------------|------|-------|
| 1 | **SettingsDrawer** | ~250 | 15–20 | Medium | DisplayControls extracted; drawer is UI island |
| 2 | **ChunkList** | ~80 | 10–12 | Low | Pure render loop; handlers stable via chunkActionsRef |
| 3 | **PlayerBar** | ~60 | 8–10 | Low | PlayerSeekBar extracted; remaining small |
| 4 | **ClipEditorHeader** | ~120 | 15+ | High | Many callbacks; couples to Mixer/App state |
| 5 | **MixerTimeline** | ~400 | 20+ | Very High | Tightly coupled; gesture refs cross lanes; history shared |

**Extractions needing >15 props:** ClipEditorHeader (~18), MixerTimeline (~25), SettingsDrawer (~18).

---

## Tests Reading These Files (key examples)
- `clipEditorSource.test.mjs` → ClipEditor.jsx, App.jsx, clipDraw.js, DisplayControls.jsx
- `mixerBarControlSource.test.mjs` → App.jsx, MixerPanel.jsx
- `progressStore.test.mjs` → App.jsx, chunkRow.jsx, PlayerSeekBar.jsx
- `chunkRowSource.test.mjs` → chunkRow.jsx, App.jsx
- 17 test files read mixerGestures.js; 7 read mixerDraw.js; 2 read clipDraw.js

---

*End of map.*