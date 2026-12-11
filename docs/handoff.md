# Handoff

Version: 0.2.275-beta (2026-12-11). Backup counter: 11 in docs/backup-log.md — BACKUP DUE (threshold 3). Owner makes the tar.zst backup on the P75; agent only keeps the counter.

## State

- 0.2.275-beta: Mixer layout repair. The video picture and its mute/volume/Remove video/Export SRT controls render once in MixerPanel as `videoNode` and sit in the right rail above Replace video (the 0.2.272 full-width top row and its CSS are gone, so the rail no longer shows an empty Replace panel). The timer row sits above the timestrip; the range label is a static span in the timer row's first cell. Head/lane alignment is by construction: `--mixer-readout-height` (34px) and `--mixer-ruler-height` (20px) on `.mixer-panel` size the timer row and ruler and `.mixer-head-spacer` is their calc() sum; short SFX/MUSIC heads and their collapsed lanes share `--mixer-collapsed-height` (96px) and keep mute/volume plus lane actions visible (0.2.268 hiding rule removed). Supersedes the 0.2.272 picture row and the 0.2.273 readout placement; detail in docs/mixer-handoff.md.
- 0.2.274-beta: Clip editor bottom player bar identical to Mixer (already committed by owner):

## Verified here

- `npm test`: 2099 pass, 0 fail at 0.2.275-beta (full output in the review packet). `node --check` clean on the nine retargeted test files.
- Diff against before-copies reviewed line by line: only the intended hunks in MixerPanel.jsx, VideoRail.jsx, MixerVideo.jsx (one comment line) and App.css.
- Not tested here: no .jsx/.css compile or browser run in the sandbox (no network, no node_modules). The owner's vship build is the real check.

## Owner live check (Brave)

1. Mixer with a video loaded: picture in the right rail above Replace video, mute/volume/Remove video/Export SRT under it, no empty panel, no picture row over the lanes; rail collapse/expand still works and the video keeps playing its muted/volume state.
2. Timer above the timestrip; range label left in the timer row when a range is set.
3. VOICE/SFX/MUSIC/VIDEO heads level with their lanes; empty SFX/MUSIC lanes show mute, volume and action icons and are the same height as their heads.
4. Phone width (<=900px): heads, then timeline, rail under it full width.
5. Clip editor bottom bar from 0.2.274 still visible and working; switching Clip editor/Mixer/reading keeps one bar.

## Files not yet committed

src/MixerPanel.jsx, src/VideoRail.jsx, src/MixerVideo.jsx, src/App.css, package.json, CHANGELOG.md, docs/backup-log.md, docs/mixer-handoff.md, docs/handoff.md, tests/mixerVideoLayoutSource.test.mjs, tests/mixerVideoMuteSource.test.mjs, tests/mixerChromeLayoutSource.test.mjs, tests/mixerTrackHeadersSource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerTimelineSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs, tests/mixerParitySource.test.mjs, tests/srtExportSource.test.mjs.

## Next steps

Owner: vship build, live-check the five items above, then commit. Backup due (counter 11).

## Task log (latest)

- 20261211 Mixer layout repair (rail picture, timer above timestrip, shared heights, visible short-head controls) DONE 0.2.275-beta 2099/0
- 20261211 Clip editor bottom player bar identical to Mixer DONE 0.2.274-beta 2099/0
