# Voice handoff

Date: 2026-11-29 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md and docs/directives-handoff.md.

## Version and git
- package.json: 0.2.127-beta. First CHANGELOG entry is 0.2.127-beta (matches). Every version from 0.2.94 to 0.2.127 has its own CHANGELOG entry; no gap (checked by script).
- CHANGELOG.md has exactly one `# Changelog` heading.
- Sandbox has no .git; on the P75 run `git -C ~/Work/Voice log --oneline -5` and `git status --short`.
- Backup counter in docs/backup-log.md is 1 (BACKUP DUE at 3 or more).

## What was done this session (0.2.94 → 0.2.127, all 2026-11-29)
- 0.2.94 → 0.2.106: spoken-text alignment, pauses wiring, editor-mode slide-out, shared speed/volume, highlight fixes (see CHANGELOG for each).
- 0.2.107-beta: Space toggles play/pause in the general layout through one shared handler; editor/typing/slash keep their own Space.
- 0.2.108 → 0.2.126: clip editor pass 1/2 (zoom row, close highlight, 3/4 width, fade handles, per-clip selection, header export buttons, shortcuts panel 2.75b, 19px teal timer, shared portalled transport).
- 0.2.127-beta (2.76a): clip editor UI tweaks — Download all removed, Download selected renamed Download clips; "Clip Editor" subtitle under the Reader title (floating centred title gone); Stop/Play swapped in the editor and the general controls, Play height matched to Stop in the editor only; equal-width name fields with the per-clip download icons in a fixed aligned column; B toggles the blade tool (hint + shortcuts updated) and right-click turns it off; a reordered row shows a faded teal rectangle and the drop target is tinted; Select all is the row dot; the Requests pill renamed "Requests:" with its border removed on desktop and mobile.

## Verified
- npm test: 839 pass, 0 fail (2026-11-29, 0.2.127-beta), 6.32 s. Full raw run pasted in the wrap-up report.
- node --check clean on src/shortcuts.js and tests/clipEditorSource.test.mjs; the App.jsx duplicate check shows only the two known false positives (const chunks, const commit).
- NOT verified here: build, lint, browser rendering, audio, IndexedDB and live network. .jsx and .css cannot be compiled in the sandbox; the owner's vship build is the real check.

## Owner must test live (desktop Brave)
1. Reader head shows "Clip Editor" under the Reader title while the editor is open, with no floating centred title; one Download clips button (disabled until a clip is selected).
2. Stop sits left of Play in both the editor and the bottom bar; in the editor the Play button is the same height as Stop.
3. Every clip name field is the same width with its download icon in one vertical column.
4. B toggles the blade tool and right-click turns it off; the shortcuts panel lists B.
5. Dragging a row shows a faded teal rectangle and the row above/below is tinted; Select all is the same dot as each row.
6. Top bar and mobile drawer read "Requests:" with no pill border.
7. Everything else in the reader, player and clip editor still behaves as before.

## Known bugs and gaps
- All of 0.2.107 → 0.2.127 is untested live in Brave; the source tests prove the code text, not the rendered UI.
- Clip text is approximate unless a cut lands on a pause (src/clipText.js linear fallback, marked estimated).
- Clip-row drag order is display-only (not saved, not used by playback or export).
- Fades are drawn and exported but not previewed during playback; fade edits are not undoable; fades and names are not saved with the markers.
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- The shortcuts panel is desktop only (the phone media block hides the button and the panel).

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live).
- Whether #ff6f6f should become the app-wide --accent.
- Public access (each visitor needs an OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, the single 768px breakpoint, CHANGELOG cleanup, deleting src/timeMap.js and src/phoneView.js, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75; take the backup (counter 1).
2. Work through the live list above in Brave; report anything that looks off.
3. Decide the open items, then the remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
This session (mtime 2026-11-29): src/App.jsx, src/App.css, src/ClipEditor.jsx, src/shortcuts.js, src/highlight.js, src/playerEngine.js, src/clipText.js, tests/clipEditorSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/clip-editor-handoff.md. docs/handoff.md (this file) is not staged by vship: git add it explicitly. Older pending files may still be uncommitted: src/audioCache.js, src/fileTypes.js, their tests, tests/viteBase.test.mjs, tests/favicon.test.mjs, index.html, public/, vite.config.js, AGENTS.md, docs/lessons.md, docs/codebase-map.md.