# Voice handoff

Date: 2026-12-06 (batch 20261206-10). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md.

## Version and git
- package.json: 0.2.189-beta. CHANGELOG entries 0.2.176-0.2.189 continuous (no gap).
- Backup counter: 2. Not due.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-10)
- Task 1 render and open/close logic: DONE. The Reader body is one exclusive chain (mixerOpen ? MixerPanel : libraryOpen ? library : editorOpen ? ClipEditor : default); the Reader head shows the voice name with the dim "Mixer" subtitle and one Close bound to closeMixer; MixerPanel's own Close and onClose prop are gone; openMixer returns when libraryOpen or editorOpen and the library opener returns when mixerOpen. New tests/mixerLayoutSource.test.mjs.
- Task 2 Mixer section layout: DONE. MixerPanel is a flex column of three .mixer-section blocks (Voice, Music, status) with a 12px gap; .mixer-section shares the Download card selector; the music buttons sit in one flex row; the select is full width; the status line wraps with a one-line min height and uses the danger colour for errors. App.css extended; tests appended.
- Task 3 handoff [ALWAYS]: DONE (this file).
- Version 0.2.188 -> 0.2.189-beta; one CHANGELOG entry; counter 1 -> 2.

## Verified
- npm test: 1234 pass, 0 fail, 0.2.189-beta. Full raw run in the task report.
- node --check: clean on tests/mixerLayoutSource.test.mjs; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- Version range 0.2.176-beta -> package.json checked: each version has its own heading; no gap.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network.

## Owner must test live
1. This batch: open the Mixer: the Reader body shows ONLY the Mixer (no Tag library list, no chunk list, no cards); the head reads Reader, the voice name, and the dim subtitle Mixer, with one Close at the top right that closes the Mixer and brings the normal Reader back; the Voice and Music sections look like the Download card; the Mixer button is disabled with "Close the Tag library first." while the library is open and the library button with "Close the Mixer first." while the Mixer is open; the Mixer and the clip editor look like siblings; the voice length, music choose and Remove still work; the Requests counter never changes.
2. Carry over from batch 20261206-9: the Mixer button shows each disabled reason (editor open, library open, playing, no audio); a voice over 600 s shows the exact too-long reason; a wrong music type, wrong sample rate or oversized file shows its exact reason.
3. Carry over from batch 20261206-7: put a real voice WAV (Settings download format WAV) and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, say whether music dips under the voice and recovers, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over from batch 20261206-6: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return after settings/shortcuts/editor close; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names on Load/Clear/key; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet. docs/codebase-map.md still lists mixCore, mixEngine and mixLoad as unwired (mixEngine is now wired).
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
1. Owner: run the live list above, then commit (vship plus the explicit docs git add lines).
2. Batch 20261206-11: parameters and live preview; export WAV; handoff. It needs batch 9 tasks 2 and 3 DONE and this batch tasks 1 and 2 DONE.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/App.jsx, src/MixerPanel.jsx, src/App.css, package.json, CHANGELOG.md, tests/mixerLayoutSource.test.mjs, tests/mixerShellSource.test.mjs, tests/mixerSourcesSource.test.mjs, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-plan.md, docs/clip-editor-handoff.md and the older pending docs and tools/mixer-*.mjs (explicit git add).