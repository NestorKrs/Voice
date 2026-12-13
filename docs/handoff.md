# Handoff

Version: 0.2.299-beta (2026-12-13). Backup counter: 4 in docs/backup-log.md (the log read 3; the previous handoff's 5 was stale). BACKUP DUE.

## State

- Batch 20261213-8 DONE (0.2.299-beta: the 0.2.297 batch, the review follow-up FIX, and the console-error fix): Task 1 the clip editor playhead and timer paint every animation frame through refs (playhead line + ruler handle, timer text) with the React position state committed at most every 250 ms (POSITION_COMMIT_MS); the waveform canvas no longer redraws for the playhead; loop, clip end, M-key cuts and the zoomed follow read the live player position; seek/play/pause/stop commit and paint at once. Task 2 scrub, marker, fade, pan and wheel zoom apply one update per animation frame with the latest value, cancel the pending frame on unmount and audio change, and pointer up flushes and commits the final value with one undo step. Task 3 the reader chunk rows are a memoized ChunkRow in src/chunkRow.jsx fed by primitive props and six stable handlers backed by a ref of latest closures; only the active row's progress changes. Task 4 docs/refactor-handoff.md (65 lines). Task 5 this handoff.
- 3 new tests: tests/clipEditorFrameQueueSource.test.mjs (1), tests/chunkRowSource.test.mjs (2). 3 existing source-scan assertions retargeted to the new wiring: tests/clipEditorSource.test.mjs (timer ref, fade/marker frame flush), tests/clipCutNavSource.test.mjs (live position in the bracket handler). Full npm test 2228 pass, 0 fail.
- Review follow-up FIX (0.2.298-beta): the dead component-level headX/headVisible declarations are gone from ClipEditor (the playhead is painted by refs); the component-level current is restored because the fade rows and the Zoom out button still read it; docs/refactor-handoff.md now states the source-test counting method and the 54/96/20 counts stand (a literal src/ grep gives 50/92/19 and misses nine helper-based readers).
- 0.2.296-beta state unchanged: the Mixer playback loop paints through refs and commits position at most 250 ms, MixerVideo reads the engine per frame, wheel/music drag flush per frame, 7 new tests, 10 source-scan retargets, 2225 pass at that point.
- Review follow-up FIX (0.2.295-beta) unchanged: .oxlintrc.json scopes no-undef to src; clearKeyOutcome (src/settingsStore.js) is the tested UI outcome and App.handleClearKey applies its keySet/notice.
- Earlier 0.2.293-beta state unchanged: batch 20261213-5 (Export SRT in the Mixer header, no Size title, range label on the ruler, measured VIDEO strip, portrait fill via src/videoSizing.js, fixed-height subtitles, one full screen icon, 11 lint warnings fixed, trim/fade drags untouched).

## Verified here

- Full npm test: 2230 pass, 0 fail in the final run. An intermediate plain run at 2227/3 showed three mismatches in files this task did not touch (mixerVideoMuteSource against the 21:25 MixerVideo clamp, shortcuts against the 21:25:52 App.jsx text-zoom-wheel token, studioTextDrawerSource against the same App.jsx wheel-scaling edit); those are gone in the final run after the concurrent edits. node --check: not run, no .js/.mjs file changed (all edits are .jsx/.css/.mjs tests, and the suite itself parses the new test files). The .jsx files cannot be compiled here, so the owner's vship build is the real check. The ClipEditor duplicate check was not run (it is an App.jsx check; no new component-level const was added to App.jsx beyond the six useCallback wrappers, each declared once). Speed/render-count reduction is UNPROVEN in the sandbox (no build, no browser, no React DOM).

## Owner must test live

1. Clip editor: play a clip and the whole audio; confirm the playhead line, the ruler handle and the timer move every frame with no per-frame re-render, stay in step after a loop jump, and land at once on play, pause, stop and a marker seek; confirm the canvas does not redraw for the playhead (markers, fades and the view still redraw when they change).
2. Clip editor drags: scrub the ruler, drag a marker, drag a fade handle, pan and wheel-zoom fast; confirm no movement is lost, one update per frame, and releasing commits the exact final position with one undo step. Switch audio while a drag is pending and confirm no stale frame is applied.
3. Reader: play with the chunk list visible; confirm only the active row's bar advances, the row click/Retry/Pause/Resume/Cancel/Download still behave, and the rows look the same as before.
4. Run npm run lint and paste the summary; fix any real hit (the new chunkRow.jsx and the six useCallback wrappers are new code; no new dependency).

## Known gaps / Unsure

- The retargeted source scans pin the new frame-flush and ref wiring; if the owner prefers the old direct-set shape, the exact assertions are named in the review packet.
- The frame queue is a single rAF with a pending map; if two gestures ever overlap (wheel while dragging a marker), both flush in the same frame in insertion order. Not observed.
- docs/refactor-handoff.md says 54/96/20 source-test readers; those counts move with every new test file.

## Open decisions

None blocking. Judgment calls: the playhead line is a new DOM element (the canvas line moved to it) so the playhead can move per frame without a canvas redraw; the chunk row keeps the old markup and only the props/handlers changed.

## Next steps

1. Run npm run lint and paste the summary; fix any real hit.
2. Run the live checks 1-4 above, paste any issue, then commit (vship with the batch line).
3. Run E1 from docs/refactor-handoff.md (MixerPanel canvas drawing into a new module), then live-check it.

## Files not yet committed

src/ClipEditor.jsx, src/chunkRow.jsx (new), src/App.jsx, src/App.css, tests/clipEditorSource.test.mjs, tests/clipCutNavSource.test.mjs, tests/clipEditorFrameQueueSource.test.mjs (new), tests/chunkRowSource.test.mjs (new), docs/refactor-handoff.md (new), docs/handoff.md, docs/batch.md, docs/backup-log.md, package.json, CHANGELOG.md.

## Task log (latest)

- 2026-12-13 batch 20261213-8 (0.2.297-beta): clip editor playhead/timer per-frame refs with a 250 ms state commit and canvas removed from the playhead path; live position for loop/clip end/M-key/follow; drag gestures coalesced one update per frame with flush-on-up and cancel on unmount/audio; memoized ChunkRow with primitive props and stable handlers; 3 new tests, 3 retargets, full npm test 2228/0; JSX not compiled, speed UNPROVEN, lint/live unverified here. Backup counter 1.
- 2026-12-13 batch 20261213-7 (0.2.296-beta): playback loop paints via refs and commits position state at most 250 ms; MixerVideo reads the engine per frame and gates the caption on cue change; wheel composes and flushes one view per frame; music drag flushes one preview per frame and up commits exactly; 7 new tests, 10 source-scan retargets, full npm test 2225/0; JSX/CSS not compiled, speed UNPROVEN, lint/live unverified here. Backup counter 1.
- 2026-12-13 console-error fix (0.2.299-beta): the video volume slider reached 1.5 while HTMLMediaElement caps at 1, so the console threw IndexSizeError; the mixer setter and MixerVideo clamp to [0, 1], and the reader/editor ctrl+wheel zoom moved from React onWheel to native non-passive listeners (preventDefault no longer logs the passive-listener warning). Same pass removes the dead component-level headX in ClipEditor (current stays: the fade rows and the Zoom out button read it at lines 1417-1421 and 1569). Full npm test 2230/0 after the edits; 3 existing source assertions retargeted (mixerVideoMuteSource clamp, studioTextDrawer scaling still 2, shortcuts token still resolves); JSX not compiled, live browser not run here. Backup counter 4, BACKUP DUE.
- 2026-12-13 review follow-up FIX (0.2.295-beta): .oxlintrc.json scoped to src via an override (globals preserved); clearKeyOutcome added and used by App.handleClearKey, with tests/clearKeyOutcome.test.mjs (3 behavior tests) and the drop/clearKey source test retargeted to the helper wiring; full npm test 2218/0; JSX/CSS not compiled; lint and live UI unverified here. Backup counter 5, BACKUP DUE.
- 2026-12-13 review follow-up FIX (0.2.298-beta): removed the dead component-level headX/headVisible declarations in ClipEditor (the playhead is painted by refs; the remaining headX names are locals in the pointer handlers) and restored the still-used component-level current that the fade rows and the Zoom out button read, so the file has no undefined reference; docs/refactor-handoff.md states the source-test counting method and keeps 54/96/20 (a literal src/ grep gives 50/92/19 and misses 9 helper-based readers); full npm test 2230/0 in the final run (the three 21:25 concurrent mismatches are gone); JSX not compiled, lint not installed here, live behavior unverified. Backup counter 4, BACKUP DUE.