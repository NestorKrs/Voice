# Mixer plan (read-only, batch 20261206-2 task 2)

## a) mix module exports and importers (module-path grep)
```
mixCore.js:  export mixDown                         importers: (none) exit=1
mixDuck.js:  DUCK_FRAME_MS, DEFAULT_DUCK,
             duckEnvelope, gainAtSample             importers: src/mixCore.js
mixEngine.js:createMixEngine                       importers: (none) exit=1
mixLoad.js:  MAX_MUSIC_BYTES, MAX_MUSIC_SECONDS,
             MUSIC_EXTENSIONS, musicFileRejection,
             loadMusicFile                          importers: (none) exit=1
mixPlan.js:  MAX_MIX_VOICE_SECONDS, DEFAULT_PARAMS,
             normalizeParams, clampStartSec,
             parseOffsetTime, buildMixPlan,
             fadeValueAt, scheduleAt, peakBound     importers: src/mixEngine.js
```
None is imported by App.jsx (grep of the module path returns exit 1 for the app).

## b) clip editor open path in App.jsx
State `editorOpen` (`App.jsx:456`); `openClipEditor` (`:1958`) / `closeClipEditor`
(`:1912`); JSX `<ClipEditor .../>` at `:2454`; "Edit clips" button at `:2477`;
editor-mode class on the root at `:2280`.

## c) what a Mixer panel needs in App.jsx
State `mixerOpen`; open/close handlers mirroring the editor; the generated audio
(the ready chunk or whole-text audio the editor already loads); reuse the existing
save/export path (clipExport / download helpers) rather than a new one.

## d) split into <=6 later tasks (each <=2 files, ~100 added lines)
1. mixPlan params + UI state (mixPlan.js already pure; add settings) — module+tests.
2. Mixer panel open/close + audio source wiring in App.jsx — UI wiring.
3. mixEngine wiring to player/transport — UI wiring.
4. mixLoad music file drop + rejection UI — module already pure + UI.
5. mixCore mixdown + export path reuse — module+tests.
6. CSS/panel layout reuse — UI wiring.
Order: 1,2,3,4,5,6.

## e) risks
`MAX_MIX_VOICE_SECONDS`=600 (mixPlan.js:3) vs `MAX_EDIT_SECONDS`=900
(clipEditorLoad.js:5): a 15-min whole-text edit exceeds the mixer's 10-min voice
cap. Memory: decoded audio for both voice and music. CSS: reuse the editor-mode
rules (App.css:393-407) but exclude the text-panel chrome hiding for the mixer.

## f) src/clipTime.js imported now?
No. `grep -rln "from './clipTime.js'" src` -> exit 1. Typed cut times were removed
in 0.2.124 (CHANGELOG:178); clipTime.js is dead code kept with its test.
## Status
- 2026-12-06 batch 20261206-9 task 1 DONE 0.2.188-beta: live-engine preview limiter (DynamicsCompressor, threshold -1, ratio 20) between master and destination, disconnected in close(); tests/mixEngineLimiter.test.mjs.; 2026-12-06 batch 20261206-9 task 2 DONE 0.2.188-beta: Mixer shell (src/MixerPanel.jsx, mixer-open Reader class, Mixer button in the Editor card, open/close handlers, mixerOpenerRef); tests/mixerShellSource.test.mjs.
- 2026-12-06 batch 20261206-9 task 3 DONE 0.2.188-beta: voice source (loadMixerVoice, 600 s cap) and music file (musicFileRejection, loadMusicFile at the voice rate) in MixerPanel; tests/mixerSourcesSource.test.mjs.; 2026-12-06 batch 20261206-10 tasks 1-2 DONE 0.2.189-beta: the Mixer is a dedicated Reader section replacing the Reader body (exclusive mixerOpen/libraryOpen/editorOpen chain), one Close in the Reader head, Voice/Music/status sections styled like the Download card; tests/mixerLayoutSource.test.mjs.
- 2026-12-06 batch 20261206-12 tasks 1-2 DONE 0.2.191-beta: voice auto-load fixed (re-check until scopeOptions fills), timeline ruler canvas with ticks/times, playhead scoped inside the lanes, lanes fill the height, Mute/Duck/Loop as switches and editor-style transport; tests/mixerAutoloadSource.test.mjs, tests/mixerVisualSource.test.mjs.; 2026-12-06 batch 20261206-13 task 1 DONE 0.2.192-beta: the Mixer spans the full width (Text panel and handles hidden by :has, saved widths untouched), the note strip is hidden while it is open, and the player bar, Space and Left/Right are locked with "Close the Mixer first."; tests/mixerFullWidthSource.test.mjs.
- 2026-12-06 batch 20261206-13 task 2 DONE 0.2.192-beta: each track is a full-width wave with one controls row (label, mute switch, volume pill) beneath it; both switches carry a title and an aria-label; tests/mixerTrackLayoutSource.test.mjs.; 2026-12-06 batch 20261206-13 task 3 DONE 0.2.192-beta: the ruler, both waves and the playhead share one mixer-timeline box and one percent conversion (no cached pixel width); tests/mixerTimelineSource.test.mjs.
- 2026-12-06 batch 20261206-13 task 4 DONE 0.2.192-beta: Choose music file depends only on the voice state and Remove only on the music state, each with its exact title; tests/mixerMusicButtonSource.test.mjs.; 2026-12-06 batch 20261206-14 task 1 DONE 0.2.193-beta: the Reader panel spans every column inside the scoped mixer-open rule and the clip editor two-thirds lists no longer name mixer-open; tests/mixerFullWidthSource.test.mjs.
- 2026-12-06 batch 20261206-14 task 2 DONE 0.2.193-beta: the source select is bound to the scope id with a request counter, a failed load restores the previous scope, one option only disables it; tests/mixerScopeSelectSource.test.mjs.
- 2026-12-06 batch 20261206-14 task 3 DONE 0.2.193-beta: one applyMusicFile path loads, replaces and removes music, the input resets its value, buttons read state only; tests/mixerMusicLoadSource.test.mjs.
- 2026-12-06 batch 20261206-14 task 4 DONE 0.2.193-beta: the whole panel is a file drop target with a depth counter, the music box highlights with the Text tint, two files warn, the hint uses the mixLoad limits; tests/mixerMusicDropSource.test.mjs.
- 2026-12-06 batch 20261206-14 task 5 DONE 0.2.193-beta: offset three decimals in a wider field, music name ellipsis with title, ruler labels in the dim colour, 12px between tracks; tests/mixerReadabilitySource.test.mjs.
- 2026-12-06 batch 20261206-14 task 6 DONE 0.2.193-beta: Escape closes the Mixer (a focused field only blurs) and durationSec is declared above its first read; tests/mixerEscapeSource.test.mjs.
- 2026-12-07 task DONE 0.2.199-beta: the preview volume and seek sliders use the track sliders' `pill-slider mixer-volume` wrapper (the bare `slider` class made `.mixer-panel .slider` position them absolutely over the window); the seek wrapper widens with `.mixer-seek-wide`; tests/mixerSliderMarkupSource.test.mjs.
- 2026-12-07 batch 20261207-1 tasks 1-3 DONE 0.2.200-beta: the bottom bar stays (only Start Reading hidden) and drives the Mixer via mixerCtlRef; the Mixer's transport row, preview volume and keydown effect are gone; clip-time timer above the ruler, top-aligned column, Duck row 12px below; tests/mixerBarHiddenSource.test.mjs, tests/mixerBarControlSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs.
- 2026-12-07 batch 20261207-1 follow-up DONE 0.2.201-beta: wave lanes back to their old height (mixer-track keeps max-height 220px), Space preventDefaults before the Mixer toggle, speed slider hidden while the Mixer is open, Choose File Only + X remove in the Reader head next to Close with the teal music name; tests/mixerMusicButtonSource.test.mjs, tests/mixerMusicLoadSource.test.mjs, tests/mixerReadabilitySource.test.mjs.
- 2026-12-07 batch 20261207-2 tasks 1-6 DONE 0.2.202-beta: source select/voice length/Choose File in the Reader head; music re-decodes at the new voice rate and survives a single-chunk scope; speaker mute icon buttons dim the wave; Remove under the music strip clears music/offset/warning; Offset is a -60..+60 s pill slider with double-click reset; Duck shows its exact disabled reason and Loop/fades are wired; tests/mixerHeadControlsSource.test.mjs, tests/mixerScopeMusicSource.test.mjs, tests/mixerMuteButtonSource.test.mjs, tests/mixerRemoveMusicSource.test.mjs, tests/mixerOffsetSliderSource.test.mjs, tests/mixerEffectsWiringSource.test.mjs.
- 2026-12-07 batch 20261207-3 tasks 1-4 DONE 0.2.203-beta: head group (select, Choose File, Close) with the music name truncating left and the voice length a bare time under the voice wave; Remove is the app X and the music canvas clears when empty; the muted button uses the player play-active highlight; the music strip drags to set the offset (4 px threshold, 60 s clamp, double-click reset) and the Offset slider is gone; tests/mixerHeadGroupSource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs, tests/mixerMuteHighlightSource.test.mjs, tests/mixerDragOffsetSource.test.mjs.
- 2026-12-07 batch 20261207-4 task 1 DONE 0.2.204-beta: pure trim helpers MIN_TRIM_SECONDS, clampTrim, trimmedSeconds and sliceTrim in src/mixTrim.js; tests/mixTrim.test.mjs; 2026-12-07 batch 20261207-4 task 2 DONE 0.2.204-beta: the music strip draws the trimmed range as a block at the offset with an 8px col-resize handle at each end, the left handle moves start and offset together, double-click restores one side, and getMixMusic feeds the engine load and the export; tests/mixerTrimHandlesSource.test.mjs.
- 2026-12-07 batch 20261207-4 task 3 DONE 0.2.204-beta: two fade handles from the clip editor's fade handle class with ramps on the block's top edge replace the typed Fade in and Fade out inputs (Duck and Loop stay, param keys unchanged); tests/mixerFadeHandlesSource.test.mjs; 2026-12-07 batch 20261207-4 task 4 DONE 0.2.204-beta: pure immutable undo/redo history (createHistory, push, undo, redo, canUndo, canRedo, 100 past entries) in src/mixHistory.js; tests/mixHistory.test.mjs.
- 2026-12-07 batch 20261207-4 task 5 DONE 0.2.204-beta: the music clip is five numbers with one history, Undo and Redo icon buttons after Remove and Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z in the Mixer key handler with the clip editor's typing guard; tests/mixerHistorySource.test.mjs.
- 2026-12-07 batch 20261207-5 task 1 DONE 0.2.205-beta: diagnosis in docs/mixer-trim-fade-diagnosis.md (root causes: S1 different pxPerSec for handle vs block; S2 fade out position formula inverts drag sign; S3 signedOffsetText missing finite guard); 2026-12-07 batch 20261207-5 task 2 DONE 0.2.205-beta: pure drag maths in src/mixDrag.js (pxToSec, trimDragLeft, trimDragRight, fadeDrag); tests/mixDrag.test.mjs.
- 2026-12-07 batch 20261207-5 task 3 DONE 0.2.205-beta: trim handles use snapshot model with trimDragSnapshotRef, getMusicLanePxPerSec, trimDragLeft/Right; pointermove has no getBoundingClientRect; commit in pointerup uses preview ref; tests/mixerTrimHandlesSource.test.mjs.
- 2026-12-07 batch 20261207-5 task 4 DONE 0.2.205-beta: fade handles use mixer-fade-handle classes, fadeDragSnapshotRef, fadeDrag from mixDrag.js, SVG ramp overlay anchored at block corners; clip-fade-handle removed; tests/mixerFadeDragSource.test.mjs, tests/mixerFadeHandlesSource.test.mjs.
- 2026-12-07 batch 20261207-5 task 5 DONE 0.2.205-beta: signedOffsetText guards NaN; mixer-head-wrap grid 1fr auto 1fr with music info centered and ellipsis; tests/mixerLabelHeadSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerRemoveMusicSource.test.mjs.
- 2026-12-07 batch 20261207-7 task 2 DONE 0.2.206-beta: mixerBarHiddenSource, mixerKeysSource and mixerLayoutFixSource read files via new URL('../src/<file>', import.meta.url) instead of a cwd-dependent resolve (see docs/test-baseline.md); tests-only; task 3 DONE 0.2.206-beta: flat Reader head row in Mixer mode (slot and Close direct children of .panel-head), portal renders only mixer-head-name and mixer-head-group, the music info centred absolute with a 1500px fallback; tests/mixerHeadSource.test.mjs. Head layout and centring unproven here.
- 2026-12-07 batch 20261207-7 tasks 4-5 DONE 0.2.206-beta: pure clipLayout/peakWindow in src/mixLayout.js (tests/mixLayout.test.mjs); the strip draws only the cropped peaks inside the block via peakWindow, musicBlock uses clipLayout with no trim-start term, buildMixPlan musicLength is the cropped channel length from getMixMusic(), and offsetBounds() serves the commit clamp, the drag readout clamp and trimDragLeft offsetMin/offsetMax (tests/mixerLayoutWiringSource.test.mjs). Picture/sound alignment, Loop and the export unproven here.
- 2026-12-07 batch 20261207-8 task 1 DONE (diagnosis only; no version bump) 0.2.206-beta: docs/mixer-fade-live-diagnosis.md names cause OTHER (lane pointermove lacks a drag-kind guard, MixerPanel.jsx:972; pxPerSec taken from the block at :714/:721); task 2 HALTED on OTHER per its step 0, tasks 3-5 NOT RUN. Drag feel and audible fades unproven here.
- 2026-12-07 batch 20261208-1 task 1 DONE 0.2.207-beta: lane move/up guard on drag kind 'block' (fade/trim already carried kind), fade up/cancel reset dragOffset, fade/trim pxPerSec from musicLaneRef lane width, touch-action none on block and fade handles; tests/mixerDragKindGuardSource.test.mjs. Drag feel and audible fades unproven here.
- 2026-12-07 batch 20261208-1 task 2 DONE 0.2.207-beta: pure snap helpers SNAP_PX, snapSeconds and snapClipOffset in src/mixSnap.js; tests/mixSnap.test.mjs; 2026-12-07 batch 20261208-1 task 3 DONE 0.2.207-beta: Ctrl snaps block-drag offset via snapClipOffset and trim edges via snapSeconds to the lane ends, mixer-snapping accent outline while active, no snap call in pointerup; tests/mixerSnapWiringSource.test.mjs. Snap feel unproven here.
- 2026-12-07 Mixer fades and sliders DONE 0.2.208-beta: MAX_FADE_SECONDS 600 replaces the 30 s fade clamp; fade windows are clip-relative in buildMixPlan/fadeValueAt and mixDown (fade-in at clip start, fade-out at clip end, loop ends at the mix end) with tests/mixerFadeKeepSource.test.mjs; Voice/Music sliders max 1.5 and 540px scoped to .mixer-track-controls with tests/mixerSliderSizeSource.test.mjs. Drag feel, ramp drawing, sound and slider size unproven here.
- 2026-12-08 batch 20261208-8 task 1 DONE 0.2.209-beta: docs/mixer-clip-parity.md records clip editor vs Mixer lanes, drawing, ruler, timer, playhead, zoom, fades and pixel/time conversions (baseline 1565 pass, 0 fail); drawing code was already identical, the clip ruler/fade-lane overlays explain the screenshot band.
- 2026-12-08 batch 20261208-8 task 2 DONE 0.2.209-beta: 140px lane boxes and clip ruler strip, one 2px coral (--mixer-coral #ff6f6f on .mixer-panel only) playhead across ruler and both lanes with ruler handle; tests/mixerParitySource.test.mjs. Look and colour unproven here.
- 2026-12-08 batch 20261208-8 task 3 DONE 0.2.209-beta: pure src/mixView.js rulerTicks/formatTickLabel and view-aware Mixer geometry (viewSec/pxPerSec/secToX/xToSec via setMixView, clipView units); tests/mixView.test.mjs, tests/mixerViewWiringSource.test.mjs. Nothing visual changes at the full view (unproven here).
- 2026-12-08 batch 20261208-8 task 4 DONE 0.2.209-beta: native wheel zoom around the pointer, drag pan (4px, click-to-seek kept), double-click show everything, zoom buttons in the voice row, playhead follow while playing; tests/mixerZoomSource.test.mjs. Zoom/pan feel unproven here.
- 2026-12-08 batch 20261208-8 task 5 DONE 0.2.209-beta: 22px fade strip above the music waveform, 12px ringed handles with 24px hit area, filled-triangle SVG ramps with 1px lines, live ms labels; tests/mixerFadeStripSource.test.mjs. Grab feel and ramp look unproven here.
