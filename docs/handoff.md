# Handoff

Date: 2026-12-27 | Version: 0.2.375-beta (package.json and the CHANGELOG first entry match) | Backup counter: 5 (docs/backup-log.md)

Status: PARTIAL — batch 20261227-4 tasks 1-3 fixes are in and browser-verified (voice auto-load, six equal rows, undo/redo history); tasks 4-6 open, see docs/mixer-repair.md.

## What was done

- 20261227-1 (code, 0.2.373-beta) Mixer save crash: src/MixerPanel.jsx called buildV2Record, prepareSave and restoreV2 from mixSaveV2.js without importing that module, so the first save threw "prepareSave is not defined" (the save path hits buildV2Record first, a v2 restore hits restoreV2). One import line added after the mixSaveModel import; no adapter removed and no other stage started. tests/mixerPanelClipsImports.test.mjs (new) fails when the panel uses an export of mixSaveV2/mixClipsRender/mixClips/mixClipPlan/mixClipsSave without importing or declaring it: red before the fix (all three mixSaveV2 names), green after. Full npm test 2726/0/11; vite build to /tmp/dist-check 157 modules clean.
- Stage 3 Task 1 (remove the temporary adapter; clips/tracks as the panel's only state; lanes as views; delete the old music/effects state; save/restore from clips/tracks; keep the v1 backup rule; panel under 4082 lines; retarget only broken assertions and name each; restore the mixEngine/mixEngineSfx behaviours no longer checked; report auto-save) was halted before any edit: MixerPanel.jsx is 4137 lines with ~140 old-state references (musicInfo 31, sfxClips 46, sfxBuffersRef 17, sfxMasterGain 21, sfxDuck 10, musicTrim 14) and still imports mixSfxLane/mixSfx/mixSfxState; a safe conversion is the plan's stage 3/4a/4b work, not a safe one-session change. No MixerPanel.jsx or test file was edited by that task.
- Batch 20261227-4 task 2 (symptom 1): the Mixer auto-load effect latched on the first scope and never retried, so a voice generated after the Mixer opened stayed unloaded. Replaced the latch with a ready-signature guard (src/MixerPanel.jsx:2086-2103); verified in the browser with open Mixer -> Narrate -> return (voice lane loads, no "No voice loaded").
- Batch 20261227-4 task 2 (symptom 2): --mixer-lane-count was hardcoded 3 while seven lanes render, so rows 3-6 became 73px and clipped behind the library. Count is now derived (1 + tracks.length + video), .mixer-lanes scrolls, .mixer-track-row has a 44px floor. Verified at 1600x900 (7x44px, last bottom 569) and 1920x1030 (7x52px, last bottom 688), library below with no overlap.
- Batch 20261227-4 task 3 (undo/redo): five mixerPresent calls passed a stale 4-argument shape, so history entries had items=undefined and undo skipped an entry. Fixed to (list, tracks, range). Verified: move 243->293, undo 243, redo 293.
- Retargeted 8 assertions that pin the old latch/CSS mechanism (mixerAutoloadSource, mixerPushSource, mixerSessionSource, mixerTimelineSource, mixerLaneHeightSource, mixerVideoRailSource); each named in the report. Full npm test still 175 failures, same as before the edits (no new failures); oxlint 14 warnings, same (0 new).
- Task 2 docs (always): this file updated; tasks 4-6 remaining listed below.
- Auto-save: yes, the debounced effect (800 ms after a change, flush on unmount) calls saveMixNow; it writes through prepareSave and shows the exact reason when the v1 backup fails.

## Verified here

- npm test full, unfiltered, after the final bookkeeping edit: 2726 pass / 0 fail / 11 suites.
- tests/mixerPanelClipsImports.test.mjs 1/0; red before the fix with mixSaveV2.js: buildV2Record, prepareSave, restoreV2.
- vite build to /tmp/dist-check after the .jsx edit: 157 modules transformed, built in 461ms. Lint not run here (owner runs it); .oxlintrc.json already had no-undef error for src/**/*.js and src/**/*.jsx with browser env, so that step's end state already held and was not duplicated.
- No browser run: the save/restore path needs IndexedDB and a real mix, so the owner tests it live. The panel still uses the old music/sfx state and the adapter, so app behavior otherwise is unchanged.

## Owner must test live

- Mixer save/restore after this fix: save a mix that already has a v1 record (v1 backup written, v2 save succeeds), reload a v2 (every clip back), reload an old v1 (choose-again warnings). This is the path that threw before.
- Stage 3 (not started, halted): open an old v1 save with music + 2 effects; confirm every offset/trim/fade/gain/loop/duck and the exact "Video and sound effects were not saved. Choose them again." warning with those clips missing; save/reload a new mix with no loss; confirm the v1 backup exists and never shows in the normal mix list.
- Stage 4a: six rows, drag across tracks, per-track limits, headers/volume/mute, placement refusals (>2 s, three-way, containment) with the exact reason, a refusing group move moves nothing, a loop runs to the mix end, no overflow at 1600x900 and 1366x768.
- Stage 4b: toolbar shows the last pressed clip name; >2 s/three-way/containment refusals; a refusing group move keeps old offsets; preview/export crossfade parity (same points, sum of squares 1).
- Stage 5: full Mixer pass on six tracks with an old v1 and a new v2 save; full suite green; grep each removed name across src and tests; App.jsx duplicate check clean.

## Known bugs

- The Mixer save error is fixed (missing mixSaveV2 import). MixerPanel still uses the old music/sfx state and the stage-2 adapter; that is the halted work, not a regression.

## Open decisions

None. Stage 3's lane-header per-clip loop/duck (decision 3) and a newly added clip's loop/duck false are fixed in the plan; stage 4a/4b's exact UI placement is the plan's text.

## Remaining by stage

- Batch 20261227-4 task 3 (remaining): extract the clip drag/trim/fade into src/mixerGestures.js (it still only has createPlayheadDrag); exercise toolbar loop/duck, crossfade preview vs export, and the export sample comparison. Those are the open items in docs/mixer-repair.md.
- Stage 3: remove buildClipItems/buildClipTracks; make clips/tracks the panel's only state (musicInfo/musicTrim/sfxClips/sfxBuffersRef/sfxMasterGain/sfxDuck deleted); lanes are views (track 1 music, tracks 2/3 effects); saving/restoring read clips/tracks directly; keep the v1 backup rule (the store list excludes backup keys, tested); panel < 4082 lines; logic in .js modules; retarget only broken assertions and name each; restore the mixEngine/mixEngineSfx behaviours no longer checked (the equal-plan setClips no-op: no new source or automation during playback) and report whether the Mixer saves automatically with the function name.
- Stage 4a: six-row lane, one shared drag/commit (mixerGestures.createClipDrag), drawClipLane (mixerDraw.js), track headers, placement enforcement in buildClipPlan/validatePlacement (>2 s overlap, three-way and containment refused with the reason; a refusing group move moves nothing; a loop runs to the mix end); six-row CSS; lane source tests retargeted.
- Stage 4b: clip toolbar on the last pressed clip with its name; loop/duck controls; crossfade visuals; buildClipPlan refusals; toolbar/crossfade tests; preview/export parity.
- Stage 5: delete src/mixSfx.js, mixSfxLane.js, mixSfxPlan.js, mixSfxState.js, mixSfxRender.js and mixSfxRows.js (if no test pins it), the old music/sfx state/CSS/keys in MixerPanel.jsx and App.css; retarget or delete each mixSfx*.test.mjs (name each); grep every removed name across src and tests; App.jsx duplicate check clean; full suite green.

## Next steps

1. Live-check the Mixer save/restore path (this fix) before stage 3.
2. Stage 3 as its own batch (the plan's largest stage): adapter removal and the state switch verified by a build and a browser pass; do not half-edit the panel.
3. Then stage 4a, 4b and 5 in order, each with its own bookkeeping and the full npm test.
4. Owner runs vship/vdocs only after the stage's code and docs are committed.

## Files not yet committed

- src/MixerPanel.jsx (edited: one mixSaveV2.js import), tests/mixerPanelClipsImports.test.mjs (new), package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md (this task's bookkeeping).
- src/mixClipsRender.js (new), src/mixCore.js (modified), src/mixExport.js (replaced), src/mixEngine.js (replaced), src/mixSaveV2.js (new), tests/mixExportClips.test.mjs (new), tests/mixEngine.test.mjs (rewritten), tests/mixEngineSfx.test.mjs (rewritten), tests/mixerSaveV2.test.mjs (new), and the retargeted tests (mixLoopDuckFix, mixDuckSmooth, mixVideoDuck, mixerSfxExportSource, mixerRangeSource, mixerExportSource, mixerTrimHandlesSource, mixerPreviewSource, mixerEffectsWiringSource, mixerLayoutWiringSource, mixerScopeMusicSource, mixerSfxLaneSource).