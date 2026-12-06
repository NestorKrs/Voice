# Voice handoff

Date: 2026-12-06 (batch 20261206-6). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.186-beta. CHANGELOG entries 0.2.176-0.2.186 continuous (no gap).
- Backup counter: 2. Not due.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-6)
- Task 1 mixDown numeric check + listening WAVs: DONE (12 pass, 2 FAIL findings on duck).
- Task 2 plan-vs-export parity: DONE (FAIL at pre-start ramp, a finding).
- Task 3 engine edge cases on a fake context: DONE (no throws).
- Task 4 handoff: DONE (this file).
- No src/ or existing test changed; no version bump, no CHANGELOG, no counter change.

## Verified
- npm test: 1206 pass, 0 fail, 0.2.186-beta. Full raw run in the task report.
- node --check clean on tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs.
- Version range 0.2.176-beta → package.json checked: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network.

## Owner must test live
1. Listen to the four WAVs in tools/mixer-check-out/ externally: music sits under voice, ducks during bursts and returns after, fades in/out at ends, starts 0.5 s late in file 3, repeats in file 4. Delete the folder afterwards (not committed).
2. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms "short" mark; clip list follows playing clip; [ ] cut nav; focus return after settings/shortcuts/editor close; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names on Load/Clear/key; text-save failure notice (hard to force).
3. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); no limiter in mixEngine; duck envelope not attenuating in the c3 run (see docs/mixer-check.md).

## Open decisions
- Whatever FAIL/UNSURE/INFO lines docs/mixer-check.md shows (duck c3, parity pre-start ramp).
- Mixer voice cap: 600 s (MAX_MIX_VOICE_SECONDS) vs 900 s (MAX_EDIT_SECONDS).
- MP3 export.
- Provider work (HeyGen free end date; one key slot, :free only).
- Whether to delete the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement; reaction-time/playhead offsets; #ff6f6f as app-wide accent.
- Public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: commit tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs, docs/mixer-check.md, docs/batch.md, docs/handoff.md explicitly (vship does not stage docs/ or tools/). Do NOT add tools/mixer-check-out/.
2. Listen to the WAVs, then delete tools/mixer-check-out/.
3. Decide the open items (duck c3, parity ramp, voice cap, MP3, provider, dead modules).
4. Then either the mixer task from docs/mixer-plan.md or a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs, docs/mixer-check.md, docs/batch.md, docs/handoff.md, plus older pending (src/ClipEditor.jsx, src/App.css, src/clipCuts.js, src/shortcuts.js, the clip tests, package.json, CHANGELOG.md, docs/backup-log.md, docs/clip-editor-handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md).