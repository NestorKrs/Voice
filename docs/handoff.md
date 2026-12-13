# Handoff

Date: 2026-12-13. Version: 0.2.304-beta. Backup counter: 3 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13). BACKUP DUE.

## What was done

- Batch 20261213-10 (0.2.302-beta, refactor part 2): Task 1 wrote docs/mixer-playhead-map.md (80 lines) mapping the drag, its identifiers, the tests that slice it and the move list (seekEngineAt and the four handlers move; laneBox, paintPlayhead and the four ruler dispatchers are shared). Task 2 moved the playhead drag unchanged into src/mixerGestures.js (createPlayheadDrag(deps), 131 lines: the four handlers plus playheadTimeAt and seekEngineAt, same names and bodies, no React/hooks/module state); MixerPanel.jsx 4267 -> 4190. paintPlayhead and laneBox stay in the component and are passed in (the playback loop paints every frame; pan/range/seekAt share laneBox). The ruler JSX and the lanes capture are untouched. New tests/mixerGestures.test.mjs (10 behaviour tests with fake refs, events and rAF spies: guards, capture, coalescing, clamp ends in full and zoomed views, commit/resume, click vs drag, cancel, pending frame). tests/mixerPlayheadDragSource.test.mjs retargeted to the new file for the three handler slices with the same assertions; its paint slice is anchored on the next panel declaration (const onRulerDown) because the moved handlers no longer follow paintPlayhead there.
- Bookkeeping: package.json 0.2.301-beta -> 0.2.302-beta (the batch expected 0.2.300-beta; the real version was used), one CHANGELOG entry, docs/backup-log.md counter 0 -> 1. docs/batch.md Status: DONE.

## Verified here

- Full npm test at this wrap-up: 2264 pass, 0 fail (10 suites). node --check clean on src/mixerGestures.js and the test files. MixerPanel.jsx duplicate-declaration check clean (no output before "dup check done"). createPlayheadDrag is defined (mixerGestures.js:8), imported (MixerPanel.jsx:39) and called (MixerPanel.jsx:2895); grep for playheadTimeAt/seekEngineAt in MixerPanel exits 1 (no dangling read). The .jsx cannot be compiled here, so the owner's vship build is the real check; drag feel and visual parity are UNPROVEN (no build, no browser).

## Owner must test live

1. Drag the playhead at full view and zoomed; drag while playing and while paused; drag past both ends; release outside the window; timer and playhead stay together; click-to-seek, music drag, trim, fade and wheel zoom unchanged; console open with no errors.

## Known bugs

- None known in code. Unproven until live: the moved drag's feel in the built app (the handler bodies are unchanged, the wiring is new).
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model.
- Source counts in docs/refactor-handoff.md move with every new test file.

## Open decisions

None blocking. The E3 remainder (trim/fade drag) is its own task after the live check.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit.
2. Live-check the scrub list above, then commit (vship for code, vdocs for docs).
3. Then the trim/fade drag as its own batch, then E4.

## Files not yet committed

src/MixerPanel.jsx, src/mixerGestures.js (new), tests/mixerGestures.test.mjs (new), tests/mixerPlayheadDragSource.test.mjs, docs/mixer-playhead-map.md (new), docs/refactor-handoff.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md.

## Task log (latest)

- 2026-12-13 Mixer SFX selection/drag fix (0.2.303-beta): clicking the only selected SFX block now deselects it and clicking another selects it (src/MixerPanel.jsx:3816), isScrubTarget excludes .mixer-sfx-block/.mixer-music-block (:3107), and starting a scrub cancels the document box gesture via boxCancelRef (:171, :547, :3118). New tests/mixerSfxSelectSource.test.mjs (3). Full npm test 2264 pass, 0 fail. before-copies MISSING (edits made before copying). Live click/drag UNPROVEN (no browser).
- 2026-12-13 Mixer box-select marquee fix (0.2.304-beta): cancelBox now calls setBoxRect(null) before its early return (src/MixerPanel.jsx:549-557), so a scrub that cancels a box-select clears the marquee instead of leaving it visible; the 0.2.303 items 1-3 re-verified (3 source tests pass, full npm test 2264 pass, 0 fail). Live marquee/scrub UNPROVEN (no browser).
- 2026-12-13 good night wrap-up (0.2.301-beta): this file rewritten whole; npm test 2251 pass, 0 fail; changelog range 0.2.296-0.2.301 checked, no gaps; counter 0 after backup v0.2.301-beta.
- 2026-12-13 batch 20261213-10 (0.2.302-beta): Task 1 map (docs/mixer-playhead-map.md, 80 lines), Task 2 playhead drag into src/mixerGestures.js (MixerPanel 4267 -> 4190, new test 10, source retarget), bookkeeping 0.2.302-beta/counter 1; full npm test 2261 pass, 0 fail. Task 3 handoffs written; docs/batch.md Status: DONE.
- 2026-12-13 clip wheel zoom fix (0.2.301-beta, review t_5a444779 PASS): ClipEditor.jsx:835 factor fix. docs/clip-editor-handoff.md deliberately NOT updated, per the review scope ruling.
- 2026-12-13 batch 20261213-9 (0.2.300-beta): pure-move refactor part 1; review t_995a56d7 FIX then fixed (clip-editor-handoff revert, card t_c60e5b69).
- 2026-12-13 batch 20261213-8 (0.2.297-beta): clip editor playhead/timer per-frame refs; drag coalescing; memoized ChunkRow. Unchanged.