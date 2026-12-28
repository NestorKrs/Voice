# Handoff

Date: 2026-12-28 | Version: 0.2.386-beta | Backup counter: 1

## What was done
- Settings panel: the drawer background now matches the app background (--bg-app) instead of --bg-card, so it blends with the Mixer and Reader panels when open.
- Removed the mini-settings icon and the Close button from the settings panel head; the head now shows only the Settings title. Escape still closes the drawer.
- Increased spacing between settings rows (settings-body and settings-tab-panel gap 8px -> 14px, tabs margin 12px -> 14px).
- Setup tab: the API key (with its Save/Clear buttons) is grouped in one settings card, and the Tag library + Samples location URL + Save/Reset buttons are grouped in a second settings card, so buttons are contained and not cut at the sides.
- Review fix (Luna FIX verdict): raised the settings drawer z-index from 30 to 80 so it covers the Mixer audio-library overlay (z-index 70) when both are open, while staying below the shortcuts panel (z-index 110) and fullscreen controls (z-index 102). Verified in the browser at 1920x1080: with Mixer + audio library + settings open, the topmost element inside the drawer's overlap with the library is a settings element, not a library element.

## Change summary
- Version: 0.2.385-beta -> 0.2.386-beta (one PATCH bump, review fix).
- Files: src/App.jsx (settings head, setup tab cards), src/App.css (drawer background, drawer z-index 30->80, row spacing, settings-card), tests/settingsPanelContent.test.mjs (retargeted settings-card assertion), tests/clipEditorSource.test.mjs (retargeted removed close-editor-btn assertion), package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Verified here
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` passed.
- Full `npm test`: 2703 pass, 0 fail, 11 suites (exit 0), re-run after the z-index edit.
- Browser (1920x1080, built app, mocked speech, seeded dummy key): settings drawer covers the mixer audio library in their overlap; elementFromPoint at (1800, 980) returns a settings-body element, not a library element.

## Not verified here
- The owner's live app on the P75: open Mixer + audio library + Settings and confirm the drawer covers the library; open the Setup tab and confirm both cards contain their buttons.
- Viewports 1600x900 and 1366x768 for the z-index fix (measured at 1920x1080 only).
- No real speech or audio was used.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner closes the live FIX card (t_72e386f2) and reviews the re-review card for Luna; then ships with vship.

## Files not yet committed
- package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
- src/App.jsx, src/App.css, tests/settingsPanelContent.test.mjs, tests/clipEditorSource.test.mjs
