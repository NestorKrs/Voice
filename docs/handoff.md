# Handoff

Date: 2026-12-14. Version: 0.2.313-beta. Backup counter: 0 in docs/backup-log.md (reset by backup v0.2.313-beta).

## What was done

Batch 20261214-4 (0.2.313-beta), refactoring part 9: pure moves out of App.jsx:
- Chunk list → src/ChunkList.jsx (new 91 lines); chunk-list block + loop moved byte-identical; render condition stays in App.jsx; App.jsx 2906 -> 2839.
- Player bar → src/PlayerBar.jsx (new 40 lines); fullscreen Play button stays in App.jsx; volume control stays declared in App.jsx and is passed in.
- Drawer → block is 217 lines, ~60 App.jsx values (>30), so only the Projects card moved → src/ProjectsCard.jsx (new 70 lines, 18 props ≤ 30); drawer stays always mounted.
- tests/refactorMoves.test.mjs new with 3 move tests; mixerBarHiddenSource, projectsUiSource, libraryLayoutSource, mixerFullWidthSource, mixerFullscreenSource, clipEditorSource, mixerBarControlSource retargeted; full npm test 2305 pass, 0 fail.

Backup (0.2.313-beta): counter reset 5 -> 0.

## Verified here

- Full npm test: 2305 pass, 0 fail, 10 suites.

## Owner must test live

1. Chunk list: highlight and progress bar while playing, click a row to jump, Retry, Pause/Resume, chunk download.
2. Player bar: Start Reading, play/pause, stop, previous, next, seek, speed, volume, the volume slider inside the clip editor, the bar driving the Mixer.
3. Drawer / Projects card: open and close, click outside to save, New project, Recall, Forget, Clear cache; every setting remains in the drawer (only the Projects card moved).
4. Mixer: no code changed; live-check transport, seek-bar routing, block drag, SFX, fullscreen anyway (no build/browser here).

## Known bugs

- None known in code. Unproven until live: moved chunk list, player bar and Projects card in the built app, and the mixer.
- docs/refactor-handoff.md still says chunkRow.jsx is 139 lines; the file is 103.
- docs/plan.md describes the old Web Audio player and one model; not a source of truth.

## Open decisions

- None blocking. Next E4 chunk list/find extraction waits for the owner's live check.

## Next steps

1. Owner runs the vship build/lint and live-checks items 1-4, then commits (vship for code/tests, vdocs for docs).
2. Then the E4 chunk list/find extraction from docs/reader-step2-map.md, after the live check.

## Files not yet committed

src/App.jsx (2839), src/ChunkList.jsx (91, new), src/PlayerBar.jsx (40, new), src/ProjectsCard.jsx (70, new), tests/refactorMoves.test.mjs (34, new), tests/chunkRowSource.test.mjs (81), tests/progressStore.test.mjs (125), tests/mixerBarHiddenSource.test.mjs (35), tests/projectsUiSource.test.mjs (338), tests/libraryLayoutSource.test.mjs (152), tests/mixerFullWidthSource.test.mjs (62), tests/mixerFullscreenSource.test.mjs (51), tests/clipEditorSource.test.mjs (752), tests/mixerBarControlSource.test.mjs (80), package.json, CHANGELOG.md, docs/backup-log.md (counter reset 5->0), docs/handoff.md, docs/refactor-handoff.md (86), docs/batch.md (Status: DONE).
