# Voice handoff

Date: 2026-12-07 (batch 20261208-1). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.207-beta. CHANGELOG checked 0.2.176-0.2.207: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 1.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261208-1)
- Task 1 drag corruption fix: DONE. Lane move/up guard on drag kind 'block' (fade/trim already carried kind 'fade'/'trim'); fade up and fade/trim cancels reset dragOffset; fade/trim pxPerSec now from musicLaneRef (the lane) not box.parentElement; touch-action none on music block and fade handles (trim already had it); tests/mixerDragKindGuardSource.test.mjs. Drag feel and audible fades unproven here.
- Task 2 pure snap helper: DONE. src/mixSnap.js (SNAP_PX, snapSeconds, snapClipOffset); tests/mixSnap.test.mjs.
- Task 3 Ctrl snap: DONE. Block drag snaps via snapClipOffset and trim edges via snapSeconds to the lane ends while Ctrl is held, mixer-snapping accent outline while active, no snap call in pointerup; tests/mixerSnapWiringSource.test.mjs. Snap feel unproven here.
- Task 4 handoff [ALWAYS]: DONE (this file, docs/mixer-handoff.md, docs/mixer-plan.md).
- Version 0.2.206 -> 0.2.207-beta; one CHANGELOG entry (3 lines); counter 0 -> 1.

## Verified
- npm test: 1549 pass, 0 fail.
- node --check clean on every changed .test.mjs and on src/mixSnap.js; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry, drag and sound claim.

## Owner must test live
1. This batch: dragging a fade handle no longer moves the clip block, the ramp follows the pointer, the fade-in handle moving right lengthens the fade-in, the fade-out handle moving left lengthens the fade-out, double-click resets each; the sound fades at those places in the preview and in the exported WAV; dragging a crop handle follows the mouse exactly, left and right; the block drag still moves the offset and a plain click still seeks; holding Ctrl while dragging the whole clip makes its edges jump to the lane start or lane end when near; holding Ctrl while dragging a crop handle snaps the outer edge to the lane end; an outline marks the lane while a snap is active; without Ctrl nothing snaps; undo and redo work after any of these drags.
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
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet; Duck awaits the marker port; Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass; App.css has duplicate .mixer-head-name base rules (pre-existing, reported not fixed).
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
This batch: src/MixerPanel.jsx, src/App.css, src/mixSnap.js, tests/mixerDragKindGuardSource.test.mjs, tests/mixSnap.test.mjs, tests/mixerSnapWiringSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md (explicit git add).