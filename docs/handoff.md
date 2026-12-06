# Voice handoff

Date: 2026-12-06 (batch 20261206-3). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.184-beta. CHANGELOG entries 0.2.176–0.2.184 continuous (no gap).
- Backup counter: 3 (merged behavior changes since last backup on 2026-12-04). BACKUP DUE.
- Sandbox has no .git; on the P75 check `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-3)
- Task 1 arrow-key nudge for the selected cut: DONE (Left/Right 1 ms, Shift 10 ms, via nudgeMarker + applyCuts; shortcuts entry added).
- Task 2 Tag library Save with an empty field: DONE (empty input calls Reset, removing the override).
- Task 3 handoff: DONE (this file).

## Verified
- npm test: 1178 pass, 0 fail (2026-12-06, 0.2.184-beta). Full raw run in task report.
- node --check clean on changed .js/.mjs; .jsx cannot be compiled here — owner's vship build is the real check.
- Version range checked 0.2.176-beta → package.json: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, audio, IndexedDB, live network.

## Owner must test live (desktop Brave)
1. Select a cut in the clip editor and press Left/Right (1 ms) and Shift+Left/Right (10 ms), then undo.
2. Settings > Tag library: Save with an empty field returns to the default location and Reset stays disabled.
3. Paste 150,000 characters and play a few chunks: no lag on the progress ticks.
4. A failed selection read leaves no leaked blob URL (no console warning).
5. Load, Clear and the API key field have accessible names (screen reader / aria).
6. Text-save failure notice: hard to force; list as unverified.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only.

## Open decisions
- HeyGen free was announced to end on 2026-11-30; the owner tests it live and decides whether to keep or remove it.
- Another API needs more than a base URL: the API key has one slot (settingsStore) and AGENTS.md allows only :free models; the owner decides before any provider work.
- The mixer: its modules are pure but unwired; MAX_MIX_VOICE_SECONDS is 600 while MAX_EDIT_SECONDS is 900; the owner decides the cap and whether to start.
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes app-wide --accent.
- Public access (each visitor needs OpenRouter key) and request-cost warnings before editor announced.
- Touch equivalents, single 768px breakpoint, CHANGELOG cleanup, deleting dead modules, final app name, voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75.
2. Commit docs/batch-20261206-3.md, docs/handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md explicitly (vship does not stage docs).
3. Work through the live list above in Brave; report anything off.
4. Decide open items, then mixer task 1 from docs/mixer-plan.md.

## Files not yet committed (check on the P75)
src/App.jsx, src/ClipEditor.jsx, src/shortcuts.js, tests/clipNudgeKeysSource.test.mjs, tests/libraryRootSaveSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, plus older pending.