# Voice handoff

Date: 2026-12-06 (batch 20261206-5). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.186-beta. CHANGELOG entries 0.2.176-0.2.186 continuous (no gap).
- Backup counter: 2. Not due.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-5)
- Task 1 clip name field selects on focus, Enter leaves it: DONE.
- Task 2 Download clips shows the selected count: DONE.
- Task 3 Selected shows the summed duration: DONE.
- Task 4 clips under 100 ms marked short: DONE.
- Task 5 the clip list follows the playing clip: DONE.
- Task 6 [ and ] move the playhead between cuts: DONE.
- Task 7 handoff: DONE (this file).

## Verified
- npm test: 1206 pass, 0 fail, 0.2.186-beta. Full raw run in the task report.
- node --check clean on changed .js/.mjs; .jsx and .css cannot be compiled here — owner's vship build is the real check.
- Version range 0.2.176-beta → package.json checked: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, audio, IndexedDB, live network.

## Owner must test live (desktop Brave)
1. Click a clip name field: its text is selected, Enter leaves the field, Space plays again.
2. Download clips shows the selected count and exports exactly those clips.
3. Selected shows the summed duration and updates when selecting.
4. A clip under 100 ms shows "short" and the row columns do not move.
5. While playing, the clip list scrolls so the playing row stays visible and the page does not move.
6. "]" and "[" move the playhead between cuts; "[" at the first cut goes to the start.
7. After closing the settings drawer with its X button, focus returns to the cog.
8. Esc on the shortcuts panel returns focus to where it was.
9. Closing the clip editor returns focus to the Edit clips button; clicking away from the drawer does NOT move focus.
10. Select a cut and press Left/Right (1 ms) and Shift+Left/Right (10 ms), then undo.
11. Settings > Tag library: Save with an empty field returns to the default location and Reset stays disabled.
12. Paste 150,000 characters and play a few chunks: no lag on the progress ticks.
13. A failed selection read leaves no leaked blob URL (no console warning).
14. Load, Clear and the API key field have accessible names (screen reader / aria).
15. Text-save failure notice: hard to force; list as unverified.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows are not memoized yet (docs/chunk-rows-plan.md).

## Open decisions
- HeyGen free was announced to end on 2026-11-30; the owner tests live and decides whether to keep it.
- Another API needs more than a base URL: one API key slot and AGENTS.md allows only :free models.
- The mixer voice cap: 600 s (MAX_MIX_VOICE_SECONDS) versus 900 s (MAX_EDIT_SECONDS).
- Whether to delete the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Whether the chunk-row memoization (docs/chunk-rows-plan.md) is worth doing after a live lag measurement.
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes app-wide --accent.
- Public access (each visitor needs OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, single 768px breakpoint, CHANGELOG cleanup, final app name, voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75.
2. Commit docs/batch.md, docs/handoff.md, docs/clip-editor-handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md explicitly (vship does not stage docs).
3. Work through the live list above in Brave; report anything off.
4. Decide the open items, then either the mixer task 1 from docs/mixer-plan.md or a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
src/ClipEditor.jsx, src/App.css, src/clipCuts.js, src/shortcuts.js, tests/clipNameFieldSource.test.mjs, tests/clipDownloadCountSource.test.mjs, tests/clipSelectedDurationSource.test.mjs, tests/clipShortMarkSource.test.mjs, tests/clipListFollowSource.test.mjs, tests/clipCutNavSource.test.mjs, tests/clipCuts.test.mjs, tests/clipEditorSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/clip-editor-handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, plus older pending.