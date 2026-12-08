# Voice handoff

Date: 2026-12-08 (batch 20261208-8). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.209-beta. CHANGELOG checked 0.2.176-0.2.209: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 3.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261208-8)
- Task 1 parity (read-only): DONE. docs/mixer-clip-parity.md (P1-P8 with file:line, parity table, open questions); baseline 1565 pass, 0 fail. Finding: waveform draw code was already identical; clip ruler/fade-lane overlays darken the clip top.
- Task 2 look parity + coral playhead: DONE. 140px lanes, clip ruler strip (timer chip already shared), one 2px coral playhead across ruler and both lanes with ruler handle, --mixer-coral #ff6f6f on .mixer-panel only; tests/mixerParitySource.test.mjs. Look/colour unproven here.
- Task 3 view helpers + wiring: DONE. Pure src/mixView.js (rulerTicks, formatTickLabel); Mixer view in clipView sample units via setMixView (viewSec/pxPerSec/secToX/xToSec once each), ruler/block/playhead view-aware; tests/mixView.test.mjs, tests/mixerViewWiringSource.test.mjs.
- Task 4 zoom: DONE. Native wheel zoom around pointer (passive:false, drag-guarded), 4px drag pan on empty areas (plain click still seeks, full view does nothing special), double-click show everything (block/handles keep resets), zoom buttons in voice row with exact titles, playhead follow while playing; tests/mixerZoomSource.test.mjs. Feel unproven here.
- Task 5 fade strip: DONE. 22px strip above music waveform, 12px ringed handles (24px hit area, hover lift), thin filled SVG ramps (1px non-scaling lines), live ms labels while dragging; tests/mixerFadeStripSource.test.mjs. Grab feel unproven here.
- Task 6 handoff + SFX plan: DONE. docs/mixer-sfx-plan.md (read-only; third lane planned, not built); this file and docs/mixer-handoff.md updated.
- Version 0.2.208 -> 0.2.209-beta; one CHANGELOG entry (4 lines, one per code task); counter 2 -> 3 (BACKUP DUE).

## Verified
- npm test: 1595 pass, 0 fail.
- node --check clean on every changed .js/.mjs file (src/mixView.js, new/changed tests); .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, every geometry, drag and sound claim.

## Owner must test live
1. This batch: Mixer lanes, ruler and timer chip look like the clip editor's (compare side by side); the playhead is a 2px coral line across the ruler and both lanes with a handle on the ruler; the mouse wheel zooms both lanes around the pointer and the ruler ticks follow; dragging an empty area pans when zoomed; a plain click still seeks; double-click shows everything; the plus and minus buttons and their disabled titles; the playhead stays in view while playing zoomed; the trim handles, the block and the fade handles stay aligned with the sound when zoomed; the fade handles sit in a strip above the music waveform and can be grabbed at fade 0; ramps are thin and match the clip editor; undo and redo still work; the clip editor and the bottom player bar are unchanged.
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
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet; Duck awaits the marker port; Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass; App.css has duplicate .mixer-head-name base rules (pre-existing, reported not fixed); third (sound effects) lane is planned in docs/mixer-sfx-plan.md, not built; shortcuts panel has no Mixer view.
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
This batch: src/MixerPanel.jsx, src/App.css, src/mixView.js, tests/mixerParitySource.test.mjs, tests/mixView.test.mjs, tests/mixerViewWiringSource.test.mjs, tests/mixerZoomSource.test.mjs, tests/mixerFadeStripSource.test.mjs, retargeted mixerDragKindGuardSource/mixerFadeKeepSource/mixerFadeHandlesSource/mixerFadeDragSource/mixerLayoutWiringSource/mixerRemoveRepaintSource/mixerSnapWiringSource/mixerTimelineSource/mixerTrimHandlesSource/mixerDragOffsetSource tests, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md (explicit git add).