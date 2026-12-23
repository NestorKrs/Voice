# Mixer lanes: SFX vs MUSIC inventory (20261223-2, read-only)

Every row cites the file and function that proves it. MixerPanel.jsx is 4082 lines (wc -l). All counts are `wc -l` at 0.2.371-beta.

## 1. SFX vs MUSIC

| Feature | SFX (one lane, many clips) | MUSIC (one lane, one clip) |
|---|---|---|
| Data shape | array of plain records {id,name,fullSec,offsetSec,trimStartSec,trimEndSec,gain,fadeInSec,fadeOutSec,loop,duck} via sfxToPresent (mixSfxState.js); buffers in a Map by id {name,file,channels,rate,seconds,peaks} in sfxBuffersRef (MixerPanel.jsx L242). Music is musicInfo {name,peaks,samples,total,rate} + musicFile (File) + musicTrim {startSec,endSec} + params.musicStartSec/musicGain/fadeInSec/fadeOutSec/loop/duck (musicClipState L705, resetMusicTrim L1055, applyMusicFile L1162) |
| Adding files | picker/drop accepts many files (input multiple, L3603); each loads through loadSfxFile (mixSfxLane.js), then checkEffectAdd, then placeEffects from the playhead; one history push after the loop; per-file failures joined in the status (applyEffectFiles L1576) | one file at a time (input single, L3602); replaces the music and resets trim + history (applyMusicFile L1162, resetMusicTrim L1055); the panel-level onDrop (L1555) takes one file or a video; the SFX lane drop (onSfxDrop L1978) rejects a video with the extension reason |
| Trim | two handles per clip (Crop), min 0.1 s via clampTrim on commit, drag-out crop through edgeCropMove, double-click resets that edge (onSfxTrimDown/Move/Up/DoubleClick L1838-1905; mixTrim.js clampTrim; mixEdgeCrop.js edgeCropMove) | one trim range, two handles via createTrimDrag (mixerGestures.js L140), clampTrim, Ctrl snaps to 0 or the mix end within 12 px (mixSnap.js SNAP_PX), double-click resets the edge (MixerPanel.jsx L2745-2763) |
| Fades | per clip fadeInSec/fadeOutSec, fadeDrag clamped to clipSec minus the other fade, 0.01 s rounding, double-click sets 0 (onSfxFade* L1907-1961; mixDrag.js fadeDrag) | params.fadeInSec/fadeOutSec through createFadeDrag (mixerGestures.js L302), same clamp and double-click reset (L2735-2741) |
| Loop | record.loop is honoured by the engine and the export but no control sets it; the class mixer-sfx-block-loop only paints it (L3702) | params.loop toggle in the MUSIC header (L3773-3780); the engine loops the music buffer with loopEnd = music length (mixEngine.js scheduleMusic) and the plan puts the fade-out end at the mix end (mixPlan.js buildMixPlan L102) |
| Ducking | one lane toggle sfxDuck applies the voice envelope to the SFX bus (engine sfxBus gain curve; export sfxDuckEnv; L2201-2225, L1020-1024) | params.duck toggles the plan duck envelope on the music node (engine duckNode; export duckEnv; L2228-2249, L1021-1024) |
| Volume | lane master sfxMasterGain 0-1.5 multiplies every clip (record.gain * sfxMasterGain in engine/export; L2217, L1018); the model gain 0-2 has no control | lane params.musicGain 0-1.5 is the music gain node/export gain (L3758-3760, L2244; mixPlan.js normalizeParams) |
| Overlaps and rows | 2 rows: SFX_MAX_ROWS 2 in L64 and mixSfxLane.js L12; placement/fit/duplicate reject a 3rd row with a status only ("Only 2 effect rows fit. Move it to a free place."); audio sums (renderSfxBus adds every clip, mixDown adds sfxLeft/right); drawn top is the array row clamped to 1 (getSfxBlock L2717, JSX L3702) | one clip, one full-height block (CSS .mixer-music-block top:0 bottom:0); no overlap possible; drawn with clipLayout (musicBlock L2694) |
| Size and length limits | 10 MB/file MAX_SFX_BYTES; 60 s/clip MAX_SFX_CLIP_SECONDS; 120 s trimmed total MAX_SFX_TOTAL_SECONDS; 16 clips MAX_SFX_CLIPS; 240 s retained buffers MAX_SFX_RETAINED_SECONDS (mixSfxLane.js L9-12, checked by sfxFileRejection/checkEffectAdd, pruned by pruneRetained) | 30 MB/file MAX_MUSIC_BYTES; 600 s MAX_MUSIC_SECONDS; one file (mixLoad.js L3-5, musicFileRejection/loadMusicFile). Both require a decode at the voice rate |
| Snap | none on SFX drags or trims | Ctrl on a block/trim drag snaps to 0 or the mix end (mixerGestures.js; SNAP_PX); Ctrl+I/O snap the range in/out to the quietest spot in an 80 ms radius (snapEdgeSec L1991; clipSnap.js SNAP_RADIUS_MS 80) |
| Box select | document pointerdown, box clamped to the SFX lane, hits .mixer-sfx-block and the .mixer-music-block, Shift/Ctrl additive (boxItems L430, applyBoxHits L448, clampBoxToSfxLane L556, onDocumentPointerDown L525); a press outside the SFX lane is ignored (boxIgnoreReason L504) | the music block is a hit target only inside an SFX-lane box; a press on the music lane is not a box gesture |
| Multi-edit | select several clips, drag moves the group (groupMoveDelta), Alt+drag duplicates the selection, Delete removes all in one push (onSfxBlockDown/Move/Up L1695-1836, onMixerKeyDown L2036-2042) | single clip; no multi |
| Keyboard | I/O set the range in/out, Alt+X clears it, Delete/Backspace/X delete the selection (onMixerKeyDown L1998-2050); Ctrl+Z/Y undo/redo are App.jsx mixerUndoRef L897-917; Alt+drag duplicate, drag selected move, wheel zoom, Shift+drag scrub, double-click show all (shortcuts.js mixer group) | same keys; deleting the music goes through removeMusic, which resets the history (removeMusic L1214, resetMusicTrim L1055) so undo cannot restore it |
| Undo/redo | one push per commit (commitSfx L1665, commitMusicClip L755, commitRange L782, pushRangeHistory L791); undo restores the music clip, the SFX whose buffers still exist and the range (onMixerUndo L802); 100 past entries (mixHistory.js MAX_PAST) | same history; music replacement/removal resets it (resetMusicTrim L1055, removeMusic L1214) |
| Preview | live engine: setSfx pushes sliced clips (L2201-2225), setPlan for music (L2228-2249), playhead loop (L2256-2298); drag previews stay local in sfxPreview/dragOffset/trimPreview until pointerup | same engine; music through the plan's fade/duck nodes; a trim/fade drag reloads the engine after commit (createTrimDrag/createFadeDrag) |
| Export | onDownloadMix L981 builds sfx from buffers (L1014-1019, skips a missing buffer or another rate) and renderMix renders them with renderSfxBus (mixSfxRender.js) and sfxDuckEnv | music via getMixMusic (L820) and mixDown with params (start, trim, fades, loop, duck); the range is sliced after the render (L1025-1033) |
| Saved mixes | buildSavedRecord L3359 writes values.sfx (JSON-safe presents, mixSaveModel.js) but never the buffers; applySavedMix L3470 does not restore them and warns "Video and sound effects were not saved. Choose them again." (L3540); the open/close session keeps them (mixSession.js SESSION_FIELDS sfxClips/sfxBuffers) | the music File is stored and re-decoded on restore (applySavedMix L3510-3539); params, trim, range, view, loop, master gains and sfxDuck restore |

## 2. State, refs, effects and handlers per lane

SFX (MixerPanel.jsx): state sfxClips/setSfxClips L130, sfxSelectedIds, sfxMasterGain + sfxLastGainRef, sfxDuck, sfxPreview, sfxRow L1684, sfxDropActive, sfxDragRef, sfxIdRef; refs sfxBuffersRef L242, sfxSlicedRef, sfxLaneRef, sfxCanvasRefs, sfxDragDepthRef; effects push clipped buffers to the engine L2201 (deps sfxClips/voiceInfo/musicInfo/redraw/sfxMasterGain/sfxDuck) and redraw each block canvas L2667; handlers applyEffectFiles L1576, removeSfxByIds L1629, openSfxPicker L1641, removeAllSfx L1652, commitSfx/commitSfxRecord L1665/1672, block drag L1695-1836, trim L1838-1905, fade L1907-1961, drop L1978, key delete L1998, box select L424-616, undo/redo L802/811.
MUSIC (MixerPanel.jsx): state musicInfo L102, musicTrim L103, params (musicStartSec/musicGain/fadeInSec/fadeOutSec/loop/duck), musicSelected; refs musicFileRef L265, musicTrimRef L266, musicRef (buffer), musicLaneRef; effects setPlan L2228, save/restore L3399/3470; handlers applyMusicFile L1162, removeMusic L1214, setMusicClip/commitMusicClip/applyMusicClip L739-770, trim/fade drags from mixerGestures L2729/2745, block drag createBlockDrag L3207, double-click L3213, range I/O L2024-2034, key delete L2036-2046, box hit L440-455, undo/redo L802/811.

## 3. Pure modules involved and who imports them

mixSfx.js 105 - MAX_SFX_CLIPS, MAX_SFX_CLIP_SECONDS, normalizeSfxClip, addSfxClip, removeSfxClip, updateSfxClip, totalSfxSeconds, packRows; imported by mixSfxPlan.js, mixSfxState.js, mixSfxRender.js, mixEngine.js, mixSfxLane.js, MixerPanel.jsx (its header comment "nothing in the app imports this module yet" is stale).
mixSfxLane.js 286 - MAX_SFX_BYTES, MAX_SFX_TOTAL_SECONDS, MAX_SFX_RETAINED_SECONDS, SFX_MAX_ROWS, sfxFileRejection, checkEffectAdd, newSfxRecord, pruneRetained, loadSfxFile, rowsNeeded, placeEffects, fitMove, duplicateRecords, groupMoveDelta; imported by MixerPanel.jsx only.
mixSfxPlan.js 126 - sfxGainAt, sfxGainPoints, sfxSchedule; imported by mixEngine.js.
mixSfxState.js 51 - sfxToPresent, sfxFromPresent, sfxSameRecords; imported by mixSfxLane.js, MixerPanel.jsx.
mixSfxRender.js 61 - renderSfxBus; imported by mixExport.js.
mixSfxRows.js 16 - sfxRowLayout, sfxRowTop; imported by MixerPanel.jsx.
mixTrim.js 34 - MIN_TRIM_SECONDS, clampTrim, trimmedSeconds, sliceTrim; imported by mixDrag.js, mixSfx.js, mixSfxRender.js, mixerGestures.js, MixerPanel.jsx.
mixSnap.js 45 - SNAP_PX, snapSeconds, snapClipOffset; imported by mixerGestures.js.
mixRange.js 81 - normalizeRange, setIn, setOut, clearRange, loopTarget, startPosition, sliceRange, rangeSuffix; imported by MixerPanel.jsx.
mixBoxSelect.js 66 - normalizeBox, boxStyle, boxExceeded, rectsIntersect, hitItems, mergeSelection, isInteractiveTarget; imported by MixerPanel.jsx.
mixHistory.js 44 - createHistory, push, undo, redo, canUndo, canRedo, MAX_PAST 100; imported by MixerPanel.jsx.
mixTimeline.js 54 - MAX_MIX_SECONDS 660, mixSeconds, clipEndSec, padToSeconds; imported by mixExport.js, MixerPanel.jsx.
mixSession.js 70 - SESSION_FIELDS (includes sfxClips/sfxBuffers), takeSnapshot, readSnapshot; imported by mixSaveModel.js, MixerPanel.jsx.
mixStore.js 69 - createMixStore (voice-mix/mixes); imported by MixerPanel.jsx, App.jsx.
mixSaveModel.js 72 - SAVE_VERSION 1, toSavedMix, fromSavedMix; imported by MixerPanel.jsx.
mixPlan.js 210 - DEFAULT_PARAMS, normalizeParams, buildMixPlan, scheduleAt, peakBound; imported by mixEngine.js, mixExport.js, MixerPanel.jsx, App.jsx.
mixCore.js 125 - mixDown (voice + music + sfx + video); imported by mixExport.js.
mixExport.js 54 - renderMix, encodeStereoWav; imported by MixerPanel.jsx (its header "the app does not import this yet" is stale; MixerPanel.jsx L19 does).
mixerGestures.js 550 - createPlayheadDrag, createTrimDrag, createFadeDrag, createBlockDrag; imported by MixerPanel.jsx.
mixEngine.js 364 - createMixEngine (load/setPlan/setSfx/play/seek/getPosition); imported by MixerPanel.jsx.
mixerDraw.js 107 - drawVoiceLane, drawMusicLane, drawRuler, drawSfxLane; imported by MixerPanel.jsx.
mixDuck.js 156 - duckEnvelope, gainAtSample, resampleMono, combineDuck, alignDuckToMix; imported by mixSfxRender.js, mixCore.js, MixerPanel.jsx.
mixLayout.js 54 - clipLayout, peakWindow; imported by mixerDraw.js, MixerPanel.jsx.
Behaviour tests: mixSfx, mixSfxLane, mixSfxPlan, mixSfxRender, mixSfxRows, mixSfxState, mixEngineSfx, mixSfxExport, mixCore, mixExport, mixTimeline, mixSession, mixSaveModel, mixBoxSelect, mixHistory, mixRange, mixSnap, mixDrag, mixEdgeCrop, mixArrange.

## 4. Source-text tests that pin lane code

| Test | wc -l | pins |
|---|---|---|
| mixerSfxLaneSource.test.mjs | 213 | SFX markup, applyEffectFiles flow, drop propagation, engine setSfx effect, picker reasons, Remove all, history present, delete keys, no SFX loop/per-clip volume controls, row-limit status, block geometry from the preview, boxIgnoreReason not-sfx |
| mixerSfxEditSource.test.mjs | 124 | SFX trim/fade/move/duplicate/edit commits, one history push per commit, 2-row refusal |
| mixerSfxSelectSource.test.mjs | 39 | SFX selection, group move, duplicate, delete |
| mixerSfxHintSource.test.mjs | 50 | the empty-lane hints and picker gating |
| mixerSfxExportSource.test.mjs | 105 | the export SFX path and its skip rules |
| mixerLaneLayoutSource.test.mjs | 35 | lane markup order, music block, SFX block classes |
| mixerLaneHeightSource.test.mjs | 88 | equal-height grid, --mixer-lane-count, no fixed lane heights |
| mixerBoxOnlySfxSource.test.mjs | 59 | box select is restricted to the SFX lane, music block hit inside it |
| mixerBoxSelectSource.test.mjs | 153 | box geometry, hits, additive selection, clamp |
| mixerTrackHeadersSource.test.mjs | 78 | the SFX/MUSIC header buttons, labels, titles, disabled states |
| mixerFxButtonsSource.test.mjs | 87 | SFX/MUSIC button labels and states |
| mixerTrimHandlesSource.test.mjs | 79 | trim handles on both lanes and their drag wiring |
| mixerDragKindGuardSource.test.mjs | 85 | drag kinds and guards, music block drag untouched by the box change |
| mixerDragOffsetSource.test.mjs | 40 | offset preview/readout during a drag |
| mixerHistorySource.test.mjs | 70 | history pushes per commit, undo/redo wiring |
| mixerSessionSource.test.mjs | 54 | SESSION_FIELDS carries sfxClips/sfxBuffers |
| mixerSaveSource.test.mjs | 161 | the saved record writes sfx and the restore gap |
| mixerPreviewSource.test.mjs | 51 | preview wiring (engine/plan effects) |
| mixerEffectsWiringSource.test.mjs | 30 | effects reaching the engine/plan |
| mixerRemoveMusicSource.test.mjs | 37 | remove music and its history reset |
| mixerLookSource.test.mjs | 81 | lane labels/look strings |
| mixerParitySource.test.mjs | 60 | music/SFX parity of shared controls |

118 test files read src/MixerPanel.jsx and 72 read src/App.jsx (grep -rl in tests).

## 5. wc -l

MixerPanel.jsx 4082. Every source file in §3 carries its wc -l on its line; every test file in §4 carries its wc -l. Command: `wc -l src/MixerPanel.jsx src/mixSfx.js src/mixSfxLane.js src/mixSfxPlan.js src/mixSfxState.js src/mixSfxRender.js src/mixSfxRows.js src/mixTrim.js src/mixSnap.js src/mixRange.js src/mixBoxSelect.js src/mixHistory.js src/mixTimeline.js src/mixSession.js src/mixStore.js src/mixSaveModel.js src/mixPlan.js src/mixCore.js src/mixExport.js src/mixerGestures.js src/mixEngine.js src/mixerDraw.js src/mixDuck.js src/mixLayout.js`