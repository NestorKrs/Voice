# Refactoring handoff

Version: 0.2.307-beta (2026-12-14). This file is the map for the next person. Every later refactor task updates it in place; a task that does not touch it is not finished.

## Goal

Cut re-renders and per-frame work without changing behaviour or looks, then move code into new modules one extraction per task, keeping the source-text tests green or retargeting one named test. Speed and cleanup are never mixed in one task. No big-bang rewrite. The owner runs the built app and tests live between batches.

## Rules

- A speed or behaviour change never ships with cleanup. One extraction per task, one reason per task.
- Extractions move code without changing it: same props, same order, same strings, same handlers.
- Every new helper is declared before use and used at least once; no dead exports.
- Behaviour and looks stay identical unless the task says otherwise.
- The owner tests live in the built app after every batch; source-tested is not live-tested.

## Done so far, per batch

- 20261213-5 (0.2.293-beta): Export SRT into the Mixer header, removed Size title, range label on the ruler, measured VIDEO strip, portrait video fill via src/videoSizing.js, fixed-height subtitles, one full-screen exit control, 11 lint warnings fixed. Source-tested; the owner's build and live run are the real check.
- 20261213-7 (0.2.296-beta): Mixer playback loop paints playhead, handle and timer through refs and commits position state at most every 250 ms; MixerVideo reads the engine position per frame and gates captions on cue change; wheel zoom and the music drag flush one update per frame and cancel on unmount; 7 new tests, 10 source-scan retargets. Source-tested; speed UNPROVEN in the sandbox.
- 20261213-8 (0.2.297-beta): Clip editor playhead and timer paint every frame through refs with the React position state at most every 250 ms (POSITION_COMMIT_MS); the canvas no longer redraws for the playhead; scrub, marker, fade, pan and wheel zoom apply one update per frame with the latest value and cancel the pending frame on unmount and audio change; pointer up flushes and commits the final value; the reader chunk rows are a memoized ChunkRow with primitive props and stable handlers. Source-tested; speed UNPROVEN in the sandbox.
- 20261213-9 (0.2.300-beta): E1+E2 done as pure moves. MixerPanel canvas drawing (voice/music/ruler/SFX) into src/mixerDraw.js (107 lines; drawVoiceLane/drawMusicLane/drawRuler/drawSfxLane); ClipEditor waveform drawing into src/clipDraw.js (147 lines; drawWaveform). Effects, deps and canvas sizing stay in the components. MixerPanel.jsx 4359 -> 4266 lines, ClipEditor.jsx 1753 -> 1624 lines. 2 new behaviour tests (tests/mixerDraw.test.mjs 13, tests/clipDraw.test.mjs 8) with a recording fake ctx; 7 source scans retargeted to the new files (clipEditorSource, mixerDrawFix, mixerLayoutWiringSource, mixerTimelineSource, mixerViewWiringSource, mixerReadabilitySource, mixerRemoveRepaintSource). AGENTS.md rule 3a makes updating this file permanent for move/split/speed tasks. Full npm test 2251 pass, 0 fail. Source-tested only; the owner's build and live visual check are the real check.
- 20261213-10 (0.2.302-beta): E3 playhead drag moved. src/mixerGestures.js (131 lines) exports createPlayheadDrag(deps) with the four handlers plus playheadTimeAt and seekEngineAt, bodies and names unchanged, no React/hooks/module state; MixerPanel.jsx 4267 -> 4190 lines. paintPlayhead and laneBox stay in the component and are passed in (the playback loop paints every frame; pan/range/seekAt share laneBox). New tests/mixerGestures.test.mjs (10 behaviour tests: guards, capture, coalescing, clamp ends in full and zoomed views, commit/resume, click vs drag, cancel, pending frame). tests/mixerPlayheadDragSource.test.mjs retargeted to the new file for the three handler slices with the same assertions, paint slice anchored on the next panel declaration. Full npm test 2261 pass, 0 fail. Source-tested only; .jsx and drag feel UNPROVEN here (no build, no browser).
- 20261213-11 (0.2.305-beta): E3 trim drag moved. Task 1 wrote docs/mixer-trim-map.md (73 lines). src/mixerGestures.js 131 -> 297 lines now also exports createTrimDrag(deps) with onTrimHandleDown/Move/Up/Cancel, bodies byte-identical to the panel originals (verified by slice diff), no React/hooks/module state; refs pass as objects, panel values (musicInfo, musicTrim, params, durationSec, fullMusicSeconds, offsetBounds, pxPerSec) and setters/helpers (setTrimPreview, setDragOffset, setSnapping, commitMusicClip, reloadMusicEngine) pass in deps, pure imports (pxToSec, trimDragLeft/Right, SNAP_PX/snapSeconds, clampTrim) live in the new file. MixerPanel.jsx 4203 -> 4058 lines; the double-click reset and all JSX stay. 13 new trim behaviour tests in tests/mixerGestures.test.mjs (23 total there: down guards/snapshot/capture, both handles and clamps incl. minimum length, Ctrl snap on/off both edges, zoomed view, idle/other-pointer moves, exactly one commit per release, unmoved release, cancel). 7 source scans retargeted to mixerGestures.js with the same assertions (mixerTrimHandlesSource, mixerDragKindGuardSource, mixerLayoutWiringSource, mixerFadeKeepSource, mixerSnapWiringSource, mixerHistorySource, mixerViewWiringSource). Full npm test 2278 pass, 0 fail. Source-tested only; .jsx and drag feel UNPROVEN here (no build, no browser).
- 20261213-12 (0.2.306-beta): hygiene and speed part 1. Task 1 wrote docs/app-progress-map.md (45 lines) mapping the five idle resets and every progress consumer. Task 2 (cleanup only) added resetSchedToIdle in src/App.jsx directly above handleProviderChange (the five inlined copies were byte-identical as statements; panelClass sits below every call site, so it could not anchor the helper); 5 call sites; 1 new source-scan test in tests/resetPathsSource.test.mjs; projectsUiSource retargeted. Task 3 (speed only) added src/progressStore.js (38 lines, createProgressStore: stable snapshot, per-field non-finite guard, idempotent unsubscribe) and tests/progressStore.test.mjs (122 lines, 7 behaviour + 2 source scans); App's engine onChange writes the store on every report and calls setPlayerState only when a field other than position changed or duration changed; PlayerSeekBar (seek bar and elapsed label) and ActiveChunkRow (active row progress only) subscribe through useSyncExternalStore; the arrow-key nudger reads the store snapshot. src/App.jsx 3098 -> 3172 lines. Source scans retargeted with the same assertions: chunkRowSource, mixerBarControlSource (seek slice and panel-transport assertion), projectsUiSource (nudge). Full npm test 2288 pass, 0 fail. Source-tested only; .jsx cannot be compiled here and the render-count gain is UNPROVEN (no build, no browser): the owner checks it with the React DevTools Profiler before and after.
- Earlier batches (0.2.2xx and below) are in CHANGELOG.md; none of them extracted a module.
- 20261213-13 (0.2.307-beta): E3 fade drag moved. Task 1 wrote docs/mixer-fade-map.md (69 lines). src/mixerGestures.js 297 -> 401 lines now also exports createFadeDrag(deps) with onFadeHandleDown/Move/Up/Cancel, bodies byte-identical to the panel originals (verified by slice diff), no React/hooks/module state; refs pass as objects, panel values (musicInfo, musicTrim, params, fullMusicSeconds, pxPerSec) and setters/helpers (setFadePreview, setDragOffset, setSnapping, commitMusicClip) pass in deps, pure imports (fadeDrag, pxToSec from mixDrag.js, trimmedSeconds from mixTrim.js) live in the new file. MixerPanel.jsx 4058 -> 3972 lines; the double-click fade reset and all JSX stay. 11 new fade behaviour tests in tests/mixerGestures.test.mjs (34 total there). 8 source scans retargeted to mixerGestures.js with the same assertions (mixerFadeDragSource, mixerFadeHandlesSource, mixerEffectsWiringSource, mixerDragKindGuardSource, mixerLayoutWiringSource musicBlock end anchor, mixerFadeKeepSource musicBlock end anchor, mixerSnapWiringSource, mixerHistorySource). Task 3 wrote docs/hygiene-audit.md (60 lines): no unimported exports in the audited modules, CHANGELOG 0.2.280..306 complete, one 8-line catch block duplicated 4x in App.jsx, codebase-map stale at 0.2.218, lint count UNPROVEN. Full npm test 2299 pass, 0 fail. Source-tested only; .jsx and drag feel UNPROVEN here (no build, no browser).

Only source-tested so far: every batch above. Nothing has been measured in a browser here (no build, no DOM, no React DOM).

## Speed items left, ranked

1. Lazy loading MixerPanel and ClipEditor (S3): both are static imports; the reader's first load pays their parse/exec. Expected saving: initial chunk size; the exact split is unproven. Risk: medium (Suspense fallback unless preloaded). Deferred: the app is local, so the cost is parse/exec, not network; measure with the build before/after.
2. Clip editor follow-when-zoomed: already rAF-driven and reads the live position; no further work.
3. Mixer SFX canvases redraw on every mixView change (one canvas per clip): a possible per-frame cost while playing, not measured. Low priority; needs a measurement first.

Nothing else in docs/refactor-plan.md S1-S5 is both unmoved and expensive.

## Extraction plan, in order

- E1. DONE (20261213-9, 0.2.300-beta): MixerPanel canvas drawing into src/mixerDraw.js (drawVoiceLane/drawMusicLane/drawRuler/drawSfxLane). Note the batch named the SFX helper drawSfxLane, not drawSfx.
- E2. DONE (20261213-9, 0.2.300-beta): ClipEditor waveform drawing into src/clipDraw.js (drawWaveform). Note the batch named clipDraw.js, not waveformDraw.js.
- E3. PARTLY DONE (20261213-10 playhead, 20261213-11 trim, 20261213-13 fade, 0.2.307-beta): the playhead, music trim and music fade drags are in src/mixerGestures.js. The music block drag is not moved; it stays in MixerPanel.jsx. Tests at risk: mixerPlayheadDragSource, the trim source scans and the fade source scans (all retargeted) and the mixerGestures behaviour tests. Risk: medium-high; one family per task. Third.
- E4. Extract the reader panel from App (last, after E1-E3). Moves TextReadView, the chunk list, find and their handlers. Tests at risk: 54 test files read App.jsx today (method below); every one that pins a moved declaration or string must be retargeted to the new module's name, never loosened. Risk: high (biggest file move). Fourth, only after the owner's live checks.

Each extraction keeps the current behaviour and its source tests green or retargets one named test.

## Source-text tests today

- 56 test files read src/App.jsx, 99 read src/MixerPanel.jsx and 20 read src/ClipEditor.jsx (grep -rl by file name in tests/, 2026-12-13 at 0.2.306-beta). src/mixerGestures.js is read by 9 test files, src/mixerDraw.js by 7, src/clipDraw.js by 2 and src/progressStore.js by 1. The batch-8 method (including helper-built paths) gave 54/96/20 at 0.2.297; the later +2/+3s are later test files, not these behaviour tests (they import the new modules, they do not read the .jsx sources).
- A move that removes a declaration or string those files name breaks them. A move that keeps the old name (re-export or alias) and changes only internals passes.
- How to retarget without weakening: copy the assertion, point it at the new module's export or the new file path, keep the same intent and the same strictness, and name the changed test in the report. Never shorten a slice to a prefix that could match the wrong effect, never delete a test, never drop an assertion.
- Slices that pin handler bodies by name (resetPathsSource, staleNotesSource, dropResetAndClearKeySource) break if a handler moves; move the handler and update those slices together, in the same task.
- Which can become behaviour tests of a pure module: mixTrim/mixArrange/mixSfxPlan/mixRange/mixSnap, clipCuts/clipFades, waveformPeaks and videoSizing already have behaviour tests. Moving their logic out and keeping the components thin would let their source tests shrink to wiring checks.

## Open audit leftovers

- studioTabs.js: the module exists and its tests import it, but the app must not import it (0.2.293 removed the import; two source tests pin that). Leftover: a dead app module kept for its pure tests; deleting it would break those tests, so it stays.
- Stale doc versions: docs/plan.md still describes the old Web Audio player and one model; docs/chunk-rows-plan.md is from 0.2.184 and its line numbers are historical; docs/refactor-plan.md was audited at 0.2.293. None is a source of truth; code and package.json are.

## How to run

The owner's voice script: its start and restart commands serve the production build, and the dev server is `npm run dev`. Build, lint and the full suite run through vship on the P75. This sandbox has no build, no browser and no node_modules.

## Next step

Owner live check, then music block drag as its own batch, then E4 last.

Every later refactor task updates this file: the done list, the plan position and any test counts that moved.