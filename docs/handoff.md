# Handoff

Date: 2026-12-15. Version: 0.2.320-beta. Backup counter: 1 in docs/backup-log.md.

## What was done

Batch 20261214-5 (E4 step 3 quick version): two pure moves out of App.jsx, no behaviour or speed change, no cleanup, no bug fixing. The Download format card moved into src/DownloadFormatCard.jsx (30 lines); the status bar and event log moved into src/StatusBar.jsx (14 lines). App.jsx 2876 -> 2846. Both bodies are byte-identical to the old blocks (diff empty); the StatusBar module uses a fragment so its two siblings render as before. Task 1 wrote docs/reader-step3-map.md (65 lines) with the baseline and the eligibility ranking. Task 4 appended two move tests to tests/refactorMoves.test.mjs (58 lines) and node --check passed. Bookkeeping: 0.2.319 -> 0.2.320, one CHANGELOG entry with two "Move:" lines, backup counter 0 -> 1. The previous tag-library fix (library stops playback on open and open-and-reading) is still uncommitted and is included in the files below.

## Verified here

- Full npm test: 2319 pass, 0 fail, 10 suites (tee'd to /root/outbox/review/20261214-235416/npm-test.txt).
- New move tests: 2 pass, 0 fail (DownloadFormatCard and StatusBar export/import/render-once/no-hooks/absence in App.jsx).
- node --check: tests/refactorMoves.test.mjs ok. src/App.jsx and the two new .jsx files are .jsx and cannot be checked here; the owner's vship build is the real check.
- Diff proof: /tmp/blockA.txt against the new DownloadFormatCard body and /tmp/blockB.txt against the new StatusBar body both diff empty (BODY IDENTICAL).
- App.jsx duplicate check: only the known `const chunks` false positive.
- Wiring proof: each component is defined once in its new file, imported once in App.jsx and rendered once; every prop passed is read in the module; no hooks in either new file.

## Owner must test live

1. Download format card: click WAV and MP3, keyboard selection, hover titles, disabled reasons if shown; the Downloads still use the selected format.
2. Status bar/event log: click the status bar to toggle the event list, check the ready/selected line, keyboard, and that the list opens/closes without changing the text.
3. Chunk list (moved in 20261214-4): highlight, progress bar, click, Retry, Pause/Resume, download still behave.
4. Player bar (moved in 20261214-4): drag, time label, arrow-key seek still behave.
5. Projects card (moved in 20261214-4): still behave.
6. Requests counter never changes; Settings Save and click-away close still work.
7. Phone layout at 360px unchanged.
8. Rebuild/reload with the owner's vship build (the .jsx changes cannot be compiled here) and live-check items 1-7; expect 0 lint warnings.
9. Anything already broken before this batch is not a regression; note it separately.

## Known bugs

- None known in code. Unproven until live: the .jsx compile and the rebuilt app.
- Known breakage after 0.2.313: a few behaviours were reported broken after 0.2.313; not part of this refactor, to be fixed in a separate batch.

## Open decisions

- Next E4 step: the remaining Text panel pieces and the Reader panel shell (the chunk list rows and find were moved in 20261214-4).
- Lazy loading MixerPanel and ClipEditor (S3); measure before/after with the build.
- SFX canvas measurement before any speed work.
- The separate bug-fix batch for the behaviours reported broken after 0.2.313.
- Opening or having the library open intentionally stops playback; closing it does not resume (owner decision pending).

## Next steps

1. Owner runs lint and the vship build, live-checks items 1-8, then commits (vship for code/tests/config).
2. Backup due when the counter reaches 3 (it is 1 now).

## Files not yet committed

src/App.jsx (2846), src/DownloadFormatCard.jsx (30), src/StatusBar.jsx (14), tests/refactorMoves.test.mjs (58), tests/libraryOpenStopsPlayback.test.mjs (29), package.json (22), CHANGELOG.md (1353), docs/backup-log.md (110), docs/refactor-handoff.md (97), docs/reader-step3-map.md (65), docs/codebase-map.md (138), docs/handoff.md (this file), docs/batch.md (44).