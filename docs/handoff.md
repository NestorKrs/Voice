# Voice handoff

Date: 2026-12-07 (batch 20261207-2). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-edit-plan.md, docs/mixer-check.md, docs/mixer-bugs.md.

## Version and git
- package.json: 0.2.202-beta. CHANGELOG checked 0.2.176-0.2.202: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 3 (BACKUP DUE).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261207-2)
- Task 1 head controls: DONE. Source select, "Voice: m:ss.mmm" and Choose File (renamed from "Choose File Only") sit right-aligned in the Reader head before Close; the music name truncates; the in-body mixer-bar row is gone. Geometry unproven here.
- Task 2 music after a scope change: DONE. The original File is kept in musicFileRef and the music re-decodes at the new voice rate; a rate/decode failure shows the exact reason; the engine rebuilds with voice + music and the position resets. Sound unproven here.
- Task 3 mute buttons: DONE. Speaker icon buttons with aria-pressed and the four exact titles replace the two switches; the muted track's wave dims to 0.45. Look unproven here.
- Task 4 Remove: DONE. The head X is gone; Remove sits after the music volume slider, is disabled with "No music loaded.", clears music/File/info/warning, resets the offset and rebuilds. Unproven live.
- Task 5 Offset slider: DONE. The typed Offset input is gone; a -60..+60 s pill slider (step 0.1, signed one-decimal bubble, double-click reset) drives the same offset state the drag uses. Sound unproven here.
- Task 6 Duck/Loop/fades: DONE. Loop and the fades are WORKS; Duck is ENGINE and shows "Not available in the live preview yet." Unproven live.
- Task 7 handoff [ALWAYS]: DONE (this file and docs/mixer-handoff.md).
- Version 0.2.201 -> 0.2.202-beta; one CHANGELOG entry; counter 2 -> 3.

## Verified
- npm test: 1373 pass, 0 fail. Full raw run in the task report.
- node --check clean on every changed .test.mjs; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry and sound claim.

## Owner must test live
1. This batch: the Reader head shows, right-aligned, the source select, the voice length, Choose File and Close, with the music name truncated to one line; choosing a single chunk keeps the music playing (also after choosing the joined audio and back); the voice and music buttons show a speaker, and a crossed highlighted speaker with a dimmed wave when muted; Remove sits under the music strip, is disabled with its reason when no music is loaded, stops the music sound and empties the strip; the Offset slider goes from -60 to +60 s, positive starts the music later, negative starts it earlier, double-click resets, dragging the music wave moves the slider; Duck, Loop and the fade inputs either work in the preview or show their exact reason.
2. Carry over: the Mixer spans the whole width; the bottom bar looks and behaves as before (Start Reading hidden, Play/Pause/Stop drive the mix, seek follows, volume never changes the export, previous/next/speed disabled with reasons); Space, Left/Right and Home act on the mix; wrong file type, too long or too large and a different sample rate each show their exact reason; dragging a file over the Mixer highlights the music box; two files warn; Escape closes the Mixer and only blurs a focused field; the Requests counter never changes.
3. Carry over: put a real voice WAV and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting; CHANGELOG gap 0.2.194-0.2.197.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only, no Mixer view. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet; Duck awaits the marker port; the editing port is planned in docs/mixer-edit-plan.md.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- The answers the owner owes docs/mixer-edit-plan.md.
- The editing port (markers, fades, zoom) and the later removal of Duck, Loop and the typed fade inputs.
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
1. Owner: run the live list above, then commit (vship plus the explicit docs git add lines).
2. Live-verify this batch's items and fix whatever fails.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.css, tests/mixerHeadControlsSource.test.mjs, tests/mixerScopeMusicSource.test.mjs, tests/mixerMuteButtonSource.test.mjs, tests/mixerRemoveMusicSource.test.mjs, tests/mixerOffsetSliderSource.test.mjs, tests/mixerEffectsWiringSource.test.mjs, tests/mixerMusicButtonSource.test.mjs, tests/mixerMusicLoadSource.test.mjs, tests/mixerLayoutSource.test.mjs, tests/mixerPreviewSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerVisualSource.test.mjs, tests/mixerScopeSelectSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md (explicit git add).