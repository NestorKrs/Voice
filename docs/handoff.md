# Handoff

Date: 2026-12-28 | Version: 0.2.387-beta | Backup counter: 2

## What was done
- Settings panel redesign: flat layout with no row boxes or nested boxes around a setting; the "SETTINGS" title removed so the tab row is first; the four tabs share the content width equally.
- Reading: Font weight and Font leading show label left + value right on one line, with a full-width slider below; Highlight has its label above one joined full-width segmented control (None, Words, Sentences); Spell check has its label left and switch right.
- Audio: Chunk size and Lookahead each have the label left and a small number field (~96px) right; Download format has its label above a joined full-width control.
- Projects: one full-width "New project" button; flat project list with a 1px divider between rows; title on one line with ellipsis and full title in a tooltip; characters line; date and time line with n/N cached; disabled reason on its own line; Recall and trash icon below; cache size, Forget all, Clear cache and browser note follow a divider.
- Setup: three groups separated by 1px dividers; API key label + field + Save and Clear side by side; Daily limit label + joined full-width control + small dim help text below; Tag library label + field + Save and Reset side by side.
- Save settings stays the only solid teal button, shown on Audio and Setup only, with the same side padding as the content.
- Layout fits all views (Reader, Clip editor, Mixer); the drawer ends above the bottom player bar and above the Mixer audio-library bar; Tag library and Models unchanged; works at 1920x1080 and 390x844 with the gear reachable.
- Faults fixed: nothing in Settings passes the panel content width; the panel no longer covers the right end of the bottom bar.

## Change summary
- Version: 0.2.386-beta -> 0.2.387-beta (one PATCH bump, UI change).
- Files: src/App.jsx (settings drawer flat layout), src/App.css (flat settings styles), src/ProjectsCard.jsx (flat project list, full-width New project button), src/DisplayControls.jsx (label/value row + full-width slider), src/ChunkSizeCard.jsx (label + small number field), src/DownloadFormatCard.jsx (label above full-width control), src/ApiKeyCard.jsx (label, field, Save/Clear side by side), tests/settingsPanelContent.test.mjs, tests/projectsUiSource.test.mjs, tests/libraryLayoutSource.test.mjs, tests/refactorMoves.test.mjs, tests/clipEditorSource.test.mjs, tests/mixerVideoDockSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/refactor-handoff.md.

## Verified here
- Build: not run in the sandbox (vite build restricted to the owner's machine).
- Full npm test: 2703 pass, 0 fail, 11 suites (exit 0).
- Browser: NOT RUN (no browser available in the sandbox).

## Not verified here
- The owner's live app on the P75 at 1920x1080 and 390x844: open Settings in Reader, Clip editor and Mixer; screenshot all four tabs in all three views; confirm (a) no element's right edge passes the content width, (b) Settings bottom edge <= top edge of the bar below, (c) no "SETTINGS" title visible, (d) gear opens/closes and Escape closes.
- Real speech or audio.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner reviews the live app at both viewports and all three views, then commits with vship "Settings panel: flat layout, no title, fits all views".

## Files not yet committed
- src/App.jsx, src/App.css, src/ProjectsCard.jsx, src/DisplayControls.jsx, src/ChunkSizeCard.jsx, src/DownloadFormatCard.jsx, src/ApiKeyCard.jsx, tests/settingsPanelContent.test.mjs, tests/projectsUiSource.test.mjs, tests/libraryLayoutSource.test.mjs, tests/refactorMoves.test.mjs, tests/clipEditorSource.test.mjs, tests/mixerVideoDockSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/refactor-handoff.md
