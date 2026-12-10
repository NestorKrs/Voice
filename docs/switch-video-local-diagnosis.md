# Mixer switch, video timing and local-model diagnosis

## Baseline
npm test, 2026-12-10, 0.2.254-beta: tests 1915, pass 1915, fail 0. No failing names.
Step 0: `ls` of the four named files - all exist. `grep -rn "mixSession\|mixVideo\|MixerVideo" src tests` - no matches (exit 1).

## A1) MixerPanel state and refs - every one is lost on close today
App.jsx:2603 renders MixerPanel only when mixerOpen, so closing unmounts it and drops every state and ref below. USER WORK = belongs in the session snapshot; transient = not.
- scope 45 voice choice USER; voiceText 46 loading/duration label; dragOffset 47 transient; snapping 48 transient; musicWarning 49 transient; status 50 transient; statusError 51 transient; busy 52 transient; exporting 53 transient; voiceInfo 54 voice buffer USER; musicInfo 55 music buffer USER; musicTrim 56 trim USER; trimPreview 57 transient; fadePreview 58 transient; historyVersion 59 counter; redraw 60 draw counter; params 61 music offset/fades/duck USER; playing 62 playback; range 63 range USER; loopPlay 64 loop USER; browserOpen 65 folder panel open USER; position 66 playhead; dropActive 67 transient; sfxClips 68 effects list USER; sfxSelectedIds 69 selection; musicSelected 70 selection; boxRect 74 transient; sfxWarning 75 transient; sfxDropActive 76 transient; sfxPreview 77 transient; sfxMasterGain 78 effects gain USER; sfxDuck 79 effects duck USER; mixView 1658 zoom/pan USER.
Refs (all lost on close). Transient/derived: plainClickRef 71, hasSelectionRef 72, sfxLastGainRef 80, sfxDragRef 81, boxGestureRef 82, suppressBlockClickRef 83, suppressNextClickRef 84, clickHandlerRef 85, boxLogCountRef 86, dragDepthRef 87, sfxDragDepthRef 88, sfxLaneRef 92, sfxFileRef 93, sfxCanvasRefs 94, fileRef 101, rootRef 102, voice/music/ruler/timeline/music-lane refs 103-108, autoScopeRef 108, voiceRequestRef 109, musicRequestRef 110, lastGoodScopeRef 111, pendingSeekRef 112, pendingMixerViewRef 113, restoreMixerViewRef 114, skipMixerSaveRef 115, engineRef 116, playingRef 117, rangeDragRef 124, rangeHandleDragRef 125, browserDragRef 126, onTransportRef 127, lastSentRef 129, dragRef 130, panRef 131, midPanRef 132, playheadDragRef 133, playheadRef 134, playheadHandleRef 135, readoutRef 136, lanesWrapRef 137, suppressSeekRef 138, trimDragSnapshotRef 139, fadeDragSnapshotRef 140, statusTimerRef 142, lastMixSamplesRef 1660.
USER WORK refs: voiceRef 95 (voice samples), musicRef 97 (music buffer), musicFileRef 98 (the File), musicTrimRef 99 (trim), historyRef 100 (undo/redo), sfxBuffersRef 89 (effect audio buffers), sfxSlicedRef 91 (trimmed effect cache), rangeRef 119, loopPlayRef 121, mixViewRef 1659 (zoom/pan), mixSecRef 123 (derived length).

## A2) Mount effects that would overwrite a restored value
- 1380 auto-scope: on mount autoScopeRef is null, so it calls setScope(first) and loadVoiceInto(first), replacing the restored voice and re-reading the music. Must be skipped when a snapshot is restored.
- 1417 engine effect: on mount creates the engine, calls engine.load(voice, music) and seeks to min(mixSecRef, pendingSeekRef) with setPosition(resumeAt). A restore that never runs loadVoiceInto leaves pendingSeekRef 0, so the playhead resets to 0. It also closes the engine and setPosition(0) when voiceInfo is null.
- 1665 mix view effect: when restoreMixerViewRef is false and the view was full, setMixView(fullView(mixSamples)). That ref is only set in loadVoiceInto (699), so a restore through initial values would reset zoom/pan to full.
- 1684 position save: writes mixView/position to localStorage unless skipMixerSaveRef. A restore must set the skip flag so restored values are not rewritten before being proved.
- 1652 range normalize: re-normalizes a restored range against the new mixSec. It can move edges when the mix length changes; it never resets the range.
- 366 selection sync: on mount lastScopeRef equals scope so it only drops selections for vanished clips; on a scope change it clears both selections.
- 1485/1512 rebuild the engine plan and effects from the current state, so they mirror restored values instead of overwriting them.
- 1406/1545/1710/1727/1760/1882 are listeners, draw calls and loops; 1545/1727 write position/view only while playing, which a stopped restore must not run.

## A3) open/close handlers (src/App.jsx)
- closeClipEditor 2009-2018: increments editorLoadId, sets editorOpen false, clipView null, editorAudio null, editorError '', editorLoading false, editorAudioKey null; logs. Reads no open state.
- openClipEditor 2055-2065: stores the opener, computes the scope, pauses the player, sets libraryOpen false, editorScope, clipView null, editorOpen true, then loadEditor(scope). Reads no open state.
- openMixer 2111-2117: `if (libraryOpen || editorOpen) return;` - it reads editorOpen, so a call immediately after closeClipEditor sees the old true and refuses. This is the stale-value case.
- closeMixer 2119-2123: sets mixerOpen false, logs, focuses the opener. Reads no open state.
- The visible triggers are guarded anyway (App.jsx:2664-2665 disable while editorOpen/libraryOpen), so only a programmatic call hits the stale path.

## A4) Clip editor save (src/ClipEditor.jsx)
- 265-286: effect on [cuts, audioKey, audio, names, fades] clears restoringRef then sets a 400 ms timer that calls store.save(audioKey, total, rate, cuts.markers, namesRef.current, fadesRef.current) and sets the store message. Its cleanup clears the timer and never saves.
- 307-309: the only unmount effect clears confirmTimerRef. There is no flush on unmount.
- So a marker/name/fade change in the last 400 ms before closing is dropped: the store keeps the previous save and the in-memory cuts die with the component. Task 3 must flush on unmount and touch nothing else.

## A5) Reader head markup
- Editor head actions: src/ClipEditor.jsx:1232-1240 portals .clip-head-actions into headSlot: a scope select (aria-label "Audio to edit") and the Download clips button (disabled with the export reason, or "Select clips in the list first").
- Mixer head group: src/App.jsx:2589-2600 - when mixerOpen, a <span className="reader-head-slot" ref={setHeadSlot}> plus <button className="close-editor-btn" onClick={closeMixer} aria-label="Close mixer" title="Close mixer">Close</button>; otherwise the slot only when editorOpen, the editor Close at 2597 (aria-label "Close editor"), and the tag-library Close at 2598.
- Both Close buttons: 2592 (mixer, onClick closeMixer) and 2597 (editor, onClick closeClipEditor then focusIfConnected(editorOpenerRef.current)); both class close-editor-btn, both text "Close".

## A6) caption inputs
- App.jsx:2067-2087 loadMixerVoice returns { samples, rate, scopeId } only - no offsets, indexes or chunkTexts.
- src/clipText.js:61 createClipTextMapper({ audio, chunkTexts, deps }): audio needs samples, sampleRate, offsets, indexes; deps = { findSilences, charWeights, alignTimeMap, sentenceRanges }; returns textForRange(startSample, endSample) and rangeForPosition.
- findSilences is src/silenceMap.js:36; App.jsx uses it at 1992 and 2182-183, ClipEditor imports it. Nothing exports it to the Mixer.
- Yes, a caption can be built without editing clipText.js: pass { samples, sampleRate, offsets, indexes } and the chunk texts with findSilences in deps. But today the Mixer gets no offsets/indexes (loadMixerVoice drops them), so textForRange returns '' at every position (clipText.js:102-103 reads offsets[position]). Task 5 needs App.jsx to forward offsets/indexes/chunkTexts and MixerPanel to receive them - an App.jsx change, not a clipText.js one.

## A7) mixSec and export length
- Computed MixerPanel.jsx:1636-1644: musicEndSec from clipEndSec(offset + trimmed, 1636-1638), sfxEndsSec 1639-1643, mixSeconds caps at MAX_MIX_SECONDS 660 (src/mixTimeline.js:3,11-22), stored in mixSecRef (123, 1648).
- Consumers that shape the timeline/export: range normalize 1652-1654, view/zoom 1665-1747, ruler/draw 1760-1879, loop target 1562, engine seek 1464, place/fit 928/1062/1134, and onDownloadMix 566 and 583-584 where renderMix gets totalSec=mixSec.
- Export length: onDownloadMix renders the full mix and, with a range, slices it (585-593); the exported duration is the rendered length, i.e. mixSec or the range slice. Any lane in mixSec is in the export; there is no separate exportSec today. A video length must be added to the timeline for sync but must not enter renderMix's totalSec or the range slice.
- Engine position accounts for output latency: mixEngine.js:312-318 subtracts ctx.outputLatency from the scheduled time.

## A8) where a video would land today
- Panel drop: MixerPanel.jsx:860-888 (one file at a time) -> applyMusicFile 720-774 -> musicFileRejection (src/mixLoad.js:14-18) returns "Cannot load <name>: the mixer accepts .mp3, .wav, .m4a and .ogg audio files." for .mp4/.m4v/.mov/.webm. Nothing is added to any lane.
- Folder panel: mixBrowseTree.js:24 and 35 filter through filterEntries (src/mixBrowse.js:26-35), which keeps directories and audio only, so a video never appears as a row. The row buttons at MixerBrowser.jsx:407-409 are preview, "Use as music" (223-228 -> onUseAsMusic -> applyMusicFile, same rejection) and "Add as sound effect" (applyEffectFiles 893-948, audio-only). A video would end up nowhere: not music, not SFX, not in the panel.