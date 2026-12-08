# Voice handoff

Date: 2026-12-08 (batch 20261208-10). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.211-beta. CHANGELOG checked 0.2.176-0.2.211: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 5.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261208-10)
- Task 1 duck pulsing diagnosis (read-only): DONE. docs/mixer-duck-pulse-diagnosis.md (47 lines; D1-D5 with file:line, D3 measurement with the real module, root causes, proposal); baseline 1623 pass, 0 fail. Cause A PROVEN in B-form (hold 150/release 300 recovers +0.5545 in a 0.6 s pause; an exact 0.15 s gap is held); causes B and C UNPROVEN.
- Task 2 Loop/Duck icon buttons: DONE. The two switches and text labels in the Mixer row are replaced by highlighted icon buttons (Loop svg copied exactly from the clip editor, Duck arrow-down svg in the same shell; aria-pressed and the active class driven by params.loop/params.duck; same param writes); Mixer-only switch CSS and the label rule removed, shared Settings switch rules untouched. tests/mixerFxButtonsSource.test.mjs; retargeted mixerVisualSource, mixerTrackLayoutSource, mixerFadeHandlesSource, mixerEffectsWiringSource, mixLoopDuckFix and mixerPreviewSource tests. Look and highlight unproven here.
- Task 3 duck smoothing fix: DONE. src/mixDuck.js only for cause A (first-pass attack 40, hold 400, release 500 ms; a time of 0 disables that part; exports, output shape and threshold logic unchanged); causes B/C unproven so no engine change. tests/mixDuckSmooth.test.mjs (cause A hand-derived fixtures + cause B fake-engine characterization); retargeted the constants test in tests/mixDuck.test.mjs, the duck test in tests/mixCore.test.mjs (explicit holdMs 0) and the default-envelope characterization in tests/mixLoopDuckFix.test.mjs. Audible result unproven here.
- Task 4 handoff: DONE. This file (including the corrected Duck known-bugs line) and docs/mixer-handoff.md updated.
- Version 0.2.210 -> 0.2.211-beta; one CHANGELOG entry (2 lines, one per code task); counter 4 -> 5 (BACKUP DUE).

## Verified
- npm test: 1638 pass, 0 fail.
- node --check clean on every changed .js/.mjs file (src/mixDuck.js, tests/mixerFxButtonsSource.test.mjs, tests/mixDuckSmooth.test.mjs, tests/mixDuck.test.mjs, tests/mixCore.test.mjs, tests/mixLoopDuckFix.test.mjs, tests/mixerEffectsWiringSource.test.mjs, tests/mixerVisualSource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerFadeHandlesSource.test.mjs, tests/mixerPreviewSource.test.mjs); .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry, drag and sound claim.

## Owner must test live
1. This batch: Loop and Duck are icon buttons in the Mixer, highlighted when on; the Loop icon looks like the clip editor's loop icon; both can be switched off again; with Duck on, the music stays down across the gaps between words and swells back gently after a longer pause, with no pumping; changing the music volume or zooming while playing does not make the music jump; Loop still repeats until the end of the voice; everything else in the Mixer is unchanged.
2. Carry over: the voice length is a bare time under the voice wave; Remove is an X that empties the strip; the mute buttons light up like the player's; the Mixer spans the whole width; the bottom bar looks and behaves as before; Space, Left/Right and Home act on the mix; wrong file type, too long or too large and a different sample rate each show their exact reason; dragging a file over the Mixer highlights the music box; two files warn; Escape closes the Mixer and only blurs a focused field; the Requests counter never changes.
3. Carry over: put a real voice WAV and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting; CHANGELOG gap 0.2.194-0.2.197.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in the clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only, no Mixer view. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet; Duck works in the live preview but may pump (see docs/mixer-duck-pulse-diagnosis.md; first-pass timings attack 40, hold 400, release 500 ms, owner tunes by ear); the Mixer has no export button or handler yet (renderMix in src/mixExport.js has no app caller); Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass; App.css has duplicate .mixer-head-name base rules (pre-existing, reported not fixed); third (sound effects) lane is planned in docs/mixer-sfx-plan.md, not built; shortcuts panel has no Mixer view.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Push to Mixer and Open mix in clip editor (mono downmix?).
- Markers inside the music for volume dips.
- When to remove Duck and Loop.
- Push order of clips (the clip editor's row drag order is display-only).
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- Keep or remove the tools/mixer-*.mjs dev scripts.
- Deleting the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement.
- Provider work (HeyGen free end date; one key slot, :free only); #ff6f6f as app-wide accent; public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: run the live list above, then commit (vship plus the explicit docs git add lines).
2. Live-verify this batch's items and fix whatever fails.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.css, src/mixDuck.js, tests/mixerFxButtonsSource.test.mjs, tests/mixDuckSmooth.test.mjs, retargeted tests/mixerEffectsWiringSource.test.mjs, tests/mixLoopDuckFix.test.mjs, tests/mixerVisualSource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerFadeHandlesSource.test.mjs, tests/mixerPreviewSource.test.mjs, tests/mixDuck.test.mjs, tests/mixCore.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-duck-pulse-diagnosis.md (explicit git add).