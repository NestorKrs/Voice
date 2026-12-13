# Handoff

Version: 0.2.289-beta (2026-12-13). Backup counter: 5 in docs/backup-log.md. Video section fixes DONE: fixed-height 88px subtitle box, centred video and title, bubble without px, size row hidden in full screen, lane waveform pyramid fix, Remove audio button removed (handler kept, currently not in use). Batch 20261213-2: Task 1 DONE (docs/mixer-video-diagnosis.md, 48 lines), Tasks 2-5 DONE, Task 6 handoff DONE (this file and docs/mixer-handoff.md). Batch spec expected 0.2.284-beta; package.json was 0.2.287-beta, so the PATCH bump is 0.2.288-beta (package.json wins). Earlier: 20261213-1 Tasks 2-4 DONE, the 20261213 crash fix DONE, the range marker lane-bottom fix DONE, the corral bar icons DONE; review fixes DONE (load/split step fields, SRT disabled reasons).

## State

- Video panel: one 32px dashed vertical VIDEO strip when no video is loaded (click, Enter, Space or drop opens the picker; the rejection reason goes to the status log and the strip title). A loaded video replaces the strip with the dock: file name above the picture (one line, ellipsis, full name in title), the picture, a 320-560 size slider using the pill markup, and a button row with round Replace video and Full screen icons, one Remove video X and Export SRT. No S/M/L buttons, no Load video button, no controls row.
- Video header: mute button and volume slider like VOICE/SFX/MUSIC; Offset stays in the header; the name and Duration are gone from the VIDEO header and the name is not drawn in the lane. The Remove audio X was removed by owner request; handleSplitAudioRemove stays in MixerPanel.jsx marked "currently not in use".
- Video audio: the VIDEO lane draws the decoded waveform at the video offset, follows zoom/scroll, and is conditional on a loaded video; over 200 MB, a decode failure or no audio track shows the exact reason in the lane and the status log and playback is unaffected. Remove audio silences the element, clears the waveform and leaves the picture; loading/replacing restores audio; the audio is excluded from the Download mix.
- Captions: one line under the VIDEO lane and under the MUSIC lane, outside the lane box (name centred, ellipsis; duration at the right edge), empty when the lane is empty. The cue comes from the same captionSegments as Export SRT (buildMixerCues), so the on-screen text and the SRT share one source.
- Full screen: the app root requests browser full screen with the mixer-fullscreen class; only the dock (video as large as fits, aspect kept), its caption and the existing bottom player bar stay visible. A corner Exit full screen button and Esc exit; fullscreenchange clears the class however full screen ends. A refusal shows the reason in the status bar and leaves the layout unchanged. The video element has no native controls. Space/Left/Right and the bar buttons keep their Mixer behaviour; entering/leaving does not stop or restart playback.
- Safety: the audio split runs only up to 200 MB / 660 s; over either limit the picture still loads and the dock/lane show the exact reason. An unplayable format shows "This browser cannot play this video format." plus the media error code. The dock is wrapped in a video-panel error boundary with a Remove video fallback. Every load/split step logs step name, size, duration and result. No load path calls requestFullscreen; the full-screen button is the only request, on the app root.
- The video file URL is owned by the panel (replace/remove revoke the old URL; a real unmount revokes the current one; MixerVideo must not revoke on unmount). The in-memory panel session still restores on an open/close round trip; no file is auto-restored on startup. S/M/L was never saved (SESSION_FIELDS/mixSaveModel carry no dock size), so the size resets to 420 on a round trip.
- The mix engine/export carry no video; the picture is the object URL only and the audio split is a separate step after metadata. Download mix excludes video audio. The transport drives play/pause/seek with a 0.15 s resync; past the end the last frame is held; play() rejection is logged with its reason.
- Mixer chrome: the corral bar icons are untouched/original in-flow under the lanes; the corral bar is the lanes area; the lane-height/bottom rule is reverted; the range marker starts at the lane 0 point and ends at the last lane bottom (VIDEO with a video, MUSIC without) in a lane-area overlay. Mixer/Clip Editor columns transition smoothly unless reduced motion is requested; range handles sit below ruler labels.

## Verified here

- Full npm test summary (real run, after bookkeeping):
  ℹ tests 2172
  ℹ suites 10
  ℹ pass 2172
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 0
  ℹ todo 0
  ℹ duration_ms 17319.825531
- New: tests/mixerSubtitleScrub.test.mjs (4: cue before/inside/between/after, startSec/endSec shapes, pointer/time round trip with a non-zero origin and zoom, wiring), tests/mixerVideoPanelSource.test.mjs (strip/dock/slider/icon semantics, no rail or S/M/L rules, no double render, CSS absence), tests/mixerVideoLane.test.mjs (header controls, MUSIC header name/length kept, captions, one Remove video X, split failure reasons, fake removed-audio test), tests/mixerFullscreenSource.test.mjs (app-root ownership, props, corner exit, status reason, no native controls, CSS layout).
- Retargeted to this batch: tests/mixerRangeSource.test.mjs (timeFromX), tests/mixerViewWiringSource.test.mjs (timeFromX), tests/mixerVideoDockSource.test.mjs (size row before the buttons row; header mute/volume; dynamic Full screen label), tests/mixerVideoLayoutSource.test.mjs (header controls; lane conditional), tests/mixerVideoMuteSource.test.mjs (effect writes muted or audioRemoved; dock has no controls row), tests/mixerVideoSplitSource.test.mjs (app-root full screen, no panel request/ref), tests/mixerVideoLane.test.mjs (dynamic Full screen label), tests/mixerVideoPanelSource.test.mjs (dynamic label, two icon buttons plus the remove X), tests/mixerTrackHeadersSource.test.mjs ("Video volume"), tests/mixerVideoRailSource.test.mjs (accept-list quoting), tests/studioTabsSource.test.mjs (strip aria-label/dock Replace), tests/mixerSfxLaneSource.test.mjs (one active class), tests/mixerLayoutLikeEditorSource.test.mjs and tests/mixerReadabilitySource.test.mjs (MUSIC header name/length), tests/focusRestoreSource.test.mjs and tests/projectsUiSource.test.mjs (root ref), tests/mixerBarHiddenSource.test.mjs (no mixer-mode .playerbar rule).
- Diagnosis detail: docs/mixer-video-diagnosis.md (48 lines).
- Not tested here: JSX/CSS compilation, browser behavior (video decode, fullscreen, codecs, memory), alignment, widths, playhead, drag, video playback, audio splitting, the live SRT save dialog, and the mix row absolute over the lanes. The owner's build/live check is required.

## Owner live check (batch 20261213-2)

1. No video: the thin VIDEO strip is as tall as the lanes; one click opens the file browser; drag and drop loads with no second step.
2. Subtitles show under the video while playing, follow seeking; then check Export SRT against them.
3. Click, drag and Shift+drag put the playhead exactly under the mouse, also zoomed and scrolled.
4. Title above the video; the size slider resizes live without stopping sound or picture.
5. Replace and Full screen are round icons.
6. Video waveform shows in its lane; mute and volume work there; X silences it and clears the waveform; Download mix matches what you hear.
7. Video and music names are centred under their lanes, durations bottom right.
8. Full screen shows the app's own buttons and sliders and the subtitle; Esc and the icon both exit.

## Known bugs

- JSX/CSS not compiled here; the owner's build/live check is the real test. Browser behavior cannot be proven in the sandbox (no browser/video/audio).
- The reported full-screen/crash is fixed in code (app-root full screen, no video-element request, no dead rail state); the live retest is still required.
- There is no split-audio lane in the mix engine: the video element is the only audio path, so "mute the element when the split audio is on the timeline" has no trigger. Adding the video audio to the engine would change exported audio and is a separate decision.
- A clip pushed to the Mixer has no offsets/indexes, so its caption is empty and Export SRT is disabled with the exact reason. Normal voice loads produce cues.
- The dock size is not persisted (S/M/L was never saved); a panel round trip resets it to 420.

## Open decisions

- Whether the video audio should join the mix engine (and the exported mix) — not done; it would change exported audio.
- Whether a second "Download SRT" next to the Mixer Download is wanted. The dock's Export SRT is the one export; a duplicate button was not added.

## Next steps

Owner: run the live checks above, paste any stack, SRT problem or layout issue, then commit. If clean, the batch is done; if not, the stack or the SRT text identifies the cause.

## Files not yet committed

src/MixerPanel.jsx, src/App.jsx, src/App.css, src/VideoRail.jsx (VideoStrip), src/mixerCues.js, src/mixerTime.js, src/MixerVideo.jsx, src/VideoPanelBoundary.jsx, src/mixVideo.js, src/srt.js, tests/mixerSubtitleScrub.test.mjs, tests/mixerVideoPanelSource.test.mjs, tests/mixerVideoLane.test.mjs, tests/mixerFullscreenSource.test.mjs, and the retargeted tests listed above, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/mixer-handoff.md, docs/batch.md, docs/mixer-video-diagnosis.md.

## Task log (latest)

- 20261213 video section fixes (0.2.289-beta): fixed 88px subtitle box (36px teal centred on --bg-app, always rendered), video centred in the 16:9 frame, centred title, bubble without px, size row hidden in full screen, VideoAudioLane draws buildPeaks levels mins/maxs (flat-array bug fixed), Remove audio X removed (handler kept, currently not in use); tests/mixerVideoLane (new pyramid test), mixerVideoLayoutSource and mixerVideoSource retargeted; full npm test 2172/0. JSX/CSS not compiled; browser/live unproven.
- 20261213 batch 20261213-2 (0.2.288-beta): Task 1 DONE (diagnosis doc 48 lines), Tasks 2-5 DONE (subtitles/playhead, strip/dock, waveform/header/captions, app-root full screen), Task 6 handoff DONE (this file and docs/mixer-handoff.md); package.json 0.2.287→0.2.288; one CHANGELOG entry with one line per code task; full npm test 2171/0. JSX/CSS not compiled; browser/live unproven.
- 20261213 corral bar icons (0.2.287-beta): icon row untouched/original in-flow under the lanes; corral bar is the lanes area; lane-height/bottom rule reverted; source tests updated; full npm test 2148/0.
- 20261213 chrome height (0.2.285-beta) and range marker lane bottom (0.2.284-beta): the readout/mix row/num share 36px; .mixer-lanes-wrap position relative so the range overlay contains the measured last lane bottom; source test added; 2147/0.
- 20261213 crash fix (0.2.283-beta): VIDEO_EXTENSIONS import and MixerErrorBoundary around MixerPanel; 2146/0. 20261213 batch 20261213-1 Tasks 2-4 DONE 0.2.281-beta (track rows, timer row, full-width lanes, single playhead, crash fix, split limits, boundary, full screen, Escape guard, 0.15 s resync, last frame, Remove audio, mixer cues, disabled reason, log; 2141/0).
- Older: 20261213 dock fix 0.2.280-beta (dock in the lane area, 420px default/S/M/L, rail beside lanes, tests retargeted; 2125/0), 20261213 range marker 0.2.279-beta (2110/0), 20261213-1 Task 1 diagnosis DONE, Task 2 DONE 0.2.278-beta (2110/0), Task 3/4 NOT RUN, Task 5 docs DONE.