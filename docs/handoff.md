# Handoff — 20261218-6 and follow-up

Status: 0.2.345-beta, 2444/0. Batch 20261218-6 was HALTED at task 5; the review blocker (the progress line above the write footer) is fixed in 0.2.345. Counter 1. Before-copies: /root/outbox/review/20261218-6/before. Review card for the batch: t_a99044f9 (Luna). This FIX card (t_a55e9318) is a FIX, so it has no review card.

## What shipped
- Task 1: docs/patch-diagnosis.md (94 lines), a-i with file:line, 8 Risks, Proposal. Nothing else touched, no npm test.
- Task 2: focus rings gone (one safety block in App.css, tap highlight off, moz-focus-inner reset); new eventLevel.js makes StatusBar show only the latest error while the log keeps every event with .event-error, and PlayerBar shows an error notice only; Script is the third switcher, the Text chevron renders only while the clip editor is open, the Text head right cluster is one .text-head-right div, the Clip Editor subtitle reads "Script". 12 assertions retargeted across 8 test files.
- Task 3: tagsFor sorts case-insensitively with localeCompare(base); one-flex-line rows (name then Insert, gap 10, padding 6px 10px); voice select capped at 104px; .slash-tabs.library-tabs nowrap compact; drawer 320px in both orders. New tests/libraryOrderCompact.test.mjs; three retarget files.
- Task 4: Stop generation button in the write footer (title/aria-label "Stop generation", disabled unless generating/running) calls cancelScheduler and logs "Generation stopped"; state 'cancelled'. Two invariants retargeted (cancelScheduler 4->5, logEvent 133->134).
- Task 5: the progress line above the write footer is fixed in 0.2.345 (ChunkBusy "Generating part N..." with Stop, directly above ChunkFailure; the footer Stop reuses one handler; the scheduler returns the in-flight chunk to queued on abort so the line clears). The batch's chip sweep (the old generating border pulse) is still open; the progress line was the review blocker.
- Follow-up: .find-btn is 18x18 (same as the search icon); the Tag library search opens from the same 18px search icon and uses the .find-input styling with no arrows; the library drawer is 336px (about 5% wider than 320px) so category words no longer cut. Three test files retargeted from 320px to 336px.
- 0.2.344-beta: added the missing searchOpen state in LibraryPanel (the app crashed with ReferenceError without it); drawer and library-search measurement evidence added to the follow-up packet.

## Version / bookkeeping
- Before 0.2.344-beta, after 0.2.345-beta (PATCH +1, this FIX). The handoff said 0.2.343 while package.json/CHANGELOG/backup-log had 0.2.344 from the searchOpen fix; the handoff is now aligned to 0.2.345.
- CHANGELOG.md has the 0.2.345-beta section. Counter 1 in docs/backup-log.md.

## Next steps for 20261218-7
1. Merge Mixer and the clip editor into one editing view with one timeline, and drop the Reader panel concept.
2. Canvas colours from CSS variables.
3. Palette tuning.
4. One signature motion piece.

## Known bugs / open
- The batch's chip sweep is still the old .chunk-seg.generating pulse; the indeterminate top sweep and the pulse removal are not done.
- In the browser, after the generation Stop the progress line and footer Stop clear, but the strip chip still reads "playing" because the player stays on part 1; the scheduler chunk itself is "queued" (new tests/generationStop.test.mjs). A player-pause-on-cancel change would be needed for the chip to read queued.
- 0.2.344-beta: added the missing searchOpen state in LibraryPanel (the app crashed with ReferenceError without it); drawer and library-search measurement evidence added to the follow-up packet.
- Build passes and the progress line was checked in a headless browser with mocked speech; lint is the owner's vship gate. The 18px arrows are source-only (the Find panel is disabled while the text is empty); the 336px drawer and the 279x32 library search are browser-measured at 1920x1080/1600x900/1366x768.