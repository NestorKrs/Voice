# Handoff

Date: 2026-12-15. Version: 0.2.319-beta. Backup counter: 4 in docs/backup-log.md.

## What was done

Fixed the tag library being unusable while the text was playing or paused. Opening the library stops playback, and the library now stops the player whenever it is open and the text is playing or paused, so Insert is enabled even if the library was already open before playback started or while paused. Start Reading closes the library first. Rows, samples and the insert path are unchanged.
- src/App.jsx: the library button stops on open; an effect stops the player while the library is open and reading; handleStart closes the library first.
- tests/libraryOpenStopsPlayback.test.mjs: source scans for the open stop, the Start close, and the open-and-reading effect.

## Verified here

- Full npm test: 2317 pass, 0 fail, 10 suites (tee'd to /root/outbox/review/20261214-231819/npm-test-2.txt).
- Focused new test: 3 pass, 0 fail.
- node --check: tests/libraryOpenStopsPlayback.test.mjs ok. src/App.jsx is .jsx and cannot be checked here; the owner's vship build is the real check.
- App.jsx duplicate check: only the known `const chunks` false positive.
- Self-review of card t_799757be per owner direction; the fix was re-checked against the owner's report that the library was still gray.

## Owner must test live

1. Open the tag library while the text is playing or paused: playback stops, the Text panel returns to the editor, and every Insert button is enabled. Insert a tag and confirm it lands at the caret.
2. With the library already open, start or pause the text: playback stops and Insert enables (this was the gap in 0.2.318).
3. Press Start Reading with the library open: the library closes and playback starts.
4. Open the library while stopped: playback does not restart or reset; inserts work as before.
5. Rebuild/reload the app with the owner's vship build (the 0.2.319 edits cannot be compiled here) and live-check items 1-4; expect 0 lint warnings.

## Known bugs

- None known in code. Unproven until live: the .jsx compile and the stop-on-open/open-and-reading position reset (Stop keeps the chunk and returns the editor to that chunk at position 0, the existing Stop behavior) and the rebuilt app.

## Open decisions

- Opening or having the library open intentionally stops playback so the panel is editable; closing it does not resume. If the owner wants to listen while the library stays open, that needs a separate decision.

## Next steps

1. Owner runs lint and the vship build, live-checks items 1-5, then commits (vship for code/tests/config).
2. Backup due when the counter reaches 3 (it is 4 now).

## Files not yet committed

src/App.jsx (2876), tests/libraryOpenStopsPlayback.test.mjs (29), package.json (22), CHANGELOG.md (1349), docs/backup-log.md (110), docs/handoff.md (this file, 41).