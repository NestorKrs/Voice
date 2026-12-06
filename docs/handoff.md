# Voice handoff

Date: 2026-12-06 (batch 20261206-2). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.183-beta. CHANGELOG entries 0.2.176–0.2.183 continuous (no gap).
- Backup counter: 2 (merged behavior changes since last backup on 2026-12-04).
- Sandbox has no .git; on the P75 check `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-2)
- Task 1 provider groundwork: DONE (docs/provider-groundwork.md, read-only).
- Task 2 mixer orient: DONE (docs/mixer-plan.md, read-only).
- Task 3 audit leftovers: DONE (3a revoke URL on play throw; 3b text-save failure notice via ref; 3c aria-labels; 3d player play collapse; 3e resetAt no-op, end state kept).
- Task 4 memoize chunks and stats: DONE (useMemo on chunks and stats).
- Task 5 README: DONE (sel-speaker "hidden on phones"; 100k-char limit line).
- Task 6 handoff: DONE (this file).

## Verified
- npm test: 1173 pass, 0 fail (2026-12-06, 0.2.183-beta). Full raw run in task report.
- node --check clean on changed .js/.mjs; .jsx/.css cannot be compiled here — owner's vship build is the real check.
- Version range checked 0.2.176-beta → package.json: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, audio, IndexedDB, live network.

## Owner must test live (desktop Brave)
1. Paste 150,000 characters and play a few chunks: no lag on the progress ticks.
2. A failed selection read leaves no leaked blob URL (no console warning).
3. Load, Clear and the API key field have accessible names (screen reader / aria).
4. Text-save failure notice: hard to force; list as unverified.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only; arrow-key nudge not wired.

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes app-wide --accent.
- Public access (each visitor needs OpenRouter key) and request-cost warnings before editor announced.
- Touch equivalents, single 768px breakpoint, CHANGELOG cleanup, deleting dead modules, final app name, voice-list UI.
- Parked editor features: mixer (see docs/mixer-plan.md), auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75.
2. Commit docs/batch.md, docs/handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md explicitly (vship does not stage docs).
3. Work through the live list above in Brave; report anything off.
4. Decide open items, then mixer task 1 from docs/mixer-plan.md.

## Files not yet committed (check on the P75)
src/App.jsx, src/playerEngine.js, src/speechClient.js, tests/auditLeftoversSource.test.mjs, tests/perfMemoSource.test.mjs, tests/projectsWiringSource.test.mjs, package.json, CHANGELOG.md, README.md, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, plus older pending.