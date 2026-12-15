# Handoff

Date: 2026-12-15. Version: 0.2.323-beta (no bump: no move finished). Backup counter: 1 in docs/backup-log.md (no BACKUP DUE).

## What was done

20261215-3 (0.2.323-beta): E5 refactor, move pure module-level helpers out of App.jsx and MixerPanel.jsx into plain .js modules. All three moves SKIPPED by the fixed rule: App.jsx has 2 qualifying functions (plural, mixToMono), MixerPanel.jsx 2 (signedOffsetText, getSfxRowTop; decodeAudio sits after the component and fails rule a), ClipEditor.jsx 0. Fewer than 3 per file, so each move is SKIPPED. No code, package.json, CHANGELOG or counter change.
Task 1 DONE (docs/reader-step6-map.md, 82 lines). Task 2 SKIPPED (2 < 3). Task 3 SKIPPED (2 < 3). Task 4 SKIPPED (neither 2 nor 3). Task 5 DONE (this file, the map, the refactor handoff, the codebase map and the batch Status). Task 6 DONE (final check in the report).
Carried over from 20261215-2: the Text panel icon row moved to src/TextIconRow.jsx (0.2.323-beta); that is the last code change.

## Verified here

- Full npm test, final and unfiltered: 2326 pass, 0 fail, 10 suites, 0 skipped. The baseline before any edit was the same 2326/0/10.
- docs/reader-step6-map.md: 82 lines (cap 90).
- docs/refactor-handoff.md: header stamp 0.2.323-beta, line-gain and fresh-wc lines 3851/1624/2797, E5 SKIPPED bullet, stale 3844 recorded as history.
- docs/codebase-map.md: coverage loop prints no MISSING for any src file; MixerPanel 3851, 94 test files read it, ClipEditor 20.
- grep -rn "appHelpers\|mixerHelpers" src tests: exit 1, no output.
- node --check: NOT RUN (no .js/.mjs changed; .jsx/.css cannot be compiled here). App.jsx duplicate check: NOT RUN (no App.jsx edit).
- The .jsx build and the rebuilt app are unproven here; the owner's vship build is the real check.

## Owner must test live

1. Nothing visible should change (no code edited). Open the app, the Mixer and the clip editor once each and press play; the Requests counter must not change.
2. Run the owner's vship build and lint; expect 0 new warnings and no JSX undefined-name error (no helper moved, so no import can be missing).
3. Then the separate bug-fix batch for the behaviours reported broken after 0.2.313, which needs the owner's list of symptoms.

## Known bugs

- None known in code after this batch. Unproven until live: the build and the app (no build, no browser here).
- Known breakage after 0.2.313 is a separate batch: not diagnosed or fixed here.

## Open decisions

- None new. The E5 skip is a rule outcome, not a design choice; if the owner wants a move anyway, the fixed rule must change first.

## Next steps

1. Owner runs lint and the vship build, live-checks item 1, commits (vdocs for the docs).
2. Backup counter is 1; the owner's backup message resets it.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.
4. Then the separate bug-fix batch (needs the symptoms) and the speed measurement (needs a build and the browser).

## Files not yet committed

This batch (docs only): docs/reader-step6-map.md (new), docs/refactor-handoff.md, docs/codebase-map.md, docs/handoff.md (this file), docs/batch.md (Status line changed).
Carried over from 20261215-2: src/App.jsx (2797), tests/refactorMoves.test.mjs (94), docs/reader-step5-map.md (62), docs/refactor-handoff.md and docs/codebase-map.md (listed above), docs/batch.md (Status changed). No src, test or package file changed in this batch.