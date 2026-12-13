# Handoff

Version: 0.2.280-beta (2026-12-13). Backup counter: 2 in docs/backup-log.md. Batch 20261213-1 Task 4 handoff DONE (docs only).

## State

- Video lane header remains exactly VIDEO and last. Its drop target is VideoRail beside the timeline lanes; drag highlight and drop hint are shown there. When a video is loaded, the rail hides and the video dock appears beside the lanes.
- The video dock sits in the lane area: `.mixer-rows-area` is a flex row with the lane column (`flex: 1 1 auto`) and the dock (420px default, S/M/L, drop replace, mute/volume/remove, Replace/Export SRT). The dock is sticky at top 8 and max-width 100%. It renders only when a video is loaded; with no video the rail is beside the lanes. Below 1100px the rows area stacks and the dock is static, order -1, above the lanes.
- The old full-width picture row, its footer, the `.mixer-body` two-column grid and the rail's floating replace box are gone. One MixerVideo/one video element; SRT export still reads captionSegmentsRef; captions are not rendered under the picture.
- Voice, music, SFX and video mute keep the volume position/value visible and grayed out; unmute restores the prior gain.
- Ctrl+wheel scaling uses wheel delta on both text surfaces; the shortcut catalog tracks the expression. The Text panel collapses from its chevron; its redundant header toggle is gone.
- Mixer/Clip Editor columns transition smoothly unless reduced motion is requested. Range handles sit below ruler labels; timer and toolbar positions are unchanged.
- The range tint and zoom sit in a lane-area overlay after the 208px head; the effect measures the last lane (VIDEO when a video exists, otherwise MUSIC), so the marker starts at the lane's 0 point and covers all lanes.
- Video-audio quality: playback uses the browser's native `<video>`; no custom audio DSP/resampling. No source media was available to reproduce the quality issue; its cause is unresolved.

## Verified here

- Full npm test summary (real run):
  ℹ tests 2125
  ℹ suites 10
  ℹ pass 2125
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 0
  ℹ todo 0
  ℹ duration_ms 16702.952063
- Diagnosis detail: docs/mixer-layout-diagnosis.md (90 lines).
- Dock/layout source tests: rows-area flex row, dock inside it after the timeline rows, 420px default, S/M/L, 16:9/object-fit contain, sticky/drag-over, wiring, rail hidden with a video, 1100 stack, no persistence, 768 block hash untouched.
- Old markup zero: mixer-video-row/footer/audio, video-rail-drop-replace.
- Not tested here: JSX/CSS compilation, browser behavior, alignment, widths, playhead, drag, video playback, the reported full-screen/crash. The owner's build/live check is required.

## Owner live check (Brave)

1. Every track head starts at the same height as its lane and stays aligned for all four tracks.
2. The timer chip sits above the ruler without touching it.
3. The ruler and lanes reach the right edge (or the dock when a video is loaded).
4. The SFX and music lanes show one hint each with no line through it.
5. With a video loaded the picture appears in a dock on the right at 16:9, sticks while scrolling, and the S/M/L buttons change its width.
6. Mute, volume, remove, Replace video and Export SRT in the dock behave exactly as before.
7. Dropping a video file onto the dock replaces the video.
8. The floating replace box and the big black box are gone.
9. Video still plays in sync with the voice.
10. Below 1100px the dock moves above the timeline.
11. Zoom, pan, trim, fades, snap, undo/redo, Loop, Duck, file drops and the clip editor are unchanged.
12. The phone layout is unchanged.

## Known bugs

- The reported full-screen/crash is not proven fixed live; the dock is beside the lanes at 420px/max-width 100% with one video and no full-screen rule; the owner's live retest is required.
- Reported poor video-audio quality remains unverified without a reproducing clip and symptom details.
- Parked, not built: dock hide/show button, floating mini-preview while scrolling, timecode overlay on the video, fullscreen preview, saving the dock size.
- JSX/CSS not compiled here; the owner's build/live check is the real test.

## Open decisions

- If the crash persists after the rebuild, capture the console stack and whether the running build is the 0.2.280 dock build.

## Next steps

Owner: rebuild/restart, run the live checks above, paste the stack if the crash persists, then commit. If clean, the dock fix is done; if not, the stack identifies the runtime cause.

## Files not yet committed

src/MixerPanel.jsx, src/App.css, src/VideoRail.jsx, tests/mixerVideoDockSource.test.mjs, tests/mixerVideoLayoutSource.test.mjs, tests/mixerVideoMuteSource.test.mjs, tests/mixerVideoRailSource.test.mjs, tests/mixerVideoSource.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/srtExportSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs, tests/mixerTrackRowsSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md

## Task log (latest)

- 20261213 batch 20261213-1: Task 1 DONE (diagnosis, docs/mixer-layout-diagnosis.md 90 lines), Task 2 DONE 0.2.278-beta (track rows, timer row, full-width lanes, single playhead; 2110/0), Task 3 NOT RUN, Task 4 handoff DONE 0.2.280-beta (docs only; 2125/0).
- 20261213 Dock fix: moved the dock into the lane area beside the lanes (`.mixer-rows-area` flex row), 420px default/S/M/L, 1100 stack, rail beside lanes when no video, old grid/row/floating box removed; tests retargeted; full npm test 2125/0, 0.2.280-beta.
- 20261213 Range marker: lane-area start at the lane 0 point, last-lane bottom (VIDEO if video, else MUSIC), test retargeted, 0.2.279-beta (full npm test 2110/0)