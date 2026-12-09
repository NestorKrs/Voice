# Voice handoff

Date: 2026-12-09 (batch 20261209-1b). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-sfx-engine-diagnosis.md, docs/mixer-sfx-lane-diagnosis.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/mixer-fade-live-diagnosis.md, docs/test-baseline.md, docs/mixer-timeline-diagnosis.md, docs/mixer-halt-notes.md.

## Version and git
- package.json: 0.2.225-beta. CHANGELOG checked 0.2.225-beta entry added.
- Backup counter: 0 (backup v0.2.225-beta made 2026-12-09).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (2026-12-09)
- Batch 20261209-1b (remainder of 20261209-1 split smaller): music drag-out crop, effects drag-out crop check, middle-mouse pan, handoff. Four tasks in order.
- Task 1: music block drag uses edgeCropMove (drag-out crop). The music block drag computes the move with edgeCropMove from the snapshot at pointerdown (offset0, trimStart0, trimEnd0, MIN_TRIM_SECONDS, dSec from pxToSec). Preview and commit set BOTH musicStartSec and trimStartSec in ONE commit through the existing music commit function (one history entry). trimDragLeft gets offsetMin 0. Ctrl snap keeps working on the resulting offset. Readout shows the offset and while cropping `crop <x> s` (two decimals). Non-finite result keeps old values. Existing negative offsets from old state or undo keep playing as now. Right edge: no crop; the preview is clamped to the committed mixSec. Tests: tests/mixerEdgeCropSource.test.mjs (source scan, each assertion able to fail): edgeCropMove called in music block drag; trimStartSec and offset written in one commit call; readout contains crop text; trimDragLeft called with offsetMin 0; block drag no longer clamps offset to -musicSec.
- Task 2: effects drag-out crop check (already implemented). The effects block drag already writes trimStartSec and offsetSec in one commitSfxRecord call from edgeCropMove and applies fitMove to the result. Verified by grep and source scan in tests/mixerEdgeCropSource.test.mjs.
- Task 3: middle-mouse pan. The lanes wrap gets onPointerDownCapture: when event.button === 1 it calls preventDefault and stopPropagation, starts a pan { pointerId, startX, view0 } on a separate ref midPanRef, sets pointer capture on the wrap and adds a grabbing cursor class. onPointerMove (while midPanRef matches the pointerId) pans the shared view with the same pan helper as the left-drag pan (panByPixels via setMixView from the snapshot view0), so ruler, all three lanes, playhead and blocks move together. onPointerUp and onPointerCancel clear midPanRef and the cursor class. onMouseDown and onAuxClick on the wrap call preventDefault for button 1 so browser autoscroll does not start. No block, handle, fade or trim handler runs for button 1 (capture handler stops propagation). At full view the pan does nothing. Left-button behaviour unchanged. Nothing is saved. Tests: tests/mixerMiddlePanSource.test.mjs (new; source scan): capture handler checks button === 1 and calls preventDefault/stopPropagation; midPanRef separate from dragRef/sfxDragRef; up/cancel both clear it; pan uses setMixView with snapshot; onMouseDown/onAuxClick prevent default for button 1; CSS has grabbing cursor rule once.
- Task 4: handoff docs updated (this file, docs/mixer-handoff.md, docs/mixer-sfx-plan.md, docs/mixer-plan.md).
- Version 0.2.223-beta -> 0.2.224-beta; one CHANGELOG entry; counter 2 -> 3.

## Verified
- npm test: 1766 pass, 0 fail.
- node --check: all .js/.mjs files pass; .jsx/.css not compilable here (owner's vship build is the real check).
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, drag feel, handle feel, audible fades, every geometry, pan feel, sound, ruler, panning to end, saved file.

## Owner must test live
1. Music drag-out crop: load voice 2 min + music 5 min; drag music block left past lane start; it crops (trimStart grows) and stops at lane start; drag right restores offset, left handle pulls trimStart back; Ctrl+Z restores crop in one step; ruler and playback reach end of music.
2. Effects drag-out crop: same test with an effect block; fitMove refuses a third overlapping row with exact message.
3. Middle-mouse pan: hold middle button and drag on lanes wrap; ruler, all three lanes, playhead and blocks pan together; no browser autoscroll circle; full view does nothing.
4. Fade triangles on effects look like music's; crop handles on every effect block >24px screen width; drop three effects at once end-to-end; third overlapping row refused with exact message.
5. Download mix equals timeline length (mixSec); Ctrl+Z restores crop in one step.
6. Duck, Loop, trim, fades, clip editor, Requests counter unchanged.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only, no Mixer view. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); Duck works in the live preview but may pump (first-pass timings attack 40, hold 400, release 500 ms, owner tunes by ear); the Mixer Download mix button exists (save dialog first, Settings WAV/MP3, one <name>-mix file) but its saved file is unproven live; a music file is chosen by clicking the empty music lane or dropping it (no Choose File button); no multi-clip or stem export; Loop repeats are not drawn on the strip; head centring numbers (1100px, 1500px) are a first pass; third (effects) lane built (drop/Add at voice rate, stacked rows, move/trim/fades/gain/Loop, engine setSfx, effects in Download mix) but known gaps: no snapping for effects; no waveform of loop repeats; setSfx reschedules effect sources on committed gain/fade change (short glitch while playing); Delete key not in shortcuts panel; effects ignore voice/music mute but have lane Duck (same envelope as music duck, owner tunes by ear) and lane Loop; clips decoded at voice rate and re-decoded on rate change; shortcuts panel has no Mixer view; no snapping for effects; no waveform of loop repeats; setSfx reschedules effect sources on gain/fade change (short glitch while playing); Delete key not in shortcuts panel.
- Geometry, audio and pointer behaviour proven only by source-scan tests; owner verifies live.
- Mixer drawing fix (0.2.225-beta, view from mix length in samples): drawing, the ruler, layout and the effect blocks are untested live; the owner's vship build and a live check are the real test.

## Open decisions
Push to Mixer and Open mix in clip editor (mono downmix?); markers inside the music for volume dips; when to remove Duck and Loop; push order of clips; MP3 export for the Mixer; saving mixer settings; the Mixer on phones; keep or remove the tools/mixer-*.mjs dev scripts; chunk-row memoization after a live lag measurement.

## Next steps in order
1. Owner runs the live list above, then commits (vship plus explicit docs git add lines).
2. Live-verify this batch's items and fix whatever fails.
3. Run carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/, tools/mixer-check-out/.
4. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.css, src/mixEngine.js, src/mixExport.js, src/mixTimeline.js, src/mixEdgeCrop.js, src/mixSfxLane.js, tests/mixTimeline.test.mjs, tests/mixEdgeCrop.test.mjs, tests/mixSfxLane.test.mjs, tests/mixerEdgeCropSource.test.mjs, tests/mixerMiddlePanSource.test.mjs, tests/mixerScopeMusicSource.test.mjs, tests/mixerZoomSource.test.mjs, tests/mixerExportSource.test.mjs, tests/mixerSfxExportSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs, tests/mixerEscapeSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerFadeStripSource.test.mjs, tests/mixerDragOffsetSource.test.mjs, tests/mixerDragKindGuardSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerPreviewSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs, tests/mixerEscapeSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerFadeStripSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-sfx-plan.md, docs/mixer-timeline-diagnosis.md, docs/mixer-halt-notes.md (vship stages src and tests; explicit git add lines for docs in report).