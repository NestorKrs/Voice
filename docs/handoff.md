# Voice handoff

Date: 2026-12-06 (batch 20261206-7). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.187-beta. CHANGELOG entries 0.2.176-0.2.187 continuous (no gap).
- Backup counter: 3. BACKUP DUE.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-7)
- Task 1 duck diagnosis (tools + docs): DONE. Verdict CHECK BUG (ducking works, ratio 0.2512 = -12 dB).
- Task 2 real-voice try tool (tools + docs): DONE. Selftest PASS; missing file -> Not a WAV file.
- Task 3 parity re-check (tools + docs): DONE. Fade PASS, duck PASS, no limiter (INFO).
- Task 4 pure mix export module (src + tests): DONE. renderMix, encodeStereoWav; 5 tests pass.
- Task 5 handoff [ALWAYS]: DONE (this file).
- One PATCH bump, one CHANGELOG line, counter +1 for task 4.

## Verified
- npm test: 1211 pass, 0 fail, 0.2.187-beta. Full raw run in the task report.
- node --check clean on tools/mixer-duck-diag.mjs, tools/mixer-try.mjs, tools/mixer-parity2.mjs, src/mixExport.js, tests/mixExport.test.mjs.
- Version range 0.2.176-beta -> package.json checked: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network.

## Owner must test live
1. This batch: put a real voice WAV (Settings download format WAV, download one chunk) and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen to both outputs externally, say whether the music dips under the voice and recovers. Delete tools/mixer-try-in/ and tools/mixer-try-out/ afterwards (never committed).
2. Carry over from batch 20261206-6: listen to the four WAVs in tools/mixer-check-out/ (music under voice, ducks and returns, fades, 0.5 s late start, loop), then delete the folder.
3. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return after settings/shortcuts/editor close; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names on Load/Clear/key; text-save failure notice.
4. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); no limiter in mixEngine. Duck works (Task 1 CHECK BUG was the old c3 measuring the full mix). src/mixExport.js not imported by the app yet.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-check.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Duck diagnosis verdict CHECK BUG: the old c3 FAIL is a check fault, not a module fault; ducking attenuates -12 dB and releases ~1.0 s after a burst.
- Parity verdicts: fade PASS (<=0.02), duck PASS (<=0.1).
- Preview has no limiter; mixDown export does (scales to 0.99).
- Mixer voice cap: 600 s (MAX_MIX_VOICE_SECONDS) vs 900 s (MAX_EDIT_SECONDS).
- MP3 export.
- Provider work (HeyGen free end date; one key slot, :free only).
- Whether to delete the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement; reaction-time/playhead offsets; #ff6f6f as app-wide accent.
- Public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: commit src/mixExport.js, tests/mixExport.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md explicitly (vship stages these). Then git add tools/mixer-duck-diag.mjs tools/mixer-try.mjs tools/mixer-parity2.mjs docs/mixer-check.md docs/batch.md docs/handoff.md (vship does not stage docs/ or tools/). Do NOT add tools/mixer-check-out/, tools/mixer-try-in/ or tools/mixer-try-out/.
2. Run the live WAV test (item 1), then delete tools/mixer-try-in/ and tools/mixer-try-out/.
3. BACKUP DUE (counter 3): make a source backup.
4. Decide the open items (voice cap, MP3, provider, dead modules, limiter), then either the mixer task from docs/mixer-plan.md or a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
src/mixExport.js, tests/mixExport.test.mjs, tools/mixer-duck-diag.mjs, tools/mixer-try.mjs, tools/mixer-parity2.mjs, docs/mixer-check.md, docs/batch.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, plus older pending (src/ClipEditor.jsx, src/App.css, src/clipCuts.js, src/shortcuts.js, the clip tests, docs/clip-editor-handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs).