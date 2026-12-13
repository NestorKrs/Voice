# Handoff

Version: 0.2.287-beta (2026-12-13). Backup counter: 4 in docs/backup-log.md. Batch 20261213-1 Tasks 2, 3 and 4 DONE (Task 1 diagnosis DONE, Task 5 handoff DONE); review fixes DONE (load/split step fields, SRT disabled reasons); 20261213 crash fix DONE (VIDEO_EXTENSIONS import, MixerErrorBoundary around MixerPanel, fallback CSS, source tests); 20261213 range fix DONE (mixer-range-area positioned against .mixer-lanes-wrap so the tint/zoom stop at the last lane bottom, VIDEO with a video or MUSIC without; source test added); 20261213 corral bar fix DONE (0.2.285 misread reverted: .mixer-mix-row is the lane-height bar below the ruler (absolute, left/right 0, top var(--mixer-ruler-height), bottom 0) with the icons bottom-aligned (align-items: flex-end), ending at the last lane bottom (MUSIC without a video, VIDEO with one); readout/.mixer-num back to auto, --mixer-mixbar-height removed; test renamed to mixerMixRowLaneHeightSource.test.mjs); docs/mixer-handoff.md updated.

## State

- Video lane header remains exactly VIDEO and last. Its drop target is VideoRail beside the timeline lanes; drag highlight and drop hint are shown there. When a video is loaded, the rail hides and the video dock appears beside the lanes.
- The video dock sits in the lane area: `.mixer-rows-area` is a flex row with the lane column (`flex: 1 1 auto`) and the dock (420px default, S/M/L, drop replace, controls, Export SRT/Remove audio). The dock is sticky at top 8 and max-width 100%. It renders only when a video is loaded; with no video the rail is beside the lanes. Below 1100px the rows area stacks and the dock is static, order -1, above the lanes.
- The old full-width picture row, its footer, the `.mixer-body` two-column grid and the rail's floating replace box are gone. One MixerVideo/one video element; the picture is the object URL only, the audio split is a separate step after metadata, and captions are not rendered under the picture.
- Video safety: the audio split runs only up to 200 MB / 660 s; over either limit the picture still loads and the dock shows the exact reason. A format the browser cannot play shows "This browser cannot play this video format." plus the media error code. The dock is wrapped in a video-panel error boundary with a Remove video fallback. Every load/split step logs step name, size, duration and result. No load path calls requestFullscreen, and a file is never auto-restored on startup (the in-memory panel session still restores on an open/close round trip).
- Video in the side panel: the picture is width 100%, height auto, max-height 100%, object-fit contain, playsInline, no autoPlay. A Full screen / Exit full screen button calls requestFullscreen on the video element; a refusal shows its exact message. While full screen, a capture-phase Escape listener stops the event so the Mixer does not close. The transport drives play/pause/seek with a 0.15 s resync, and past the end the last frame is held (before the start, the first frame). Remove video clears picture and split audio; Remove audio clears the split audio alone and keeps the picture.
- SRT: the dock's Export SRT reuses the shared builder through the mixer cue rules (delivery/break tags removed, max 2 lines of 42 characters, 1-7 s, never overlapping) and saves `<base>.srt` with the same picker-first save flow. It is disabled with the exact reasons "No voice audio to export yet.", "No voice text to export yet." or "No voice audio or text to export yet.", and the status log reports the saved cue count and how many cues used estimated timing.
- Voice, music, SFX and video mute keep the volume position/value visible and grayed out; unmute restores the prior gain.
- Ctrl+wheel scaling uses wheel delta on both text surfaces; the shortcut catalog tracks the expression. The Text panel collapses from its chevron; its redundant header toggle is gone.
- Mixer/Clip Editor columns transition smoothly unless reduced motion is requested. Range handles sit below ruler labels; timer and toolbar positions are unchanged.
- The range tint and zoom sit in a lane-area overlay after the 208px head; the effect measures the last lane (VIDEO when a video exists, otherwise MUSIC), so the marker starts at the lane's 0 point and covers all lanes. The lane-area wrapper is `position: relative` so the overlay's measured bottom lands on that last lane bottom instead of a taller ancestor.
- Video-audio quality: playback uses the browser's native `<video>`; no custom audio DSP/resampling. No source media was available to reproduce the quality issue; its cause is unresolved.

## Verified here

- Full npm test summary (real run, after bookkeeping):
  ℹ tests 2148
  ℹ suites 10
  ℹ pass 2148
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 0
  ℹ todo 0
  ℹ duration_ms 17078.554383
- New: tests/mixerVideoSplitSource.test.mjs (10: split limits/messages, URL-only picture, boundary, media error code, load path never full screen, full-screen button/Escape, last frame/0.15 s, four-field step logging), tests/mixerSrtCues.test.mjs (8: wrapping, hard split, 1 h timestamps, 1/7 s clamping, no overlap, tag removal, numbering, separate absent-audio/absent-text reasons), tests/mixerCrashBoundary.test.mjs (2: VIDEO_EXTENSIONS import and App/MixerPanel boundary), tests/mixerRangeWrapperSource.test.mjs (1: the lane-area containing block so the last lane bottom stops the tint and zoom), tests/mixerMixRowLaneHeightSource.test.mjs (1: .mixer-mix-row is the lane-height bar below the ruler with the icons bottom-aligned, ending at the last lane bottom; the readout/num back to auto).
- Retargeted to this batch: tests/mixVideo.test.mjs (0.15 s tolerance), tests/mixerVideoSource.test.mjs (split audio has its own remove), tests/mixerVideoDockSource.test.mjs (ref callback and height auto/max-height), tests/srtExportSource.test.mjs (mixer cue builder, disabled reason, save before await).
- Diagnosis detail: docs/mixer-video-diagnosis.md (76 lines).
- Not tested here: JSX/CSS compilation, browser behavior (video decode, fullscreen, codecs, memory), alignment, widths, playhead, drag, video playback, the reported full-screen/crash, the live SRT save dialog, and the mix row absolute over the lanes (icons bottom-aligned, last lane bottom, lanes behind). The owner's build/live check is required.

## Owner live check (Brave)

1. Load a small MP4: it plays in the right side panel, the SRT button is enabled, and the status log names the load steps.
2. Load a large one (over 200 MB or 660 s): the picture still loads and the panel shows the exact reason the audio was not split.
3. Load a MOV: it plays if the browser supports it, otherwise the exact format message and media error code appear with no crash.
4. Video stays in the side panel; Full screen shows it full screen, and Exit full screen or Esc leaves the Mixer open.
5. Play, pause and seek stay in sync with the Mixer transport; no doubled audio; past the end the last frame holds.
6. Remove video removes picture and split audio; Remove audio clears the split audio and keeps the picture.
7. Download SRT (Export SRT) and open it in a video editor: cues are within 2 lines of 42 characters, 1-7 s, non-overlapping, past 1 hour formatted correctly.
8. Restart the app after loading a video: no video is restored, and the app still opens.
9. The reported full-screen/crash does not recur; if it does, paste the console stack and the running build version.
10. JSX/CSS compile and the owner's vship build/live checks pass; the phone layout is unchanged.

## Known bugs

- The reported full-screen/crash is fixed in code (the missing VIDEO_EXTENSIONS import is back, the whole MixerPanel is wrapped in MixerErrorBoundary with a Close button, and no load path requests full screen); the live retest is still required. Browser behavior cannot be proven in the sandbox.
- There is no split-audio lane in the mix engine: the video element is the only audio path, so "mute the element when the split audio is on the timeline" has no trigger. Adding the video audio to the engine would change exported audio and is a separate decision.
- A clip pushed to the Mixer has no offsets/indexes, so its caption is empty and Export SRT is disabled with the exact reason. Normal voice loads produce cues.
- JSX/CSS not compiled here; the owner's build/live check is the real test.

## Open decisions

- Whether the video audio should join the mix engine (and the exported mix) — not done; it would change exported audio.
- Whether a second "Download SRT" next to the Mixer Download is wanted. The dock's Export SRT is the one export; a duplicate button was not added.

## Next steps

Owner: run the live checks above, paste any stack or SRT problem, then commit. If clean, the batch is done; if not, the stack or the SRT text identifies the cause.

## Files not yet committed

src/MixerPanel.jsx, src/MixerVideo.jsx, src/VideoPanelBoundary.jsx, src/mixVideo.js, src/srt.js, src/App.css, tests/mixerVideoSplitSource.test.mjs, tests/mixerSrtCues.test.mjs, tests/mixerVideoSource.test.mjs, tests/mixerVideoDockSource.test.mjs, tests/mixVideo.test.mjs, tests/srtExportSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/mixer-handoff.md, docs/batch.md, docs/mixer-video-diagnosis.md, src/App.jsx, src/MixerErrorBoundary.jsx, tests/mixerCrashBoundary.test.mjs, tests/mixerRangeWrapperSource.test.mjs, tests/mixerMixRowLaneHeightSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs

## Task log (latest)

- 20261213 review fix (0.2.282-beta): every load/split step logs step, size, duration and result through one logger; Export SRT disabled with separate exact no-voice-audio/no-voice-text reasons; full npm test 2144/0.
- 20261213 crash fix (0.2.283-beta): imported VIDEO_EXTENSIONS in MixerPanel's mixVideo import, wrapped the whole MixerPanel in MixerErrorBoundary (Mixer error: <message> plus Close calling closeMixer, logged), added the fallback CSS and tests/mixerCrashBoundary.test.mjs; full npm test 2146/0.
- 20261213 batch 20261213-1: Task 1 DONE (diagnosis, docs/mixer-video-diagnosis.md 76 lines), Task 2 DONE 0.2.281-beta (crash fix, split limits, boundary, logging; 2141/0), Task 3 DONE (panel sizing, full screen, Escape guard, 0.15 s resync, last frame, Remove audio), Task 4 DONE (mixer cue builder, disabled reason, log), Task 5 handoff DONE (this file and docs/mixer-handoff.md).
- 20261213 Dock fix: moved the dock into the lane area beside the lanes (`.mixer-rows-area` flex row), 420px default/S/M/L, 1100 stack, rail beside lanes when no video, old grid/row/floating box removed; tests retargeted; full npm test 2125/0, 0.2.280-beta.
- 20261213 Range marker: lane-area start at the lane 0 point, last-lane bottom (VIDEO if video, else MUSIC), test retargeted, 0.2.279-beta (full npm test 2110/0)
- 20261213 range marker lane bottom (0.2.284-beta): .mixer-lanes-wrap position relative so the mixer-range-area contains the measured last lane bottom (VIDEO with a video, MUSIC without); source test tests/mixerRangeWrapperSource.test.mjs; full npm test 2147/0.
- 20261213 chrome height (0.2.285-beta): .mixer-readout, .mixer-mix-row and .mixer-num share 36px --mixer-mixbar-height on .mixer-panel so they match the main player bar's 8px padding + 20px content; source test tests/mixerMixBarHeightSource.test.mjs; full npm test 2148/0.
- 20261213 corral bar (0.2.286-beta): 0.2.285 misread reverted - .mixer-mix-row is absolute in .mixer-lanes, filling the lane height and ending at the last lane bottom (MUSIC without a video, VIDEO with one); readout/.mixer-num back to auto, --mixer-mixbar-height removed; test renamed to tests/mixerMixRowLaneHeightSource.test.mjs; the Duck row test updated to the lane-height rule; full npm test 2148/0.
20261213 corral bar icons (0.2.287-beta): the icon row is untouched/original in-flow under the lanes (.mixer-mix-row is a normal flex row with margin-top 8, no absolute positioning and no 36px bar); the corral bar is the lanes area (.mixer-lanes-wrap/.mixer-lanes); the lane-height/bottom rule is reverted; source tests updated to the untouched/under-lanes rule; full npm test 2148/0.
