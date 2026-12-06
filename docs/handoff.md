# Voice handoff

Date: 2026-12-06 (batch 20261206-8, HALTED at task 1). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.187-beta. CHANGELOG entries 0.2.176-0.2.187 continuous (no gap).
- Backup counter: 0. Not due.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-8)
- Task 1 Mixer shell: HALTED at Step 0. STOP condition met: `grep -n "editorOpen" src/App.jsx` returns 42 lines (> 40). No file changed.
- Task 2 voice/music source: NOT RUN (depends on 1).
- Task 3 preview limiter: NOT RUN.
- Task 4 parameters/preview: NOT RUN (depends on 2,3).
- Task 5 export WAV: NOT RUN (depends on 2).
- Task 6 handoff [ALWAYS]: DONE (this file).
- No src/ or test changed; no version bump, no CHANGELOG, no counter change.

## Verified
- npm test: 1211 pass, 0 fail, 0.2.187-beta. Full raw run in the task report.
- node --check: NOT RUN (no .js/.mjs file changed this batch).
- Version range 0.2.176-beta -> package.json checked: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network.

## Owner must test live
1. Carry over from batch 20261206-7: put a real voice WAV (Settings download format WAV) and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, say whether music dips under the voice and recovers, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
2. Carry over from batch 20261206-6: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
3. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return after settings/shortcuts/editor close; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names on Load/Clear/key; text-save failure notice.
4. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); no limiter in mixEngine. src/mixExport.js not imported by the app yet. docs/codebase-map.md still lists mixCore, mixEngine and mixLoad as unwired.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-check.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Mixer voice cap stays 600 s while the clip editor allows 900 s.
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- The preview limiter is an approximation of the export's hard 0.99 clamp.
- The tools/mixer-*.mjs dev scripts (keep or remove).
- Whether to delete the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement.
- Provider work (HeyGen free end date; one key slot, :free only); #ff6f6f as app-wide accent; public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: decide how to proceed on the Mixer. Task 1 Step 0 halted because App.jsx has 42 `editorOpen` lines (> the 40 the batch allows). Either raise that limit or split the Mixer shell into smaller steps, then rerun batch 20261206-8 (its line 2 is HALTED at task 1).
2. Commit the pending files from batch 20261206-7 (src/mixExport.js, tests/mixExport.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md via vship; tools/mixer-*.mjs and docs/* via explicit git add).
3. Run the live WAV tests (items 1-2), then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then either the mixer build or a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
Unchanged from batch 20261206-7: src/mixExport.js, tests/mixExport.test.mjs, tools/mixer-duck-diag.mjs, tools/mixer-try.mjs, tools/mixer-parity2.mjs, docs/mixer-check.md, docs/batch.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, plus older pending (src/ClipEditor.jsx, src/App.css, src/clipCuts.js, src/shortcuts.js, the clip tests, docs/clip-editor-handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs). This batch changed only docs/handoff.md and docs/batch.md.