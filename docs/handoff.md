# Handoff

Date: 2026-12-27 | Version: 0.2.379-beta (package.json and the CHANGELOG first entry match) | Backup counter: 9 (docs/backup-log.md)

## What was done
- Clips on the six SFX/music tracks are draggable across tracks: dragging a clip block over another track highlights that lane (`mixer-track-drag-over`), the drag preview's danger flag now validates placement on the target track, and the drop commits the clip to the target track through `updateClip`. `mixClips.validatePlacement` checks a track change against the clip's target track (it previously validated on the clip's current track, so a cross-track drop was never checked for overlap).
- Code: src/mixClips.js (validatePlacement track rule), src/MixerPanel.jsx (drag-over state, target-track preview check, lane highlight class), src/App.css (mixer-track-drag-over rule); tests: tests/mixClips.test.mjs (4 new tests: move to empty track, refusal on target-track overlap, edge touch, target-track validation).
- Bookkeeping: package.json 0.2.378-beta -> 0.2.379-beta, CHANGELOG new first entry, backup-log counter 8 -> 9, handoff rewritten.

## Verified here
- node --test tests/mixClips.test.mjs: 32 pass / 0 fail (4 new tests pass).
- npm test full, unfiltered: 2567 pass / 123 fail / 2690 total; the 123 failures are the pre-existing old-structure assertions from batch 20261227-5 (music-only drag, separate lanes, old header markup), unchanged by this change (identical fail count and failing names to the pre-change run).
- npm test full after the owner's drop: 2688 pass / 0 fail / 2688 total. The 23 old-structure failing cases were deleted at the owner's instruction (no src change); docs/test-triage.md marks each DROPPED by owner, not to be restored.
- node --check src/mixClips.js: clean.
- JSX/CSS build check: not run here — the owner's vship build is the gate.

## Owner must test live
- Drag an SFX clip block from one track onto another (tracks 1-6): the target lane highlights while dragging, the drop moves the clip, and dropping onto an overlapping clip on the target track is refused with an exact reason in the status bar.
- Horizontal drag within a track, multi-block drag, trim and fade handles unchanged.
- Undo/redo of a cross-track move restores both clips and tracks.

## Known bugs
- 0 failing tests. The 23 old-structure cases from batch 20261227-5 were deleted at the owner's instruction and are marked DROPPED in docs/test-triage.md; no src behaviour was restored.

## Open decisions
None.

## Next steps
1. Owner runs npm run lint (oxlint) and the vship build.
2. Owner runs vship/vdocs after code and docs are committed.

## Files not yet committed
- src/MixerPanel.jsx, src/mixClips.js, src/App.css, tests/mixClips.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
