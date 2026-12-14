# Handoff

Date: 2026-12-14. Version: 0.2.308-beta. Backup counter: 7 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13). BACKUP DUE.

## What was done

Batch 20261213-14 (refactoring part 5: music block drag move + App catch dedupe), all 4 tasks DONE:

- Task 1 (read-only, DONE): docs/mixer-block-map.md (73 lines) maps the music block drag (onMusicPointerDown/Move/Up/Cancel plus the internal flushMusicDrag) and its shared refs/helpers; quirks preserved: no stopPropagation in the block handlers (unlike trim/fade), the final commit recomputes from startX and ignores the last pending.commit, up cancels the raf and nulls pending before committing, pan.fromMusic is never true.
- Task 2 (move, DONE): src/mixerGestures.js 401 -> 550 lines now exports createBlockDrag(deps) with the four onMusicPointer* handlers and the internal flushMusicDrag; handler bodies byte-identical to the panel originals (slice diff: only the flush helper moved inside the factory and the factory tail), no React/hooks/module state, refs pass as objects, panel values/helpers/constants (musicInfo, params, musicBlock, musicTrimNow, pxPerSec, setDragOffset, setSnapping, setTrimPreview, commitMusicClip, onMusicSeek, DRAG_THRESHOLD_PX, DRAG_COMMIT_MS) pass in deps, pure imports added: edgeCropMove from mixEdgeCrop.js and MIN_TRIM_SECONDS from mixTrim.js. MixerPanel.jsx 3972 -> 3845 lines: one destructure; the unmount raf effect, the double-click reset and the JSX wiring stay. 11 source-scan tests retargeted with the same assertions (mixerBoxOnlySfxSource, mixerDragKindGuardSource, mixerDragOffsetSource, mixerEdgeCropSource, mixerFadeKeepSource, mixerFrameCoalescingSource, mixerHistorySource, mixerSnapWiringSource, mixerViewWiringSource, mixerLayoutWiringSource, mixerPreviewSource); one file lost its unused sliceBetween helper. No new behaviour tests: the move added no behaviour.
- Task 3 (cleanup, DONE): App.jsx one reportProjectError helper (2388) and four call sites (2422/2437/2454/2470), same statements in the same order; no other file touched.
- Task 4 (docs, DONE): docs/refactor-handoff.md and this file updated; E3 now DONE; package.json 0.2.307 -> 0.2.308, one CHANGELOG line, backup counter 6 -> 7, docs/batch.md Status DONE.

## Verified here

- Baseline before Task 2: 2299 pass, 0 fail. After Task 2: 2298 pass, 1 fail (the 16 expected source-scan failures from the move). After retargeting all 11 files: 2299 pass, 0 fail. After Task 3: 2299 pass, 0 fail. Final full npm test: 2299 pass, 0 fail (10 suites). node --check clean on src/mixerGestures.js. Move proof: diff of the panel's original 2976-3106 against the factory's flush+handlers shows only the flush helper moved inside the factory and the factory tail; the four handler bodies are byte-identical. MixerPanel.jsx has no leftover onMusicPointer*/flushMusicDrag declaration (grep: 0 hits outside the destructure and JSX wiring). App.jsx helper is defined at 2388 before all four call sites. The .jsx cannot be compiled here and drag feel cannot be proven here: the owner's vship build and live drag are the real checks.

## Owner must test live

1. Drag the music block at full view and zoomed, both directions; the block moves and the offset/trim readout follow; dragging left past the lane start crops the left edge (trim start grows) instead of wrapping.
2. Ctrl+ drag snaps the offset to 0 at the lane start; no snap without Ctrl; one Undo restores one drag; double-click inside the block resets the offset, outside shows full view.
3. Click inside the block seeks; click outside the block does nothing; cancel (Esc/pointer cancel) drops the preview and commits nothing; a fast drag still commits the pointer position on up, not the last throttled commit.
4. Trim, fade, playhead, SFX block/trim/fade and the box-select logic unchanged; the unmount effect still cancels a pending block-drag frame.
5. Console open with no errors; React DevTools Profiler shows the same commit rate while dragging as before the move.
6. Carried over from batch 20261213-13: fade handles, trim drag, playhead drag and double-click reset unchanged (see items 1-4); the build/lint run and any hits pasted by the owner.
7. Carried over from batch 20261213-12: the seek bar, elapsed time and active row progress move smoothly while playing with no other row moving; Stop, Previous, Next, chunk-row click, Space and arrow keys behave as before; seeking while paused shows the right time; provider/voice/text changes reset the bar to 0.
8. Carried over from batch 20261213-11: trim from both ends at full view and zoomed; Ctrl snap at 0 and at the voice end, no snap without Ctrl; trim to the minimum stops there; one Undo restores one trim.

## Known bugs

- None known in code. Unproven until live: the whole Task 2 wiring in the built app (no build, no browser here), the Task 3 helper wiring, and the carried-over trim/progress items above.
- docs/refactor-plan.md names drawSfx and waveformDraw.js where the batches said drawSfxLane and clipDraw.js; the batch text won, the plan is stale there. docs/plan.md still describes the old Web Audio player and one model. docs/codebase-map.md is stale at 0.2.218 (see docs/hygiene-audit.md section H).

## Open decisions

None blocking. E4 (extract the reader panel, last) is the only refactor step left, after the owner's live checks.

## Next steps

1. Run the vship build/lint and paste any hits; fix any real hit. Live-check items 1-8 above, then commit (vship for code, vdocs for docs).
2. Then E4 (reader panel extraction) last.

## Files not yet committed

src/MixerPanel.jsx, src/mixerGestures.js, src/App.jsx, tests/mixerBoxOnlySfxSource.test.mjs, tests/mixerDragKindGuardSource.test.mjs, tests/mixerDragOffsetSource.test.mjs, tests/mixerEdgeCropSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerFrameCoalescingSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerSnapWiringSource.test.mjs, tests/mixerViewWiringSource.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerPreviewSource.test.mjs, docs/mixer-block-map.md (new), docs/refactor-handoff.md, docs/handoff.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md.

## Task log (latest)

- 2026-12-14 batch 20261213-14 (0.2.308-beta): Task 1 docs/mixer-block-map (73 lines), Task 2 createBlockDrag (MixerPanel 3972 -> 3845, mixerGestures 401 -> 550, 11 source scans retargeted, no new behaviour tests), Task 3 reportProjectError helper (App.jsx 3172 -> 3167, 4 call sites), Task 4 handoffs; bookkeeping 0.2.308-beta/counter 7; full npm test 2299 pass, 0 fail. Live drag behaviour UNPROVEN (no build, no browser).
- 2026-12-14 batch 20261213-13 (0.2.307-beta): Task 1 mixer-fade-map (69 lines), Task 2 createFadeDrag (MixerPanel 4058 -> 3972, mixerGestures 297 -> 401, 11 new behaviour tests, 8 source retargets), Task 3 hygiene-audit (60 lines), Task 4 handoffs; bookkeeping 0.2.307-beta/counter 6; full npm test 2299 pass, 0 fail. Live drag behaviour UNPROVEN (no build, no browser).
- 2026-12-13 batch 20261213-12 (0.2.306-beta): Task 1 app-progress-map (45 lines), Task 2 resetSchedToIdle (5 sites, App.jsx 3098 -> 3172 with Task 3), Task 3 progressStore subscription, Task 4 handoffs; bookkeeping 0.2.306-beta/counter 5; full npm test 2288 pass, 0 fail. Live behaviour and render counts UNPROVEN (no build, no browser).