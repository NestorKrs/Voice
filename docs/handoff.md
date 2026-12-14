# Handoff

Date: 2026-12-14. Version: 0.2.310-beta. Backup counter: 2 in docs/backup-log.md (re-read before the bump). Last backup v0.2.308-beta (2026-12-14).

## What was done

Batch 20261214-1 (refactoring part 6: rebuild the codebase map, map the reader panel, move TextReadView out of App.jsx), all 4 tasks DONE:

- Task 1 (docs only, DONE): docs/codebase-map.md rebuilt from the code at 0.2.308-beta (132 lines, 112 module lines for 112 src files, coverage loop prints no MISSING, block ranges stamped as of 0.2.308, wc -l 3167/3845/1624). No version bump, no npm test.
- Task 2 (read-only, DONE): docs/reader-panel-map.md created at 100 lines; ranks the extractions smallest first and names TextReadView as the first step (already module-level, closes over nothing from App(), 0 test files name it or slice across its body).
- Task 3 (move, DONE): src/TextReadView.jsx new at 140 lines with the component body byte-identical plus the three highlight constants and the renderHighlighted helper the body calls; App.jsx 3167 -> 3030 (one import added, the constants and both functions removed, one blank-line cleanup). Body diff: one line, the export keyword. Two source scans retargeted to the new file with the same assertions (mixerVolumeWheelSource.test.mjs, studioTextDrawerSource.test.mjs), one new move test (textReadViewMoveSource.test.mjs).
- Task 4 (docs, DONE): this file and docs/refactor-handoff.md updated; bookkeeping 0.2.308 -> 0.2.309, one CHANGELOG entry, counter 0 -> 1, docs/batch.md Status DONE.

Batch 20261214-2 (refactoring part 7: E4 step 2, move ShortcutsPanel out of App.jsx, refresh the codebase map), all 4 tasks DONE:

- Task 1 (read-only, DONE): docs/reader-step2-map.md created at 89 lines; re-ranked the remaining components and picked ShortcutsPanel (41 lines, no App() closure, no hooks, 1 test file, 1 assertion to retarget, size under 150).
- Task 2 (move, DONE): src/ShortcutsPanel.jsx new at 44 lines; App.jsx 3030 -> 2987 (42-line block plus one blank separator removed, one import replaced, groupsFor moved with the component); body diff only the export keyword; 1 source scan retargeted (shortcutsPanelSource.test.mjs: the groupsFor import assertion now reads the new file) and 1 new move test appended.
- Task 3 (docs, DONE): docs/codebase-map.md refreshed at 134 lines, 114 modules, coverage loop prints no MISSING, block ranges stamped as of 0.2.309, App.jsx 2987. No version bump, no npm test.
- Task 4 (docs, DONE): this file and docs/refactor-handoff.md updated; bookkeeping 0.2.309 -> 0.2.310, one CHANGELOG entry, counter 1 -> 2, docs/batch.md Status DONE.

## Verified here

- Baseline before Task 2: 2300 pass, 0 fail, 10 suites. After the move, the retarget and the new test: 2301 pass, 0 fail, 10 suites. node --check clean on the changed test file. App.jsx duplicate check prints only the two known pre-existing false positives (chunks, commit). The .jsx cannot be compiled here and the moved panel's runtime behaviour cannot be proven here: the owner's vship build and live check are the real proof.

## Owner must test live

1. ShortcutsPanel (moved this batch): opens with ? or the top-bar button, lists the current view's groups (general/editor/mixer/text) with the "now" marker on the active view, closes on Escape, an outside click or the close button; the Settings font-weight and leading sliders still commit on release and update the CSS variables.
2. TextReadView (moved 20261214-1): while playing, the read-along highlight follows the voice in words and sentences mode; selecting text shows the speaker icon at the selection end and Ctrl+wheel zooms the reader between 60 and 200 percent (+/-, Ctrl+0); dropping a .txt/.md file still loads, resets the reader and keeps the text.
3. Console open with no errors; React DevTools shows the same commit rate while playing as before the move.
4. The chunk rows are untouched by this move: their status badges, the progress bar on the playing row, click to jump, retry, pause/resume/cancel icons and the download icon still work.
5. Carried over from batch 20261213-14: drag the music block at full view and zoomed, both directions, the offset/trim readout follows, dragging left past the lane start crops instead of wrapping; Ctrl+ drag snaps to 0, no snap without Ctrl, one Undo restores one drag, double-click inside resets and outside shows full view; click inside the block seeks, outside does nothing, cancel commits nothing, a fast drag commits the pointer position; trim/fade/playhead/SFX/box-select unchanged; the unmount effect cancels a pending block-drag frame.
6. Carried over from batch 20261213-13: fade handles, trim drag, playhead drag and double-click reset unchanged; the build/lint run and any hits pasted by the owner.
7. Carried over from batch 20261213-12: the seek bar, elapsed time and active row progress move smoothly while playing with no other row moving; Stop, Previous, Next, chunk-row click, Space and arrow keys behave as before; seeking while paused shows the right time; provider/voice/text changes reset the bar to 0.
8. Carried over from batch 20261213-11: trim from both ends at full view and zoomed; Ctrl snap at 0 and at the voice end, no snap without Ctrl; trim to the minimum stops there; one Undo restores one trim.

## Known bugs

- None known in code. Unproven until live: the whole Task 2 wiring in the built app (no build, no browser here), and the carried-over drag/progress items above.
- docs/codebase-map.md is refreshed at 0.2.309 (134 lines, 114 modules, coverage loop no MISSING, App.jsx block ranges at 2987); the bookkeeping bump to 0.2.310 came after the map was built, so the map stamp is one behind package.json.
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model.

## Open decisions

None blocking. E4 continues with the next reader component from docs/reader-step2-map.md (the FontWeightControl/LeadingControl/TextToggle trio), after the owner's live check.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit. Live-check items 1-8 above, then commit (vship for code, vdocs for docs).
2. Then the next E4 step from docs/reader-step2-map.md, then a speed measurement task for the SFX canvases and lazy loading.

## Files not yet committed

src/TextReadView.jsx (new), src/ShortcutsPanel.jsx (new), src/App.jsx, tests/textReadViewMoveSource.test.mjs (new), tests/shortcutsPanelSource.test.mjs (edited), tests/mixerVolumeWheelSource.test.mjs, tests/studioTextDrawerSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/refactor-handoff.md, docs/batch.md, docs/codebase-map.md, docs/reader-panel-map.md, docs/reader-step2-map.md (new).

## Task log (latest)

- 2026-12-14 batch 20261214-1 (0.2.309-beta): Task 1 docs/codebase-map.md rebuilt (132 lines, 112 modules, no MISSING), Task 2 docs/reader-panel-map.md (100 lines, TextReadView named as the first step), Task 3 TextReadView moved (new 140, App.jsx 3167 -> 3030, 2 source scans retargeted, 1 new test, body diff only the export keyword), Task 4 handoffs; bookkeeping 0.2.308 -> 0.2.309, counter 0 -> 1; full npm test 2300 pass, 0 fail. Live behaviour UNPROVEN (no build, no browser).
- 2026-12-14 batch 20261214-2 (0.2.310-beta): Task 1 docs/reader-step2-map.md (89 lines, ShortcutsPanel picked), Task 2 ShortcutsPanel moved (new 44, App.jsx 3030 -> 2987, body diff only the export keyword, 1 retarget + 1 new test), Task 3 codebase map refreshed (134 lines, 114 modules, no MISSING, block ranges 2987), Task 4 handoffs; bookkeeping 0.2.309 -> 0.2.310, counter 1 -> 2; full npm test 2301 pass, 0 fail. Live behaviour UNPROVEN (no build, no browser).