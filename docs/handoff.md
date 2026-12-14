# Handoff

Date: 2026-12-14. Version: 0.2.309-beta. Backup counter: 1 in docs/backup-log.md (re-read before the bump; it said 0 with a 0.2.308 backup row today, so the handoff's 7 was stale). Last backup v0.2.308-beta (2026-12-14).

## What was done

Batch 20261214-1 (refactoring part 6: rebuild the codebase map, map the reader panel, move TextReadView out of App.jsx), all 4 tasks DONE:

- Task 1 (docs only, DONE): docs/codebase-map.md rebuilt from the code at 0.2.308-beta (132 lines, 112 module lines for 112 src files, coverage loop prints no MISSING, block ranges stamped as of 0.2.308, wc -l 3167/3845/1624). No version bump, no npm test.
- Task 2 (read-only, DONE): docs/reader-panel-map.md created at 100 lines; ranks the extractions smallest first and names TextReadView as the first step (already module-level, closes over nothing from App(), 0 test files name it or slice across its body).
- Task 3 (move, DONE): src/TextReadView.jsx new at 140 lines with the component body byte-identical plus the three highlight constants and the renderHighlighted helper the body calls; App.jsx 3167 -> 3030 (one import added, the constants and both functions removed, one blank-line cleanup). Body diff: one line, the export keyword. Two source scans retargeted to the new file with the same assertions (mixerVolumeWheelSource.test.mjs, studioTextDrawerSource.test.mjs), one new move test (textReadViewMoveSource.test.mjs).
- Task 4 (docs, DONE): this file and docs/refactor-handoff.md updated; bookkeeping 0.2.308 -> 0.2.309, one CHANGELOG entry, counter 0 -> 1, docs/batch.md Status DONE.

## Verified here

- Baseline before Task 3: 2299 pass, 0 fail, 10 suites. After the move, retargets and the new test: 2300 pass, 0 fail, 10 suites. node --check clean on the three changed .mjs files. App.jsx duplicate check prints only the two known pre-existing false positives (chunks, commit). The .jsx cannot be compiled here and the moved component's runtime behaviour cannot be proven here: the owner's vship build and live check are the real proof.

## Owner must test live

1. TextReadView: while playing, the read-along highlight follows the voice in words and sentences mode; selecting text shows the speaker icon at the selection end and Ctrl+wheel zooms the reader between 60 and 200 percent (+/-, Ctrl+0); dropping a .txt/.md file still loads, resets the reader and keeps the text.
2. The shortcuts panel opens with ? or the top-bar button, lists the current view's groups and closes on Escape or an outside click; the Settings font-weight and leading sliders still commit on release and update the CSS variables.
3. Console open with no errors; React DevTools shows the same commit rate while playing as before the move.
4. Carried over from batch 20261213-14: drag the music block at full view and zoomed, both directions, the offset/trim readout follows, dragging left past the lane start crops instead of wrapping; Ctrl+ drag snaps to 0, no snap without Ctrl, one Undo restores one drag, double-click inside resets and outside shows full view; click inside the block seeks, outside does nothing, cancel commits nothing, a fast drag commits the pointer position; trim/fade/playhead/SFX/box-select unchanged; the unmount effect cancels a pending block-drag frame.
5. Carried over from batch 20261213-13: fade handles, trim drag, playhead drag and double-click reset unchanged; the build/lint run and any hits pasted by the owner.
6. Carried over from batch 20261213-12: the seek bar, elapsed time and active row progress move smoothly while playing with no other row moving; Stop, Previous, Next, chunk-row click, Space and arrow keys behave as before; seeking while paused shows the right time; provider/voice/text changes reset the bar to 0.
7. Carried over from batch 20261213-11: trim from both ends at full view and zoomed; Ctrl snap at 0 and at the voice end, no snap without Ctrl; trim to the minimum stops there; one Undo restores one trim.

## Known bugs

- None known in code. Unproven until live: the whole Task 3 wiring in the built app (no build, no browser here), and the carried-over drag/progress items above.
- docs/codebase-map.md is the 0.2.308 snapshot: it does not yet list src/TextReadView.jsx and its App.jsx block ranges say 3167 lines (now 3030). Refreshing it is a separate docs task; Task 1 is the only file allowed to edit it in this batch.
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model.

## Open decisions

None blocking. E4 continues with the next reader component from docs/reader-panel-map.md, after the owner's live check.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit. Live-check items 1-7 above, then commit (vship for code, vdocs for docs).
2. Then the next E4 step from docs/reader-panel-map.md, then a speed measurement task for the SFX canvases and lazy loading.

## Files not yet committed

src/TextReadView.jsx (new), src/App.jsx, tests/textReadViewMoveSource.test.mjs (new), tests/mixerVolumeWheelSource.test.mjs, tests/studioTextDrawerSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/refactor-handoff.md, docs/batch.md, docs/codebase-map.md, docs/reader-panel-map.md.

## Task log (latest)

- 2026-12-14 batch 20261214-1 (0.2.309-beta): Task 1 docs/codebase-map.md rebuilt (132 lines, 112 modules, no MISSING), Task 2 docs/reader-panel-map.md (100 lines, TextReadView named as the first step), Task 3 TextReadView moved (new 140, App.jsx 3167 -> 3030, 2 source scans retargeted, 1 new test, body diff only the export keyword), Task 4 handoffs; bookkeeping 0.2.308 -> 0.2.309, counter 0 -> 1; full npm test 2300 pass, 0 fail. Live behaviour UNPROVEN (no build, no browser).