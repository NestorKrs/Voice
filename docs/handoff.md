# Handoff

Version: 0.2.279-beta (2026-12-13). Backup counter: 2 in docs/backup-log.md.

## State

- Video lane header remains exactly VIDEO and last. Its drop target is VideoRail, beside the timeline lanes and spanning their height; drag highlight and drop hint are shown there. Loaded rail keeps the full-height drop-to-replace area.
- Video picture and subtitle remain in the full-width row; video audio, Remove video and SRT controls remain beneath it. Existing collapsed rail behavior remains.
- Voice, music, SFX and video mute keep the volume position/value visible and grayed out; unmute restores the prior gain.
- Ctrl+wheel scaling now uses wheel delta on both text surfaces; the shortcut catalog tracks the new expression. The Text panel collapses from its chevron; its redundant header toggle is gone.
- Mixer/Clip Editor columns transition smoothly unless reduced motion is requested. Range handles sit below ruler labels; timer and toolbar positions are unchanged.
- The range tint and zoom sit in a lane-area overlay after the 208px head; the effect measures the last lane (VIDEO when a video exists, otherwise MUSIC), so the marker starts at the lane's 0 point and covers all lanes.
- Video-audio quality diagnosis: playback uses the browser's native `<video>` element; no custom audio DSP or resampling is applied. No source media was available to reproduce the reported quality issue, so its cause is unresolved.

## Verified here

- Targeted source tests: all mixer/layout source tests pass.
- Full `npm test`: 2110 pass, 0 fail (version 0.2.279-beta).
- Not tested here: JSX/CSS compilation, browser behavior, alignment, widths, playhead position, drag behavior, actual video audio quality. The owner's vship build and live checks are required.

## Owner live check (Brave)

1. Drag a video from disk and from the folder browser onto the right-side rail; check the full-height highlight and replacement behavior.
2. Mute/unmute each lane and video audio; confirm slider values stay fixed and grayed out while muted.
3. Toggle Mixer/Clip Editor and collapse/reopen Text; test Ctrl+wheel over both text surfaces and check reduced-motion mode.
4. Check the range markers below the ruler labels. To diagnose video-audio quality, provide a source clip and describe the audible defect.
5. Mixer layout Task 2: VOICE/SFX/MUSIC/VIDEO heads start at their lane tops and stay aligned; the timer chip sits above the ruler without touching it; the ruler and lanes reach the right edge; each empty SFX/music lane shows one hint with no line through it; the playhead is a single line and does not cross the toolbar.
6. Range marker: with a video on, the tint starts at the lane's 0 point (not under the track head) and ends at the VIDEO lane bottom; without a video it ends at the MUSIC lane bottom; the zoom button sits at the range end in the lane area.

## Known bugs

- Reported poor video-audio quality remains unverified without a reproducing clip and symptom details. The old mixer layout defects and the range marker start/last-lane defects are fixed in source; live visual proof is pending.

## Open decisions

- Need a source clip and description of the audio defect to identify whether the cause is in the file, browser codec, or playback behavior.

## Next steps

Owner: run vship build, perform the live checks above (including the range marker start and last-lane bottom), provide a reproducing video if its audio still sounds poor, then commit.

## Files not yet committed

src/MixerPanel.jsx, src/App.css, tests/mixerRangeSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md

## Task log (latest)

- 20261211 Mixer layout, video rail drop, mute slider retention, text scaling/panel, mode transition and range-marker fixes DONE 0.2.277-beta (2101/0)
- 20261213 Batch 20261213-1: Task 1 DONE (diagnosis), Task 2 DONE 0.2.278-beta (track rows, timer row, full-width lanes, single playhead layer; 2110/0), Task 3 NOT RUN, Task 4 DONE (docs)
- 20261213 Range marker: lane-area start at the lane 0 point, last-lane bottom (VIDEO if video, else MUSIC), test retargeted, 0.2.279-beta (full npm test 2110/0)