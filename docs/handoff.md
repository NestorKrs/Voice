# Handoff

Date: 2026-12-13. Version: 0.2.306-beta. Backup counter: 5 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13). BACKUP DUE.

## What was done

Batch 20261213-12 (hygiene and speed part 1), all 4 tasks DONE:

- Task 1 (read-only): docs/app-progress-map.md (45 lines) maps the five inlined idle resets (byte-identical statements) and every progress consumer. Proposal: resetSchedToIdle above handleProviderChange; store-subscribed seek bar, elapsed label and active row; the arrow-key nudger is the one non-display position reader.
- Task 2 (cleanup, DONE): resetSchedToIdle replaces the five inlined copies in src/App.jsx (handleProviderChange, handleSaveSettings, handleDropFile onload, the provider/voice/chunk-size effect, resetForNewText). 1 new source-scan test in tests/resetPathsSource.test.mjs; projectsUiSource reset assertion retargeted to the helper call.
- Task 3 (speed, DONE): src/progressStore.js (38 lines) holds {position, duration} with a stable snapshot. The engine onChange writes the store on every report and calls setPlayerState only when a non-position field or duration changed. PlayerSeekBar (seek input + elapsed bubble) and ActiveChunkRow (active row progress only) subscribe via useSyncExternalStore; inactive rows get no position; the arrow-key nudger reads the store snapshot. tests/progressStore.test.mjs (122 lines, 9 tests). Source scans retargeted: chunkRowSource, mixerBarControlSource (2), projectsUiSource (nudge). src/App.jsx 3098 -> 3172 lines.
- Task 4 (docs, DONE): docs/refactor-handoff.md updated (this batch done; App progress subscription and Duplicate reset block closed; E3 still playhead+trim done, fade drag and music drag left; next step below). docs/mixer-plan.md untouched.
- Bookkeeping: one PATCH bump 0.2.305-beta -> 0.2.306-beta, one CHANGELOG entry (one line per finished code task), counter 4 -> 5. docs/batch.md Status set to DONE at the end of the run.

## Verified here

- Baseline before Task 2: 2278 pass, 0 fail. After Task 2: 2279 pass, 0 fail. After Task 3: 2288 pass, 0 fail. Final full npm test after bookkeeping: 2288 pass, 0 fail (10 suites), tee'd to the review packet log. node --check clean on src/progressStore.js and every changed test file. App.jsx duplicate check shows only the known chunks/commit false positives. resetSchedToIdle defined once (App.jsx:705) with 5 calls (725, 1171, 1281, 1531, 2304); createProgressStore imported (App.jsx:19), created once in progressStoreRef (501), written in the engine onChange (1549), read by PlayerSeekBar (108), ActiveChunkRow (123) and the seek nudger (1099). The .jsx cannot be compiled here, so the owner's vship build is the real check; the render-count gain is UNPROVEN (no build, no browser).

## Owner must test live

1. The seek bar, elapsed time and the active row progress move smoothly while playing; no other row moves.
2. Stop, Previous, Next, click on a chunk row, Space and the arrow keys behave as before. Arrow nudges seek from the live position while playing and paused.
3. Seeking while paused shows the right time on the bar and label.
4. The highlight, the Requests counter and the scheduler are unchanged.
5. Changing provider, voice or text resets the bar to 0.
6. React DevTools Profiler: far fewer App commits per second while playing, before and after this batch. This is the proof of the speed change.
7. Console open with no errors.
8. Carried over from batch 20261213-11 (trim drag, still unproven live): trim from both ends at full view and zoomed; Ctrl snap at 0 and at the voice end, no snap without Ctrl; trim to the minimum stops there; one Undo restores one trim; fade handles, music block drag, playhead drag and double-click trim reset unchanged.

## Known bugs

- None known in code. Unproven until live: the whole Task 3 wiring in the built app (no build, no browser here) and the carried-over trim drag feel.
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model.
- Source counts in docs/refactor-handoff.md move with every new test file.

## Open decisions

None blocking. The E3 remainder (fade drag, then music block drag) is its own batch after the live check. E4 (extract reader panel, last) follows.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit. Live-check items 1-8 above, then commit (vship for code, vdocs for docs).
2. React DevTools Profiler before/after is the speed proof; if App still commits ~4/s while playing, the store wiring is not reaching the tick path.
3. Then the fade drag as its own batch, then E4 last.

## Files not yet committed

src/App.jsx, src/progressStore.js (new), tests/progressStore.test.mjs (new), tests/resetPathsSource.test.mjs, tests/projectsUiSource.test.mjs, tests/chunkRowSource.test.mjs, tests/mixerBarControlSource.test.mjs, docs/app-progress-map.md (new), docs/refactor-handoff.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md.

## Task log (latest)

- 2026-12-13 batch 20261213-12 (0.2.306-beta): Task 1 app-progress-map (45 lines), Task 2 resetSchedToIdle (5 sites, App.jsx 3098 -> 3172 with Task 3), Task 3 progressStore subscription, Task 4 handoffs; bookkeeping 0.2.306-beta/counter 5; full npm test 2288 pass, 0 fail. Live behaviour and render counts UNPROVEN (no build, no browser).
- 2026-12-13 batch 20261213-11 (0.2.305-beta): Task 1 trim map (docs/mixer-trim-map.md, 73 lines), Task 2 trim drag into src/mixerGestures.js createTrimDrag (MixerPanel 4203 -> 4058, 13 new behaviour tests, 7 source retargets), Task 3 handoffs; bookkeeping 0.2.305-beta/counter 4; full npm test 2278 pass, 0 fail. Live trim UNPROVEN (no build, no browser).
- 2026-12-13 batch 20261213-10 (0.2.302-beta): Task 1 map (docs/mixer-playhead-map.md, 80 lines), Task 2 playhead drag into src/mixerGestures.js (MixerPanel 4267 -> 4190, new test 10, source retarget), bookkeeping 0.2.302-beta/counter 1; full npm test 2261 pass, 0 fail.
