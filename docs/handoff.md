# Handoff

Date: 2026-12-14. Version: 0.2.313-beta. Backup counter: 5 in docs/backup-log.md (re-read before the bump). Last backup v0.2.308-beta (2026-12-14).

## What was done

FIX of the batch 20261214-3 chunk-row breakage (0.2.312-beta):
- Restored the pre-move ChunkRow body in src/chunkRow.jsx: the post-move rewrite had dropped the row pointer cursor, the "HTTP <status>:" error prefix, the note/pause-note .err styling and the action row inside the chunk header. The file is the old 92-line ChunkRow plus ActiveChunkRow (103 lines); the body diff against the pre-batch copy is the import line and the added ActiveChunkRow only.
- Added three assertions to tests/chunkRowSource.test.mjs for the cursor, HTTP prefix and note styling (80 lines).
- Checked the other batch moves: src/DisplayControls.jsx (51 lines) and src/PlayerSeekBar.jsx (21 lines) are byte-identical to their pre-batch App.jsx blocks except the import/export keyword; MixerPanel.jsx was not edited by batch 20261214-3 and has no chunk-row dependency; its source and the full suite are clean.

Batch 20261214-4 (0.2.313-beta), refactoring part 9: pure moves out of App.jsx:
- Chunk list → src/ChunkList.jsx (new 91 lines); the chunk-list block and its loop move byte-identical; the render condition stays in App.jsx; App.jsx 2906 -> 2839.
- Player bar → src/PlayerBar.jsx (new 40 lines); the fullscreen Play button stays in App.jsx; the volume control stays declared in App.jsx and is passed in.
- Drawer → the drawer block is 217 lines (App.jsx 2610-2826) and reads ~60 App.jsx values (over 30), so it fails the ≤30-values test; only the Projects card moved → src/ProjectsCard.jsx (new 70 lines, 18 props, ≤30 so it qualifies); the drawer stays always mounted.
- tests/refactorMoves.test.mjs new (34 lines) with one move test per chunk list, player bar and Projects card; mixerBarHiddenSource, projectsUiSource, libraryLayoutSource, mixerFullWidthSource, mixerFullscreenSource, clipEditorSource and mixerBarControlSource retargeted to the new modules; full npm test 2305 pass, 0 fail.

Batch 20261214-1 (0.2.309-beta): Task 1 docs/codebase-map.md rebuilt (132 lines, 112 modules, no MISSING); Task 2 docs/reader-panel-map.md (100 lines, TextReadView named first); Task 3 TextReadView moved (new 140, App.jsx 3167 -> 3030, body diff only the export keyword, 2 retargets + 1 move test); Task 4 handoffs, bookkeeping 0.2.308 -> 0.2.309, counter 0 -> 1, full npm test 2300 pass, 0 fail.

Batch 20261214-2 (0.2.310-beta): Task 1 docs/reader-step2-map.md (89 lines, ShortcutsPanel picked); Task 2 ShortcutsPanel moved (new 44 lines): App.jsx 3030 -> 2987 (42-line block plus one blank separator removed, one import replaced, groupsFor moved with the component); 1 source scan retargeted (shortcutsPanelSource.test.mjs: the groupsFor import assertion now reads the new file) and 1 new move test appended. Task 3 refreshed docs/codebase-map.md (134 lines, 114 modules, no MISSING, block ranges at 0.2.309). Task 4 updated this file and docs/handoff.md. Bookkeeping 0.2.309 -> 0.2.310, counter 1 -> 2, full npm test 2301 pass, 0 fail.

Batch 20261214-3 (0.2.311-beta): JSX lint guard in .oxlintrc.json (react plugin + react/jsx-no-undef as error; no lint run possible here; enabling the plugin may surface new warnings). Task 2 moved FontWeightControl, LeadingControl and TextToggle into src/DisplayControls.jsx (new 51 lines): App.jsx 2987 -> 2938, body diff only the export keyword (verified by diff), clipEditorSource.test.mjs reads the new file and progressStore.test.mjs slices ActiveChunkRow to the next constant, same assertions. Task 3 moved ChunkRow and ActiveChunkRow into src/chunkRow.jsx (new 139 lines): body byte-identical, memo and progress subscription preserved; App.jsx imports from chunkRow.jsx; chunkRowSource.test.mjs and progressStore.test.mjs retargeted with same assertions. Task 4 moved PlayerSeekBar into src/PlayerSeekBar.jsx (new 43 lines): formatClock helper moved with it, memo + useSyncExternalStore preserved; App.jsx imports from PlayerSeekBar.jsx; progressStore.test.mjs retargeted. Task 5 wrote docs/refactor-step4-map.md (read-only map of remaining blocks in App.jsx, MixerPanel.jsx, ClipEditor.jsx with line ranges, state/refs/handlers, tests, risk, and next five extractions ranked). Task 6 updated this file and docs/handoff.md. Full npm test 2301 pass, 0 fail. Source-tested only; .jsx and live behaviour UNPROVEN (no build, no browser).

## Verified here

- Full npm test after this batch: 2305 pass, 0 fail, 10 suites. node --check on changed tests ok; App.jsx duplicate check prints only the known pre-existing false positives (`chunks`).
- Wiring proof: ChunkList defined at src/ChunkList.jsx:1, imported and rendered at src/App.jsx; PlayerBar defined at src/PlayerBar.jsx:1, imported and rendered at src/App.jsx; ProjectsCard defined at src/ProjectsCard.jsx:1, imported and rendered at src/App.jsx. The .jsx cannot be compiled here and the runtime behavior cannot be proven here: the owner's vship build and live check are the real proof.

## Owner must test live

1. Chunk list: highlight and progress bar while playing, click a row to jump, Retry, Pause/Resume, chunk download (the moved block is byte-identical; the live check is still required — no build/browser here).
2. Player bar: Start Reading, play/pause, stop, previous, next, seek, speed, volume, the volume slider inside the clip editor, the bar driving the Mixer.
3. Drawer / Projects card: open and close, click outside to save, New project, Recall, Forget, Clear cache; every setting remains in the drawer (only the Projects card moved).
4. Mixer: the batch did not edit MixerPanel.jsx; live-check the mixer anyway (transport, seek-bar routing, block drag, SFX, fullscreen) because the owner reported mixer issues and no live browser exists here.

## Known bugs

- None known in code. Unproven until live: the moved chunk list, player bar and Projects card in the built app, and the mixer (no build, no browser here).
- docs/refactor-handoff.md still says chunkRow.jsx is 139 lines; the file is 103.
- docs/plan.md describes the old Web Audio player and one model; docs/chunk-rows-plan.md is historical (0.2.184). Neither is a source of truth.

## Open decisions

- None blocking. The chunk list/find extraction (E4) waits for the owner's live check of the restored rows and the mixer.

## Next steps

1. Owner runs the vship build/lint and live-checks items 1-4, then commits (vship for code/tests, vdocs for docs).
2. Then the E4 chunk list/find extraction from docs/reader-step2-map.md, after the live check.

## Files not yet committed

src/App.jsx (edited, 2839), src/ChunkList.jsx (new, 91), src/PlayerBar.jsx (new, 40), src/ProjectsCard.jsx (new, 70), tests/refactorMoves.test.mjs (new, 34), tests/chunkRowSource.test.mjs (retargeted, 81), tests/progressStore.test.mjs (retargeted, 125), tests/mixerBarHiddenSource.test.mjs (retargeted, 35), tests/projectsUiSource.test.mjs (retargeted, 328), tests/libraryLayoutSource.test.mjs (retargeted, 152), tests/mixerFullWidthSource.test.mjs (retargeted, 62), tests/mixerFullscreenSource.test.mjs (retargeted, 51), tests/clipEditorSource.test.mjs (retargeted, 752), tests/mixerBarControlSource.test.mjs (retargeted, 80), package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/refactor-handoff.md, docs/batch.md.

## Task log (latest)

- 2026-12-14 FIX batch 20261214-3 (0.2.312-beta): restored the pre-move ChunkRow body in src/chunkRow.jsx (103 lines; the old 92-line body is byte-identical plus ActiveChunkRow), added 3 assertions in tests/chunkRowSource.test.mjs, full npm test 2302 pass/0 fail. Live behaviour UNPROVEN (no build, no browser).
- 2026-12-14 batch 20261214-4 (0.2.313-beta): Task 1 chunk list → src/ChunkList.jsx (new 91, App.jsx 2906 -> 2839); Task 2 player bar → src/PlayerBar.jsx (new 40); Task 3 Projects card → src/ProjectsCard.jsx (new 70; drawer block is 217 lines (App.jsx 2610-2826) and reads ~60 App.jsx values > 30 so only the Projects card, which takes 18 props ≤ 30 and qualifies, moved); tests/refactorMoves.test.mjs new with 3 move tests; 7 source scans retargeted; bookkeeping 0.2.312 -> 0.2.313, counter 4 -> 5; full npm test 2305 pass, 0 fail. Live behaviour UNPROVEN.
- 2026-12-14 batch 20261214-3 (0.2.311-beta): Task 1 .oxlintrc.json react plugin + jsx-no-undef error; Task 2 DisplayControls.jsx new (51), App.jsx 2987 -> 2938, 2 source scans retargeted; Task 3 chunkRow.jsx with ChunkRow/ActiveChunkRow, App.jsx imports from chunkRow.jsx, 2 source scans retargeted; Task 4 PlayerSeekBar.jsx with formatClock, App.jsx imports from PlayerSeekBar.jsx, 1 source scan retargeted; Task 5 docs/refactor-step4-map.md (100 lines); Task 6 handoffs; bookkeeping 0.2.310 -> 0.2.311, counter 2 -> 3; full npm test 2301 pass, 0 fail. A post-move rewrite of chunkRow.jsx was reverted in 0.2.312-beta. Live behaviour UNPROVEN.
- 2026-12-14 batch 20261214-2 (0.2.310-beta): Task 1 docs/reader-step2-map.md (89 lines), Task 2 ShortcutsPanel moved (new 44, App.jsx 3030 -> 2987, 1 retarget + 1 move test), Task 3 codebase map refreshed (134 lines, 114 modules, ranges 2987), Task 4 handoffs; bookkeeping 0.2.309 -> 0.2.310, counter 1 -> 2; full npm test 2301 pass, 0 fail. Live behaviour UNPROVEN.
- 2026-12-14 batch 20261214-1 (0.2.309-beta): Task 1 docs/codebase-map.md rebuilt (132 lines, 112 modules), Task 2 docs/reader-panel-map.md (100 lines), Task 3 TextReadView moved (new 140, App.jsx 3167 -> 3030, 2 retargets + 1 move test), Task 4 handoffs; bookkeeping 0.2.308 -> 0.2.309, counter 0 -> 1; full npm test 2300 pass, 0 fail. Live behaviour UNPROVEN.
