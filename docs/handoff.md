# Handoff — Audio library shows one row

Date: 2026-12-21
Version: 0.2.360-beta (was 0.2.359-beta). Counter 3 — BACKUP DUE.
No scheduler, wiring, speech, player, mix engine, clip-play, cut/trim/fade/loop/duck/export or pointer/zoom logic touched.

## What was done
- src/App.css: .lib-list changed from max-height: min(240px, 34vh) to height: 32px with overflow-y: auto, so the open list is exactly one row high (32px including its separator), flush on the bar, with no empty space above or below the row.
- src/AudioLibrary.jsx: the open list is one row high and scrollable; one mouse-wheel notch moves exactly one file up/down through a non-passive preventDefault wheel listener on .lib-list only, with delta accumulation (wheelAccum.ref) so small trackpad deltas compose to one row per notch, clamped at the first and last file; ArrowDown/ArrowUp move the selection and scroll it into view (list.scrollTop = selectedIndex * ROW_HEIGHT); changing filter or sort reselects the first result; empty and permission messages render at auto height so they stay fully readable and may be taller than one row; one click still plays/stops; add buttons and drag unchanged. Sort option values name/newest/duration confirmed working against src/audioLibrary.js (untouched): Name -> a tiny.wav, Newest -> d long.wav, Duration -> a tiny.wav (ascending).
- tests/audioLibraryBarSource.test.mjs: retargeted the list height assertion to height: 32px; added assertions for the non-passive preventDefault wheel listener with clamps, arrow keys, filter/sort first result, and auto height for empty messages.
- tests/audioLibraryDockSource.test.mjs and tests/audioLibraryDrawerSource.test.mjs: retargeted the list height assertion to height: 32px.
- package.json 0.2.360-beta, CHANGELOG entry, backup-log Counter 3.

## Verified
- npm test: 2594 pass, 0 fail, 10 suites (raw output teed to /root/outbox/review/voice-0.2.360-audio-library-one-row/npm-test.txt).
- npx oxlint src: exit 0, no warnings or errors.
- Build to /tmp/dist-check clean (exit 0, no chunk-size warning).
- Browser harness at 1920x1080 with 4 injected files (raw output in packet.md / measure.cjs): list height exactly 32px, scrollHeight 128, clientHeight 32; wheel down moves one row per notch (scrollTop 0->32->64->96, rows b->c->d) then clamps at last; wheel up clamps at first (scrollTop 0, row a); centre element always a whole lib-row.

## Not verified — owner must test live
- Real OS folder pick and real file handles; real audio output including preview; real drag/drop onto lanes.
- Build and live app via the owner's vship on the P75 (final gate).

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner reviews the diff, runs vship ("<version>: <message>") which runs lint, build and tests, then commits.

## Files not yet committed
- src/AudioLibrary.jsx, src/App.css, tests/audioLibraryBarSource.test.mjs, tests/audioLibraryDockSource.test.mjs, tests/audioLibraryDrawerSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/lessons.md; review packet under /root/outbox/review/voice-0.2.360-audio-library-one-row/.
