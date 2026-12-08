# Voice handoff

Date: 2026-12-08 (batch 20261208-11). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.212-beta. CHANGELOG checked 0.2.176-0.2.212: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 1.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261208-11)
- Task 1 duck alignment diagnosis (read-only): DONE. docs/mixer-duck-align-diagnosis.md (44 lines; K1-K6 with file:line and raw measurements from the real modules, baseline 1638 pass, 0 fail). Causes A polarity, B time-shift/stretch, C automation conflict, D wrong buffer all NOT THE CAUSE in code and call sequences; E (live/browser) UNPROVEN here.
- Task 2 duck fix: SKIPPED (no code change; Step 0 quoted no PROVEN cause). tests/mixDuckAlign.test.mjs added (invariant ducked<=unducked with strict drop in burst, louder-second-burst minimum not higher and gain in 0..1, alignment at 2.5 s); all pass on current code, so none would fail on the old code (none changed). Audible result unproven here.
- Task 3 export wiring diagnosis (read-only): DONE. docs/mixer-export-diagnosis.md (42 lines; E1-E7: clip head download has no className, saveClipFile opens picker first, stereo WAV/MP3 encode exists but clipExportDeps.encode is mono, renderMix counterparts complete except duck envelope identity recomputed).
- Task 4 Download mix button: DONE. Plain button (no className, same as clip head download) in the Mixer head group after Choose File; exact titles; save dialog first via forwarded saveFile, busy tick, renderMix from getMixMusic() and current params, stereo WAV/MP3 encode, <music>-mix.<ext> name; App.jsx forwards saveFile/downloadFormat only. tests/mixerExportSource.test.mjs, tests/mixerExportRender.test.mjs. Saved file, format and dialog unproven here.
- Task 5 sound-effects renderer: DONE. src/mixSfxRender.js renderSfxBus (pure, trim/offset/loop/fades/gain via normalizeSfxClip+sliceTrim, added contributions, no limiter) + tests/mixSfxRender.test.mjs (11 tests); mixSfx.js new Array lint fix. Not imported by the app yet.
- Task 6 handoff: DONE. This file, docs/mixer-handoff.md and docs/mixer-sfx-plan.md updated; status lines in docs/mixer-plan.md.
- Version 0.2.211 -> 0.2.212-beta; one CHANGELOG entry (3 lines, one per finished code task 2/4/5); counter 0 -> 1.

## Verified
- npm test: 1659 pass, 0 fail.
- node --check clean on every changed .js/.mjs file (tests/mixDuckAlign.test.mjs, tests/mixerExportSource.test.mjs, tests/mixerExportRender.test.mjs, src/mixSfxRender.js, src/mixSfx.js, tests/mixSfxRender.test.mjs); .jsx and .css cannot be compiled here, so the owner's vship build is the real check. App.jsx duplicate check shows only the two known false positives (const chunks, const commit).
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry, drag and sound claim.

## Owner must test live
1. This batch: with Duck on the music goes DOWN where the voice speaks and comes back up in the pauses, never up with the voice, also after pressing play from the middle and after seeking; with Duck off nothing changes; Loop still works; the Download mix button sits in the head row next to Choose File with the clip editor's button look; it is disabled with the exact reason when no music is loaded; the save dialog opens first, the file saves as WAV or MP3 following Settings and is named <name>-mix; the saved file sounds like the Mixer (music offset, trim, fades, loop, duck) and is as long as the timeline; cancelling the dialog shows no error; the clip editor and its download are unchanged.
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
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); Duck works in the live preview but may pump (see docs/mixer-duck-pulse-diagnosis.md; first-pass timings attack 40, hold 400, release 500 ms, owner tunes by ear); the 2026-12-08 louder-with-voice report is UNPROVEN in code (docs/mixer-duck-align-diagnosis.md, causes A-D NOT THE CAUSE, owner live A/B decides); the Mixer Download mix button now exists (save dialog first, Settings WAV/MP3, one <name>-mix file) but its saved file is unproven live; no multi-clip or stem export; Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass; App.css has duplicate .mixer-head-name base rules (pre-existing, reported not fixed); third (sound effects) lane is planned in docs/mixer-sfx-plan.md, not built; shortcuts panel has no Mixer view.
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
This batch: src/MixerPanel.jsx, src/App.jsx, src/mixSfx.js, src/mixSfxRender.js, tests/mixDuckAlign.test.mjs, tests/mixerExportSource.test.mjs, tests/mixerExportRender.test.mjs, tests/mixSfxRender.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-sfx-plan.md, docs/mixer-duck-align-diagnosis.md, docs/mixer-export-diagnosis.md (explicit git add).