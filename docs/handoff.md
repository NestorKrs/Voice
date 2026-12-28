# Handoff

Date: 2026-12-28 | Version: 0.2.383-beta | Backup counter: 2

## What was done
- Audio library row: the add-to-mix plus button now sits at the left where the play button was, and the redundant play button is removed because clicking the row already toggles the preview. The row keeps its 32px height, 120x22 waveform, 48px duration column and 24px add button. The unused play/stop icon constants and the .lib-play CSS rules were removed with it.
- Earlier this session (0.2.382-beta): the preview engine now receives the VOICE lane gain; the video lane volume setter allows the slider maximum 1.5 (was clamped at 1) and the export uses the same ceiling; SFX drops resolve the target lane by lane rectangle instead of elementFromPoint, and the drop pre-check carries the target track.

## Change summary
- Version: 0.2.382-beta -> 0.2.383-beta (one PATCH bump).
- Files: src/AudioLibrary.jsx (plus moved to the row start, play button and unused icons removed), src/App.css (two .lib-play rules removed), tests/audioLibraryBarSource.test.mjs (play assertion replaced by an absence check, test renamed), tests/mixerBrowserPreviewSource.test.mjs (two assertions replaced by new-state assertions, test renamed).

## Verified here
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` passed.
- Final `npm test` after bookkeeping: 2703 pass, 0 fail, 11 suites (exit 0).
- Focused: `node --test tests/audioLibraryBarSource.test.mjs` 14/14 pass.
- Browser: the mixer and the audio library bar open; the library had no rows to measure (no files loaded), so the row position was not measured in the browser.

## Not verified here
- The row's plus position at a real library row (no rows in the browser harness). The change is DOM order plus CSS removal, and the focused source test pins the row size and the absence of the play rule.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner opens the audio library with files and confirms the plus is at the left and clicking a row plays; then ships from the P75.

## Files not yet committed
- package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
- src/AudioLibrary.jsx, src/App.css, tests/audioLibraryBarSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs