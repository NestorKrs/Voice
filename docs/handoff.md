# Handoff

Date: 2026-12-14. Version: 0.2.307-beta. Backup counter: 6 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13). BACKUP DUE.

## What was done

Batch 20261213-13 (refactoring part 4: fade drag move + dead-code audit), all 4 tasks DONE:

- Task 1 (read-only, DONE): docs/mixer-fade-map.md (69 lines) maps the music fade drag (onFadeHandleDown/Move/Up/Cancel in MixerPanel.jsx) and its shared refs/helpers; quirks preserved: capture before the zero-rate early return, and the redundant ternary in the move guard.
- Task 2 (move, DONE): src/mixerGestures.js 297 -> 401 lines now exports createFadeDrag(deps); bodies byte-identical to the panel originals (slice diff clean), refs pass as objects, pure imports (fadeDrag, pxToSec, trimmedSeconds) live in the new file. MixerPanel.jsx 4058 -> 3972 lines; double-click fade reset and JSX unchanged. 11 new fade behaviour tests in tests/mixerGestures.test.mjs (34 total there). 8 source scans retargeted with the same assertions: mixerFadeDragSource, mixerFadeHandlesSource, mixerEffectsWiringSource, mixerDragKindGuardSource, mixerLayoutWiringSource (musicBlock end anchor), mixerFadeKeepSource (musicBlock end anchor), mixerSnapWiringSource, mixerHistorySource.
- Task 3 (read-only audit, DONE): docs/hygiene-audit.md (60 lines). No unimported exports in the audited modules; CHANGELOG 0.2.280..306 complete and newest-first; one 8-line catch block duplicated 4x in App.jsx (2414/2432/2452/2471); docs/codebase-map.md stale at 0.2.218; lint count UNPROVEN (handoff names none). Proposal: catch helper, codebase-map stamp/refresh, redundant-ternary cleanup, plus an SFX redraw counter measurement.
- Task 4 (docs, DONE): docs/refactor-handoff.md and this file updated; E3 now playhead+trim+fade done, music block drag left.
- Bookkeeping: one PATCH bump 0.2.306-beta -> 0.2.307-beta, one CHANGELOG entry (one line for the one code task), counter 5 -> 6. docs/batch.md Status set to DONE at the end of the run.

## Verified here

- Baseline before Task 2: 2288 pass, 0 fail. After Task 2: 2299 pass, 0 fail. Final full npm test after bookkeeping: 2299 pass, 0 fail (10 suites), tee'd to the review packet log. node --check clean on src/mixerGestures.js and every changed test file. MixerPanel.jsx duplicate check: no output. createFadeDrag defined (src/mixerGestures.js:301), imported (src/MixerPanel.jsx:39), called (src/MixerPanel.jsx:2500); handler slices in the new file are byte-identical to the /tmp before-copies. The .jsx cannot be compiled here and drag feel cannot be proven here: the owner's vship build and live drag are the real checks.

## Owner must test live

1. Drag the fade in handle and the fade out handle at full view and zoomed; the grow directions are unchanged (fade in grows right, fade out grows left).
2. Fades clamp to the clip length minus the other fade; one Undo restores one fade; double-click resets a fade.
3. Trim, music block drag and playhead drag unchanged.
4. Console open with no errors.
5. Carried over from batch 20261213-12: the seek bar, elapsed time and active row progress move smoothly while playing with no other row moving; Stop, Previous, Next, chunk-row click, Space and arrow keys behave as before (arrows nudge from the live position); seeking while paused shows the right time; provider/voice/text changes reset the bar to 0; React DevTools Profiler shows far fewer App commits per second while playing.
6. Carried over from batch 20261213-11 (trim drag, still unproven live): trim from both ends at full view and zoomed; Ctrl snap at 0 and at the voice end, no snap without Ctrl; trim to the minimum stops there; one Undo restores one trim; double-click trim reset unchanged.
7. Carried over from batch 20261213-10/11/12 fade items: fade handles, music block drag, playhead drag and double-click trim reset unchanged (see items 1-3 above).

## Known bugs

- None known in code. Unproven until live: the whole Task 2 wiring in the built app (no build, no browser here) and the carried-over trim/progress items above.
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model. docs/codebase-map.md is stale at 0.2.218 (see docs/hygiene-audit.md section H).

## Open decisions

None blocking. The E3 remainder (music block drag) is its own batch after the live check. E4 (extract reader panel, last) follows.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit. Live-check items 1-7 above, then commit (vship for code, vdocs for docs).
2. Then the music block drag as its own batch, then E4 last.

## Files not yet committed

src/MixerPanel.jsx, src/mixerGestures.js, tests/mixerGestures.test.mjs, tests/mixerFadeDragSource.test.mjs, tests/mixerFadeHandlesSource.test.mjs, tests/mixerEffectsWiringSource.test.mjs, tests/mixerDragKindGuardSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerSnapWiringSource.test.mjs, tests/mixerHistorySource.test.mjs, docs/mixer-fade-map.md (new), docs/hygiene-audit.md (new), docs/refactor-handoff.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md.

## Task log (latest)

- 2026-12-14 batch 20261213-13 (0.2.307-beta): Task 1 mixer-fade-map (69 lines), Task 2 createFadeDrag (MixerPanel 4058 -> 3972, mixerGestures 297 -> 401, 11 new behaviour tests, 8 source retargets), Task 3 hygiene-audit (60 lines), Task 4 handoffs; bookkeeping 0.2.307-beta/counter 6; full npm test 2299 pass, 0 fail. Live drag behaviour UNPROVEN (no build, no browser).
- 2026-12-13 batch 20261213-12 (0.2.306-beta): Task 1 app-progress-map (45 lines), Task 2 resetSchedToIdle (5 sites, App.jsx 3098 -> 3172 with Task 3), Task 3 progressStore subscription, Task 4 handoffs; bookkeeping 0.2.306-beta/counter 5; full npm test 2288 pass, 0 fail. Live behaviour and render counts UNPROVEN (no build, no browser).
- 2026-12-13 batch 20261213-11 (0.2.305-beta): Task 1 trim map (docs/mixer-trim-map.md, 73 lines), Task 2 trim drag into src/mixerGestures.js createTrimDrag (MixerPanel 4203 -> 4058, 13 new behaviour tests, 7 source retargets), Task 3 handoffs; bookkeeping 0.2.305-beta/counter 4; full npm test 2278 pass, 0 fail. Live trim UNPROVEN (no build, no browser).
