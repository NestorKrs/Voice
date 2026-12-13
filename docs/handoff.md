# Handoff

Version: 0.2.301-beta (2026-12-13). Backup counter: 0 in docs/backup-log.md. Last backup v0.2.301-beta (2026-12-13).

## State

- Clip wheel zoom fix (0.2.301-beta): ClipEditor.jsx wheel handler passed base.span / wheelFactor(deltaY) as the zoomAt factor, collapsing every tick to the 256-sample minimum; now passes wheelFactor(deltaY) like the Mixer wheel. tests/clipEditorFrameQueueSource.test.mjs pins the correct form. Pre-existing bug, not from batch 20261213-9 (same line in the before-copy). docs/clip-editor-handoff.md deliberately NOT updated, per review t_995a56d7 scope ruling.
- Batch 20261213-9 DONE (0.2.300-beta, refactor part 1, pure moves only): Task 1 the Mixer voice, music, ruler and SFX canvas drawing moved unchanged into src/mixerDraw.js (drawVoiceLane/drawMusicLane/drawRuler/drawSfxLane, 107 lines); effects, deps and canvas sizing stay in MixerPanel.jsx (4359 -> 4266 lines). Task 2 the clip editor waveform drawing moved unchanged into src/clipDraw.js (drawWaveform, 147 lines); the effect and deps stay in ClipEditor.jsx (1753 -> 1624 lines). Task 3 AGENTS.md rule 3a: every move, split or speed task must update docs/refactor-handoff.md before its report. Task 4 docs/refactor-handoff.md and this file updated.
- 2 new behaviour tests with a recording fake ctx: tests/mixerDraw.test.mjs (13: empty/normal/zoomed for voice, music, ruler, SFX), tests/clipDraw.test.mjs (8: empty, normal, zoomed, markers, fades, drag preview, slice hover). 7 existing source scans retargeted to the new files with the same assertions: tests/clipEditorSource.test.mjs, tests/mixerDrawFix.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerTimelineSource.test.mjs, tests/mixerViewWiringSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs. Full npm test 2251 pass, 0 fail.
- Diff proof: normalised (indent-stripped) old-vs-new drawing bodies are identical except parameter names (info/peaks/samples/offsets/view passed in), the Mixer music trim/offset/view values now computed at the call site, and clipDraw inlining snapIf's definition. Nothing else changed.
- Earlier state unchanged (0.2.299-beta and below): see CHANGELOG.md.

## Verified here

- Full npm test: 2251 pass, 0 fail. node --check clean on src/mixerDraw.js, src/clipDraw.js and the new/retargeted test files (run in this session). App.jsx duplicate check: NOT RUN, no App.jsx change and no new component-level const there. The .jsx files cannot be compiled here, so the owner's vship build is the real check; speed/visual parity is UNPROVEN in the sandbox (no build, no browser).

## Owner must test live

1. Mixer waveforms, ruler and SFX blocks at full and zoomed view: voice peaks only in the voice fraction, music block at its offset with the trim, ruler ticks/labels, each SFX block from its trim; empty voice/music/SFX lanes clear correctly.
2. Clip editor mouse-wheel zoom (zoom in and out by wheel, anchored at the cursor; double-click still shows all), waveform, cut lines, fade ramps and handles, Zoom out button: markers (selected accent), drag preview label, slice hover (with and without Shift snap), fade triangles, chunk separator lines; zoomed view clips off-screen lines as before.
3. Run npm run lint and paste the summary (new modules and removed panel imports: peaksForRange/peakWindow/rulerTicks/hasAnyFade left MixerPanel/ClipEditor).

## Known gaps / Unsure

- The batch named the SFX helper drawSfxLane and clipDraw.js; docs/refactor-plan.md said drawSfx and waveformDraw.js. The batch text won; the plan is stale there.
- In drawMusicLane the trim/offset/view are computed at the call site even when music is empty (pure reads, no drawing change); the helper still clears first and returns on empty info.
- Source counts in docs/refactor-handoff.md move with every new test file.

## Open decisions

None blocking. E3 (Mixer gesture hook) is next only after the live checks above.

## Next steps

1. Run npm run lint and paste the summary; fix any real hit.
2. Run the live checks 1-2 above, paste any issue, then commit (vship with the batch line; vdocs for docs).
3. Run E3 from docs/refactor-handoff.md (MixerPanel gesture hook, playhead drag first), then live-check it.

## Files not yet committed

src/mixerDraw.js (new), src/clipDraw.js (new), src/MixerPanel.jsx, src/ClipEditor.jsx, tests/mixerDraw.test.mjs (new), tests/clipDraw.test.mjs (new), tests/clipEditorSource.test.mjs, tests/mixerDrawFix.test.mjs, tests/mixerLayoutWiringSource.test.mjs, tests/mixerTimelineSource.test.mjs, tests/mixerViewWiringSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerRemoveRepaintSource.test.mjs, tests/clipEditorFrameQueueSource.test.mjs, AGENTS.md, docs/refactor-handoff.md, docs/handoff.md, docs/batch.md, docs/backup-log.md, package.json, CHANGELOG.md.

## Task log (latest)

- 2026-12-13 backup done (v0.2.301-beta): backup-log counter reset to 0 with a v0.2.301-beta row; this file counter line updated. Docs only.

- 2026-12-13 clip wheel zoom fix (0.2.301-beta): one-expression factor fix in ClipEditor.jsx plus a source pin in tests/clipEditorFrameQueueSource.test.mjs; targeted 18 pass (frame-queue + clipView). Backup counter 6, BACKUP DUE.
- 2026-12-13 batch 20261213-9 (0.2.300-beta): pure-move refactor part 1 - Mixer canvas drawing into src/mixerDraw.js and clip waveform into src/clipDraw.js, effects/deps/sizing unchanged; AGENTS.md rule 3a (refactor-handoff update per move/split/speed task); 2 new fake-ctx behaviour tests (21 tests), 7 source scans retargeted; MixerPanel 4359 -> 4266, ClipEditor 1753 -> 1624; full npm test 2251/0; JSX not compiled, lint/live unverified here. Backup counter 5, BACKUP DUE.
- 2026-12-13 batch 20261213-8 (0.2.297-beta): clip editor playhead/timer per-frame refs; drag coalescing; memoized ChunkRow. Unchanged.
- 2026-12-13 console-error fix (0.2.299-beta): video volume clamp and native non-passive ctrl+wheel listeners. Unchanged.
