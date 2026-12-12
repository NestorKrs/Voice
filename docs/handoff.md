# Handoff

Version: 0.2.277-beta (2026-12-11). Backup counter: 13 in docs/backup-log.md — BACKUP DUE (threshold 3). Owner makes the tar.zst backup on the P75.

## State

- Video lane header remains exactly VIDEO and last. Its drop target is VideoRail, beside the timeline lanes and spanning their height; drag highlight and drop hint are shown there. Loaded rail keeps the full-height drop-to-replace area.
- Video picture and subtitle remain in the full-width row; video audio, Remove video and SRT controls remain beneath it. Existing collapsed rail behavior remains.
- Voice, music, SFX and video mute keep the volume position/value visible and grayed out; unmute restores the prior gain.
- Ctrl+wheel scaling now uses wheel delta on both text surfaces; the shortcut catalog tracks the new expression. The Text panel collapses from its chevron; its redundant header toggle is gone.
- Mixer/Clip Editor columns transition smoothly unless reduced motion is requested. Range handles sit below ruler labels; timer and toolbar positions are unchanged.
- Video-audio quality diagnosis: playback uses the browser's native `<video>` element; no custom audio DSP or resampling is applied. No source media was available to reproduce the reported quality issue, so its cause is unresolved.

## Verified here

- Targeted source tests: 79 pass, 0 fail.
- Full `npm test`: 2101 pass, 0 fail (version 0.2.277-beta).
- Not tested here: JSX/CSS compilation, browser behavior, actual video audio quality. The owner's vship build and live checks are required.

## Owner live check (Brave)

1. Drag a video from disk and from the folder browser onto the right-side rail; check the full-height highlight and replacement behavior.
2. Mute/unmute each lane and video audio; confirm slider values stay fixed and grayed out while muted.
3. Toggle Mixer/Clip Editor and collapse/reopen Text; test Ctrl+wheel over both text surfaces and check reduced-motion mode.
4. Check the range markers below the ruler labels. To diagnose video-audio quality, provide a source clip and describe the audible defect.

## Known bugs

- Reported poor video-audio quality remains unverified without a reproducing clip and symptom details.

## Open decisions

- Need a source clip and description of the audio defect to identify whether the cause is in the file, browser codec, or playback behavior.

## Next steps

Owner: run vship build, perform the live checks above, provide a reproducing video if its audio still sounds poor, then commit. Backup due (counter 13).

## Files not yet committed

src/App.jsx, src/App.css, src/MixerPanel.jsx, src/MixerVideo.jsx, src/VideoRail.jsx, src/shortcuts.js, tests/studioTextDrawerSource.test.mjs, tests/editorModeSource.test.mjs, tests/mixerRangeSource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerVideoRailSource.test.mjs, tests/mixerSfxEditSource.test.mjs, tests/mixerSliderMarkupSource.test.mjs, tests/mixerSliderSizeSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Task log (latest)

- 20261211 Mixer layout, video rail drop, mute slider retention, text scaling/panel, mode transition and range-marker fixes DONE 0.2.277-beta (2101/0)
