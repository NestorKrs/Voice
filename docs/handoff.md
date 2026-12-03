# Voice handoff

Date: 2026-12-02 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.175-beta, CHANGELOG entries 0.2.152–0.2.175 continuous.
- Backup counter: 2 (merged behavior changes since last backup on 2026-12-01).
- Sandbox has no .git; on the P75 check `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (0.2.158 → 0.2.175, all in CHANGELOG)
- 0.2.159–0.2.174: Settings panel provider buttons (Fish 2.1 / Fish 3 / HeyGen), Fish S3 Pro Free added, Select dropdowns use app panel style via @supports (appearance: base-select).
- 0.2.175: Clip editor rows act like Tag library rows — whole row click toggles play/pause with loop behaviour, hover shows Settings-cog highlight, playing shows teal outline; row gets tabIndex=0 and Enter/Space keyboard activation (guarded to row only); play button keeps handler with stopPropagation; CSS reuses library-row hover/playing rules via selector lists; reorder/drop-target priority unchanged.

## Verified
- npm test: 1138 pass, 0 fail (2026-12-02, 0.2.175-beta). Full raw run in task report.
- node --check clean on new test module; .jsx/.css cannot be compiled here — owner's vship build is the real check.
- Version range checked from old handoff's 0.2.158-beta to package.json: 0.2.159–0.2.175 each have their own heading; no gap or mismatch.
- NOT verified: build, lint, browser rendering, audio, IndexedDB, live network.

## Owner must test live (desktop Brave)
1. Click anywhere on a clip row (blank area, times, duration): that clip plays; click again pauses; row shows teal outline like a library row.
2. Click inside the name field, type, select text: no playback starts.
3. Grip drag reorders without playing; download, dot and trash (with tick/X) do not start playback.
4. Hover colour matches Tag library rows; dragged and drop-target rows still look as before.
5. Tab to a row, Enter and Space play and pause once (no double toggle with editor's Space).
6. Loop clips on: row click loops that clip; selection dot and Select all still work independently.
7. Row widths, name field width and dot alignment are unchanged.
8. Previous live items (Editor card, slash menu, Resume gating, Select all, Projects card) still pass.

## Known bugs and gaps
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text approximate unless cut lands on pause (linear fallback, marked estimated); clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; cuts on partial scope saved for that scope only.
- Whole-text editor limited to 15 min decoded audio; clip spanning chunks highlights start chunk only.
- Shortcuts panel desktop only; arrow-key nudge not wired.
- Clip editor UI, fade gain, project UI, cache `has` path, scoped highlight, resume gating, Editor card, and now clip-row play/hover/playing/keyboard untested live in Brave.

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes app-wide --accent.
- Public access (each visitor needs OpenRouter key) and request-cost warnings before editor announced.
- Touch equivalents, single 768px breakpoint, CHANGELOG cleanup, deleting dead modules, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75.
2. Commit docs/handoff.md, docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md explicitly (vship does not stage docs).
3. Work through live list above in Brave; report anything off.
4. Decide open items, then remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
src/ClipEditor.jsx, src/App.css, tests/clipRowPlaySource.test.mjs, tests/clipEditorSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/clip-editor-handoff.md, docs/handoff.md, plus older pending from 11-30 and 12-01–12-02.