# Voice handoff

Date: 2026-12-07 (batch 20261207-3). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-edit-plan.md, docs/mixer-check.md, docs/mixer-bugs.md.

## Version and git
- package.json: 0.2.203-beta. CHANGELOG checked 0.2.176-0.2.203: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 1.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261207-3)
- Task 1 head group and voice time: DONE. The source select, Choose File and Close sit in one right-aligned group (mixer-head-wrap / mixer-head-group, 12px gap) with the music name truncating to their left; the voice length is a bare m:ss.mmm under the voice wave at the bottom right. Geometry unproven here.
- Task 2 Remove X and repaint: DONE. Remove uses the app X icon, and the draw effect clears the whole canvas when there is no music. Unproven live.
- Task 3 mute highlight: DONE. The muted voice or music button takes the player's play-active rule (accent background, dark icon). Look unproven here.
- Task 4 drag offset: DONE. The whole music strip is the drag surface (4 px threshold, pointer capture, 60 s clamp each way, signed readout, double-click reset, plain click seeks); the Offset slider is gone. Feel and sound unproven here.
- Task 5 handoff [ALWAYS]: DONE (this file and docs/mixer-handoff.md).
- Version 0.2.202 -> 0.2.203-beta; one CHANGELOG entry; counter 0 -> 1.

## Verified
- npm test: 1383 pass, 0 fail. Full raw run in the task report.
- node --check clean on every changed .test.mjs; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry and sound claim.

## Owner must test live
1. This batch: the head shows the source select, Choose File and Close side by side with a small even gap and the music name to their left on one line; the voice length shows only as a time under the voice wave at the bottom right; Remove is an X under the music strip, empties the strip completely (no leftover waveform) and stops the music; the mute buttons light up like the player buttons and the cogwheel when muted; hovering the music strip shows a grab cursor, dragging it moves the music right (later) and left (earlier, clipped at the left edge) up to 60 seconds each way with a signed readout, and the sound follows after release; double-click on the strip resets the offset; a plain click on the strip still seeks; the Offset slider is gone.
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
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet; Duck awaits the marker port; the editing port is planned in docs/mixer-edit-plan.md; Duck, Loop and the typed fades await the music-strip handles.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- The answers the owner owes docs/mixer-edit-plan.md.
- The 'Open mix in clip editor' mono downmix.
- Trim and fade handles on the music strip, and when to remove Duck, Loop and the typed fades.
- Push order of clips (the clip editor's row drag order is display-only).
- The editing port (markers, fades, zoom).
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
This batch: src/MixerPanel.jsx, src/App.jsx, src/App.css, tests/mixerHeadGroupSource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs, tests/mixerMuteHighlightSource.test.mjs, tests/mixerDragOffsetSource.test.mjs, tests/mixerOffsetSliderSource.test.mjs, tests/mixerPreviewSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerTimelineSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md (explicit git add).