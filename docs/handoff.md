# Handoff

Date: 2026-12-28 | Version: 0.2.384-beta | Backup counter: 3

## What was done
- Mixer panel: the grip is not draggable or keyboard-movable while the Mixer is open. It is not draggable, not in the tab order, marked aria-disabled, and reads "Not draggable" / "Mixer panel is not draggable". The Reader grip outside the Mixer keeps its drag, drop and Alt+Arrow move. The test that pinned the Mixer grip as draggable was rewritten to the guarded shape.
- Audio library row: the add-to-mix plus button now sits at the left where the play button was, and the redundant play button is removed because clicking the row already toggles the preview. The row keeps its 32px height, 120x22 waveform, 48px duration column and 24px add button. The unused play/stop icon constants and the .lib-play CSS rules were removed with it.
- Earlier this session (0.2.382-beta): the preview engine now receives the VOICE lane gain; the video lane volume setter allows the slider maximum 1.5 (was clamped at 1) and the export uses the same ceiling; SFX drops resolve the target lane by lane rectangle instead of elementFromPoint, and the drop pre-check carries the target track.

## Change summary
- Version: 0.2.383-beta -> 0.2.384-beta (one PATCH bump).
- Files: src/App.jsx (grip props guarded by mixerOpen), tests/mixerGripSource.test.mjs (rewritten to the guarded shape), package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Verified here
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` passed.
- Full `npm test` before bookkeeping: 2703 pass, 0 fail, 11 suites (exit 0); the post-bookkeeping run is the final evidence in the report.
- Focused: `node --test tests/mixerGripSource.test.mjs` 1/1 pass.
- Browser (1920x1080, built app, no speech): Reader grip draggable=true, tabindex=0, role=button, title "Move panel", aria-label "Move the Reader panel"; Alt+ArrowLeft moved the order to ["reader","text"]. Mixer grip draggable=false, tabindex=-1, role=null, aria-disabled="true", title "Not draggable", aria-label "Mixer panel is not draggable"; Alt+ArrowLeft and a drag/drop sequence left the order at ["reader","text"].

## Not verified here
- The owner's live app on the P75: open the Mixer and confirm the grip does not drag or move the panel, then open the Reader and confirm the grip still drags and Alt+Arrow moves it. The owner's vship lint/build is the final gate.
- No real speech or audio was used; the browser check used the built app with no provider call.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner opens the Mixer, confirms the grip does nothing, opens the Reader and confirms the grip still works; then ships from the P75 with vship.

## Files not yet committed
- package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
- src/App.jsx, tests/mixerGripSource.test.mjs
- src/AudioLibrary.jsx, src/App.css, tests/audioLibraryBarSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs (from the previous 0.2.383 task; still uncommitted per the prior handoff)