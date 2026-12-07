# Voice handoff

Date: 2026-12-06 (batch 20261206-14). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md.

## Version and git
- package.json: 0.2.193-beta. CHANGELOG 0.2.176-0.2.193 continuous (no gap, no duplicate).
- Backup counter: 3 (BACKUP DUE).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-14)
- Task 1 real full width: DONE. The scoped mixer-open rule gives the Reader grid-column 1 / -1, order 0, width 100%; the clip editor two-thirds lists no longer name mixer-open. Geometry unproven here.
- Task 2 source dropdown: DONE. Value bound to the scope id, request counter, failure restores the previous scope, disabled only with one option. Unproven live.
- Task 3 music choose/replace/remove: DONE. One applyMusicFile path, input value reset, buttons read state only. Sound unproven here.
- Task 4 drag and drop: DONE. Panel-wide drop target, depth counter, music box highlight, two-file warning, hint from the mixLoad limits. Unproven live.
- Task 5 readability: DONE. Offset three decimals, name ellipsis with title, ruler labels dim, 12px between tracks. Unproven live.
- Task 6 audit fixes: DONE. Escape closes the Mixer (a focused field only blurs); durationSec declared above its first read. Unproven live.
- Task 7 handoff [ALWAYS]: DONE (this file and docs/mixer-handoff.md).
- Version 0.2.192 -> 0.2.193-beta; one CHANGELOG entry, six lines; counter 2 -> 3.

## Verified
- npm test: 1312 pass, 0 fail, 0.2.193-beta. Full raw run in the task report.
- node --check clean on all six new .test.mjs files; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- Version range 0.2.176-beta -> package.json checked: every version has its own heading, no gap, no duplicate.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry and sound claim.

## Owner must test live
1. This batch: open the Mixer: it spans the whole width with no empty left half; closing it restores the Text panel and the old widths; the source dropdown lists the ready chunks and the whole text, choosing another one reloads the voice, resets the position and keeps the music; Choose music file loads a file; choosing a different file replaces it; choosing the same file twice works; Remove clears the name, the wave and the sound; a wrong file type, a too long or too large file and a different sample rate each show their exact reason as a visible warning and leave the current music untouched; dragging a file over the Mixer highlights the music box, dropping it loads or warns; dropping two files warns; Escape closes the Mixer and only blurs a focused field; the offset shows three decimals; the ruler labels are readable; the gap between the tracks is small.
2. Carry over: the Mixer button shows each disabled reason; a voice over 600 s shows the exact too-long reason; the Requests counter never changes.
3. Carry over: put a real voice WAV and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Mixer voice cap 600 s versus 900 s.
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- Keep or remove the tools/mixer-*.mjs dev scripts.
- Deleting the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement.
- Provider work (HeyGen free end date; one key slot, :free only); #ff6f6f as app-wide accent; public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: run the live list above, take the backup (counter 3), then commit (vship plus the explicit docs git add lines).
2. Live-verify the six items of this batch and fix whatever fails.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.jsx, src/App.css, tests/mixerFullWidthSource.test.mjs, tests/mixerScopeSelectSource.test.mjs, tests/mixerMusicLoadSource.test.mjs, tests/mixerMusicDropSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerEscapeSource.test.mjs, tests/mixerEdgeSource.test.mjs, tests/mixerMusicButtonSource.test.mjs, tests/mixerSourcesSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/clip-editor-handoff.md (explicit git add).