# Refactoring handoff

Version: 0.2.299-beta (2026-12-13). This file is the map for the next person. Every later refactor task updates it in place; a task that does not touch it is not finished.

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
- Earlier batches (0.2.2xx and below) are in CHANGELOG.md; none of them extracted a module.

Only source-tested so far: every batch above. Nothing has been measured in a browser here (no build, no DOM, no React DOM).

## Speed items left, ranked

1. App progress subscription (S1 row 7): App re-renders about 4/s while playing because playerState changes on the engine's timeupdate. Move the progress consumers to a child subscribed to the engine (useSyncExternalStore or a small subscription) and keep playerState for the transport handlers. Expected gain: the largest single render count in the app. Risk: medium; the engine is a ref and the subscription must be idempotent. Deferred to the next speed task, not started.
2. Lazy loading MixerPanel and ClipEditor (S3): both are static imports; the reader's first load pays their parse/exec. Expected saving: initial chunk size; the exact split is unproven. Risk: medium (Suspense fallback unless preloaded). Deferred: the app is local, so the cost is parse/exec, not network; measure with the build before/after.
3. Clip editor follow-when-zoomed: already rAF-driven and reads the live position; no further work.
4. Mixer SFX canvases redraw on every mixView change (one canvas per clip): a possible per-frame cost while playing, not measured. Low priority; needs a measurement first.

Nothing else in docs/refactor-plan.md S1-S5 is both unmoved and expensive.

## Extraction plan, in order

- E1. MixerPanel canvas drawing into pure helpers (drawVoiceLane/drawMusicLane/drawRuler/drawSfx) in a new module; the effects keep calling them. Moves: the drawing bodies of the effects ending at the canvas effects. New file: src/mixerDraw.js. Tests at risk: a new pure test with a fake ctx; the existing mixer* source tests stay green if the JSX/effects stay put. Risk: low. First extraction.
- E2. ClipEditor waveform drawing into a pure drawWaveform helper, same shape. New file: src/waveformDraw.js. Tests at risk: the clip editor source tests that pin the draw effect's deps and the canvas call order. Risk: low. Second.
- E3. MixerPanel gesture hook (playhead drag first, then trim/fade), refs plus params for the state the handlers read. New file: src/mixerGestureHook.js (or a hook in the component file if the owner prefers). Tests at risk: mixerPlayheadDragSource/mixerFadeDragSource assertions plus behaviour tests for pure hit-testing helpers. Risk: medium-high; one family per task. Third.
- E4. Extract the reader panel from App (last, after E1-E3). Moves TextReadView, the chunk list, find and their handlers. Tests at risk: 54 test files read App.jsx today (method below); every one that pins a moved declaration or string must be retargeted to the new module's name, never loosened. Risk: high (biggest file move). Fourth, only after the owner's live checks.

Each extraction keeps the current behaviour and its source tests green or retargets one named test.

## Source-text tests today

- 54 test files read src/App.jsx, 96 read src/MixerPanel.jsx and 20 read src/ClipEditor.jsx. Count = test files whose text reads that source, including readers that build the path with a helper (`read('MixerPanel.jsx')` or `join(here, '..', 'src', 'ClipEditor.jsx')`); a literal `src/App.jsx` grep finds 50/92/19 and misses those nine (4 App, 4 MixerPanel, 1 ClipEditor). The two new files from this batch are included.
- A move that removes a declaration or string those files name breaks them. A move that keeps the old name (re-export or alias) and changes only internals passes.
- How to retarget without weakening: copy the assertion, point it at the new module's export or the new file path, keep the same intent and the same strictness, and name the changed test in the report. Never shorten a slice to a prefix that could match the wrong effect, never delete a test, never drop an assertion.
- Slices that pin handler bodies by name (resetPathsSource, staleNotesSource, dropResetAndClearKeySource) break if a handler moves; move the handler and update those slices together, in the same task.
- Which can become behaviour tests of a pure module: mixTrim/mixArrange/mixSfxPlan/mixRange/mixSnap, clipCuts/clipFades, waveformPeaks and videoSizing already have behaviour tests. Moving their logic out and keeping the components thin would let their source tests shrink to wiring checks.

## Open audit leftovers

- Duplicate reset block: the idle reset is inlined at several handlers (setSchedState({ state: 'idle', ... }) around App.jsx:705, 1151, 1261, 1511) and again in resetForNewText (App.jsx:2274). One shared helper would remove the drift; not started, it is a cleanup, not a speed task.
- studioTabs.js: the module exists and its tests import it, but the app must not import it (0.2.293 removed the import; two source tests pin that). Leftover: a dead app module kept for its pure tests; deleting it would break those tests, so it stays.
- Stale doc versions: docs/plan.md still describes the old Web Audio player and one model; docs/chunk-rows-plan.md is from 0.2.184 and its line numbers are historical; docs/refactor-plan.md was audited at 0.2.293. None is a source of truth; code and package.json are.

## How to run

The owner's voice script: its start and restart commands serve the production build, and the dev server is `npm run dev`. Build, lint and the full suite run through vship on the P75. This sandbox has no build, no browser and no node_modules.

## Next step

Run E1 (MixerPanel canvas drawing into src/mixerDraw.js) as one task, then live-check it in the built app, then E2.

Every later refactor task updates this file: the done list, the plan position and any test counts that moved.