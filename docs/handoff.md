# Handoff

Date: 2026-12-30 | Version: 0.2.397-beta | Backup counter: 3

## What was done
- The Mixer has four tracks (1-4) for new clips: TRACK_COUNT is 4 in src/mixClips.js, the default track list in MixerPanel.jsx starts at 4, and addClip/updateClip/moveClips/duplicateClips/validatePlacement cap a new clip at 4. The audio library picks only 1-4.
- Old saved mixes are not rewritten or repaired. A restored mix keeps its saved tracks array (including lanes 5-6) and clips. Lanes 5-6 render, play, export and push only while a clip is on them; when that clip is deleted or moved to 1-4, the lane disappears. Nothing new can be added to a saved lane 5-6 (addClip/validatePlacement reject and the library skips 5-6).
- buildClipPlan reads the lane range from the tracks it is given, so an old mix with a 5/6 clip still plans and exports it; a plan built from four tracks rejects a 5/6 clip.
- normalizeClip keeps a saved clip on lanes 5-6 (legacy cap 6) so the play/export path does not move it; new placements are capped at 4 by the placement rules.
- Tests: the six-track count assertions now expect four; the render source assertions check the effective lane list; the CSS box prose says "the tracks". No assertion was weakened or deleted.

## Why
The app had TRACK_COUNT = 6 in src/mixClips.js, a length-6 default in MixerPanel.jsx and a <=6 filter on restored tracks. Changing only those would have clamped saved 5/6 clips in the plan/export and still allowed new clips onto 5/6 in the pure helpers, so the legacy lanes need an explicit render/export path and the new-clip gate stays at 4.

## Change summary
- Version: 0.2.396-beta -> 0.2.397-beta (one PATCH bump; four tracks with legacy 5-6).
- Files: src/mixClips.js, src/mixClipPlan.js, src/MixerPanel.jsx, src/mixClipsSave.js (comment), src/mixSaveV2.js (comment), src/App.css (comments), tests/mixClips.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerTrackRowsSource.test.mjs, tests/mixerHeaderButtonsSource.test.mjs, tests/mixerLaneLayoutSource.test.mjs, tests/mixerVisualSource.test.mjs, tests/mixerVideoRailSource.test.mjs, tests/mixerLaneHeightSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Verified here
- Final full npm test after bookkeeping: 2710 pass, 0 fail, 11 suites (tee log: /root/outbox/review/20261230-mixer4tracks/npm-test.txt).
- Pure checks: TRACK_COUNT 4; normalizeTracks([]) length 4; effectiveTracks with a 5 clip -> 1,2,3,4,5; buildClipPlan with 6 tracks and a 5 clip -> planned on 5; buildClipPlan with 4 tracks and a 5 clip -> rejected "Track must be 1 to 4."; addClip track 5 with room -> rejected, track 1 -> accepted.
- Targeted suites before the full run: 68 + 80 pass, 0 fail (mixClips, mixClipPlan, mixer source scans, export/duck golden, mixClipsSave).

## Owner must test live
- New Mixer shows four lanes; add/drag/drop only lands on 1-4.
- Load a saved mix with a clip on track 5 or 6: that lane shows, plays, exports and pushes; delete or drag that clip off and the lane disappears; adding a new file to that lane is refused.
- Download and Push tracks include the 5/6 clip; the single mix includes it.

## Known bugs
- None new. A clip left on a saved lane 5-6 cannot be trimmed, offset-adjusted or dragged within that lane, because the four-track placement rule rejects any change that keeps a 5/6 track; it can be deleted or moved to 1-4. That follows from the task's four-track placement rule and is not a refactor.
- src/mixStems.js and its tests are still dead app code kept for its tests.

## Open decisions
- None.

## Next steps
1. Owner commits 0.2.397: vship "Mixer: four tracks, saved lanes 5-6 kept while used" (src, tests, package.json, CHANGELOG.md, docs/backup-log.md) then vdocs "Mixer four-track handoff refresh" (docs/handoff.md).
2. Owner tests the live Mixer with a saved mix that has a track 5/6 clip and checks push/download/playback and the refusal on a new 5/6 drop.
3. Then EOD: wrap-up and any final commit.

## Files not yet committed
- src/mixClips.js, src/mixClipPlan.js, src/MixerPanel.jsx, src/mixClipsSave.js, src/mixSaveV2.js, src/App.css, tests/mixClips.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerTrackRowsSource.test.mjs, tests/mixerHeaderButtonsSource.test.mjs, tests/mixerLaneLayoutSource.test.mjs, tests/mixerVisualSource.test.mjs, tests/mixerVideoRailSource.test.mjs, tests/mixerLaneHeightSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md. None committed by this session; the owner commits from the P75.