# Handoff

Date: 2026-12-13. Version: 0.2.305-beta. Backup counter: 4 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13). BACKUP DUE.

## What was done

- Batch 20261213-11 (0.2.305-beta, refactor part 3): the batch expected 0.2.302-beta; package.json said 0.2.304-beta, so the real version was bumped to 0.2.305-beta. Task 1 wrote docs/mixer-trim-map.md (73 lines) mapping the trim drag, its identifiers, shared refs and the tests that slice it. Task 2 moved the music trim drag unchanged into src/mixerGestures.js: createTrimDrag(deps) returns onTrimHandleDown/Move/Up/Cancel with bodies byte-identical to the MixerPanel.jsx originals (slice diff clean); refs pass as objects, panel values and setters/helpers pass in deps, pure imports live in the new file, no React/hooks/module state, createPlayheadDrag unchanged. MixerPanel.jsx 4203 -> 4058 lines; the call sits where the handlers were, the double-click reset and all JSX stay. 13 new trim behaviour tests in tests/mixerGestures.test.mjs (23 total there); 7 source scans retargeted to mixerGestures.js with the same assertions (mixerTrimHandlesSource, mixerDragKindGuardSource, mixerLayoutWiringSource, mixerFadeKeepSource, mixerSnapWiringSource, mixerHistorySource, mixerViewWiringSource). Task 3 updated docs/refactor-handoff.md (E3: playhead and trim done, fade drag and music block drag left; next step owner live check, then fade drag as its own batch) and this file.
- Bookkeeping: one PATCH bump 0.2.304-beta -> 0.2.305-beta, one CHANGELOG entry (code task only), docs/backup-log.md counter 3 -> 4. docs/batch.md Status set at the end of the batch run.

## Verified here

- Baseline before Task 2 (0.2.304-beta): 2265 pass, 0 fail. Final full npm test after bookkeeping: 2278 pass, 0 fail (10 suites), tee'd to the review packet log. node --check clean on src/mixerGestures.js and every changed test file. MixerPanel.jsx duplicate-declaration check clean (no output before "dup check done"). createTrimDrag is defined (mixerGestures.js:139), imported (MixerPanel.jsx:39) and called (MixerPanel.jsx:2602); the four handler names are used by the unchanged JSX (MixerPanel.jsx:3821-3835). The .jsx cannot be compiled here, so the owner's vship build is the real check; drag feel is UNPROVEN (no build, no browser).

## Owner must test live

1. Trim from both ends at full view and zoomed; the block follows the trim and the offset readout moves with the left handle.
2. Ctrl snap: left edge snaps to 0, right edge snaps to the voice end; without Ctrl nothing snaps.
3. Trim to the shortest length at both ends; it stops at the minimum.
4. One Undo restores one trim (one release, one history step).
5. Fade handles, music block drag and playhead drag unchanged; double-click trim reset unchanged.
6. Console open with no errors.

## Known bugs

- None known in code. Unproven until live: the moved trim drag's feel in the built app (the handler bodies are unchanged, the wiring is new).
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model.
- Source counts in docs/refactor-handoff.md move with every new test file.

## Open decisions

None blocking. The E3 remainder (fade drag, then music block drag) is its own batch after the live check.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit.
2. Live-check the trim list above, then commit (vship for code, vdocs for docs).
3. Then the fade drag as its own batch, then E4.

## Files not yet committed

src/MixerPanel.jsx, src/mixerGestures.js, tests/mixerGestures.test.mjs, tests/mixerTrimHandlesSource.test.mjs, tests/mixerDragKindGuardSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerSnapWiringSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerViewWiringSource.test.mjs, docs/mixer-trim-map.md (new), docs/refactor-handoff.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md.

## Task log (latest)

- 2026-12-13 batch 20261213-11 (0.2.305-beta): Task 1 trim map (docs/mixer-trim-map.md, 73 lines), Task 2 trim drag into src/mixerGestures.js createTrimDrag (MixerPanel 4203 -> 4058, mixerGestures 131 -> 297, 13 new behaviour tests, 7 source retargets), Task 3 handoffs; bookkeeping 0.2.305-beta/counter 4; full npm test 2278 pass, 0 fail. Live trim UNPROVEN (no build, no browser).
- 2026-12-13 Mixer box-select marquee fix (0.2.304-beta): cancelBox now calls setBoxRect(null) before its early return (src/MixerPanel.jsx:549-557), so a scrub that cancels a box-select clears the marquee instead of leaving it visible; the 0.2.303 items 1-3 re-verified (3 source tests pass, full npm test 2264 pass, 0 fail). Live marquee/scrub UNPROVEN (no browser).
- 2026-12-13 Mixer SFX selection/drag fix (0.2.303-beta): clicking the only selected SFX block now deselects it and clicking another selects it (src/MixerPanel.jsx:3816), isScrubTarget excludes .mixer-sfx-block/.mixer-music-block (:3107), and starting a scrub cancels the document box gesture via boxCancelRef (:171, :547, :3118). New tests/mixerSfxSelectSource.test.mjs (3). Full npm test 2264 pass, 0 fail. before-copies MISSING (edits made before copying). Live click/drag UNPROVEN (no browser).
- 2026-12-13 batch 20261213-10 (0.2.302-beta): Task 1 map (docs/mixer-playhead-map.md, 80 lines), Task 2 playhead drag into src/mixerGestures.js (MixerPanel 4267 -> 4190, new test 10, source retarget), bookkeeping 0.2.302-beta/counter 1; full npm test 2261 pass, 0 fail. Task 3 handoffs written; docs/batch.md Status: DONE.
- 2026-12-13 good night wrap-up (0.2.301-beta): this file rewritten whole; npm test 2251 pass, 0 fail; changelog range 0.2.296-0.2.301 checked, no gaps; counter 0 after backup v0.2.301-beta.
