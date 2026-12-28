# Handoff

Date: 2026-12-28 | Version: 0.2.381-beta | Backup counter: 3 (BACKUP DUE)

## What was done
- Per-track Duck derives the voice gate from existing clip/track flags; playback and export apply the combined envelope only to clips whose own clip or track Duck is on. No second flag was added.
- Video Duck remains an independent `params.videoDuck` state; when enabled, its envelope is combined with voice Duck by element-wise minimum for ducked clips. No video PCM or peaks are persisted.
- Restored mixes re-split from the restored video File unless `videoAudioRemoved` is true. Decode exceptions propagate to `failVideoAudio`, which shows the exact reason in the Mixer and status bar.
- Fresh video split requires a file URL, file ref, positive metadata duration, a not-yet-started split, and audio not removed. `applyVideoFile` clears the removed flag; metadata sets duration; the effect depends on URL, duration and removed state. No fresh-load cause for null audio was proven.
- The Mixer grip is draggable and keyboard-movable. VOICE/VIDEO labels are above controls, sliders use the freed header width, and visible track numbers are hidden while numbered accessible labels/titles remain. The six-track layout, lane heights and looping are unchanged.

## Change summary
- Version: 0.2.380-beta -> 0.2.381-beta (one PATCH bump already present on disk).
- Focused tests cover combined per-track gate, track-specific assignment, v2 restore state, ducked export not louder than duck-off, grip, headers and video restore/split.
- `docs/test-triage.md` reopens ducking per the owner's direction.

## Verified here
- Final `npm test` after bookkeeping: 2703 pass, 0 fail, 11 suites (exit 0).
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` passed (154 modules).
- Browser measured at 1920x1080, 1600x900 and 1366x768: row heights [152,53x6,152], [107,38x6,107], [74,27x6,74]; lane heights [152,52x6,152], [107,37x6,107], [74,26x6,74]. VOICE/VIDEO titles are above 20px controls; slider width 172px; no page overflow; grip draggable, tabIndex 0, cursor grab. `pageErrors=[]`.
- The browser used an invalid dummy MP4 for layout only; this does not test actual video decode.

## What the owner must test live
- Toggle Duck on/off per track and confirm only its clips dip under voice; save/restore an enabled track and export a mix to compare playback parity.
- Load an actual video with audio, confirm waveform/playback, restore it, and confirm removed audio stays removed; check exact decode failures in Mixer and status bar.
- Confirm panel drag, stacked VOICE/VIDEO labels, hidden visible track numbers, unchanged lane heights, six tracks and looping.

## Known bugs
- Fresh-load `videoAudioInfo` staying null has no proven root cause; do not infer one from source checks.

## Open decisions
- None.

## Next steps in order
- Owner runs the live checks above and ships from the P75.

## Files not yet committed
- `package.json`, `CHANGELOG.md`, `docs/backup-log.md`, `docs/handoff.md`, `docs/test-triage.md`
- `src/App.css`, `src/App.jsx`, `src/MixerPanel.jsx`
- `tests/mixClipsSave.test.mjs`, `tests/mixExport.test.mjs`, `tests/mixLoopDuckFix.test.mjs`, `tests/mixerEffectsWiringSource.test.mjs`, `tests/mixerFxButtonsSource.test.mjs`, `tests/mixerGripSource.test.mjs`, `tests/mixerHeadSource.test.mjs`, `tests/mixerLabelHeadSource.test.mjs`, `tests/mixerPerTrackDuckSource.test.mjs`, `tests/mixerSfxLaneSource.test.mjs`, `tests/mixerTrackLayoutSource.test.mjs`, `tests/mixerVideoSplitSource.test.mjs`
