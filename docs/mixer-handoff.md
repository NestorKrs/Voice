# Mixer handoff

Status: 2026-12-13, version 0.2.289-beta (video section fixes: 88px subtitle box, centred video/title, bubble without px, size row hidden in full screen, waveform pyramid fix, Remove audio X removed with handler kept; full npm test 2172/0). Batch 20261213-2: Task 1 DONE (docs/mixer-video-diagnosis.md, 48 lines), Tasks 2-5 DONE, Task 6 handoff DONE (this file and docs/handoff.md). Tasks 2-5: subtitles/playhead, one 32px VIDEO strip plus the dock with title/size slider/round Replace-Full screen/Remove video, waveform lane plus header mute/volume/Remove audio plus captions under both lanes, and app-root full screen with a corner exit. package.json 0.2.287→0.2.288; batch spec expected 0.2.284-beta but package.json was 0.2.287-beta (package.json wins); full npm test 2171/0; JSX/CSS not compiled here, browser/live unproven. Earlier: 0.2.287 corral bar icons; 0.2.285 chrome height; 0.2.284 range marker lane bottom; 0.2.283 crash fix; 0.2.281 batch 20261213-1 Tasks 2-4; 0.2.276 Mixer layout repair; 0.2.273 chrome; 0.2.272 video layout. Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build

- No video: one 32px dashed vertical strip (word VIDEO, no icon, no other text) as tall as the lane stack, to the right of the lanes; click/Enter/Space opens the file browser, drop loads at once; the rejection reason goes to the status log and the strip title. A loaded video replaces the strip with the dock.
- Dock: file name above the picture (one line, ellipsis, full name in title), picture, one 320-560 size slider with the pill markup, and a button row with round Replace video and Full screen icons, one Remove video X and Export SRT. No S/M/L, no Load video, no controls row, no name/Duration in the VIDEO header.
- Header and lane: the VIDEO header has the mute button and volume slider like the other lanes, and Offset (the Remove audio X was removed by owner request; handleSplitAudioRemove stays marked currently not in use). The lane draws the decoded waveform (buildPeaks pyramid levels mins/maxs) at the video offset, follows zoom/scroll, and is conditional on a loaded video; over 200 MB, a decode failure or no audio track shows the exact reason in the lane and status log and playback continues. The audio is excluded from the Download mix.
- Captions: one line under the VIDEO lane and under the MUSIC lane, outside the lane box (name centred, ellipsis; duration right), empty when the lane is empty. The cue uses the same captionSegments as Export SRT.
- Full screen: browser full screen on the app root with the mixer-fullscreen class; only the dock (video large, aspect kept), its caption and the existing bottom player bar stay visible. A corner Exit full screen button and Esc exit; fullscreenchange clears the class; a refusal shows the reason in the status bar and leaves the layout unchanged. No native controls on the video. Space/Left/Right and the bar buttons keep Mixer behaviour; entering/leaving does not stop or restart playback.
- Safety/session: split only up to 200 MB / 660 s; unplayable format shows the exact format message plus the media error code; the dock has a video-panel error boundary with a Remove video fallback; every load/split step logs step, size, duration and result; no load path calls requestFullscreen. The panel owns the video URL (replace/remove/unmount revoke; MixerVideo does not). The in-memory session restores on an open/close round trip; no file is auto-restored on startup; the dock size was never saved and resets to 420.
- Mix/export: the mix engine/export carry no video; the picture is the object URL only and the split is a separate step after metadata. Download mix excludes video audio. Transport uses the 0.15 s resync, holds the last frame past the end, and logs play() rejections. Mixer chrome: corral icons untouched/in-flow, corral bar is the lanes area, lane-height/bottom rule reverted, range marker at the lane 0 point to the last lane bottom (VIDEO with a video, MUSIC without) in a lane-area overlay.

## Decisions

- Studio redesign option B (chosen): one shared frame for Clips/Mix, a three-zone .studio-head with a 32px tab switch and portal slot, a Text toggle, and 208px Mixer track headers; a DAW-style single timeline is later.
- Palette: dark indigo base with teal as the main colour; coral only on the playhead, cut markers, blade tool and SFX waveform; pure black is not a :root surface.
- Batch 20261213-2: one strip (no rail) with the dock as the loaded state; one inline size range 320-560 (not persisted); controls in one row (size, picture, Replace/Remove/Export SRT/Remove audio); full screen on the app root, not the video element, with a corner exit and fullscreenchange cleanup; captions and SRT share one cue source; MUSIC header name/length kept (only the VIDEO name/Duration is removed).
- Batch 20261213-1: track rows as single grid rows, timer chip own row, full-width lanes, single playhead layer, crash fix, split limits, boundary, full screen on the video element (superseded by 0.2.288), Escape guard, 0.15 s resync, last frame, Remove audio, mixer cues, disabled reason, log.

## Owner must test live (batch 20261213-2)

1. No video: the thin VIDEO strip is as tall as the lanes; one click opens the file browser; drag and drop loads with no second step.
2. Subtitles show under the video while playing, follow seeking; then check Export SRT against them.
3. Click, drag and Shift+drag put the playhead exactly under the mouse, also zoomed and scrolled.
4. Title above the video; the size slider resizes live without stopping sound or picture.
5. Replace and Full screen are round icons.
6. Video waveform shows in its lane; mute and volume work there; X silences it and clears the waveform; Download mix matches what you hear.
7. Video and music names are centred under their lanes, durations bottom right.
8. Full screen shows the app's own buttons and sliders and the subtitle; Esc and the icon both exit.

## Not proven here

Layout, drag and drop, video playback, sync, decode, sound and full screen cannot be proven in this sandbox; .jsx/.css are not compiled. Every edit was checked with grep/read and the source tests; the owner's build and live run are the real check.

## Task log

- 20261213 batch 20261213-2 (0.2.288-beta): Task 1 DONE (diagnosis 48 lines), Tasks 2-5 DONE (subtitles/playhead; strip/dock; waveform/header/captions; app-root full screen), Task 6 handoff DONE; package 0.2.287→0.2.288; one CHANGELOG entry with one line per code task; full npm test 2171/0; JSX/CSS not compiled, browser/live unproven.
- 20261213 corral bar icons (0.2.287-beta): icon row untouched/in-flow under the lanes; corral bar is the lanes area; lane-height/bottom rule reverted; source tests updated; 2148/0. Chrome height (0.2.285) and range marker lane bottom (0.2.284): 36px readout/mix/num; .mixer-lanes-wrap relative for the range overlay; 2147/0. Crash fix (0.2.283): VIDEO_EXTENSIONS import + MixerErrorBoundary; 2146/0.
- 20261213 batch 20261213-1 Tasks 2-4 DONE 0.2.281-beta (track rows, timer row, full-width lanes, single playhead, crash fix, split limits, boundary, full screen, Escape guard, 0.15 s resync, last frame, Remove audio, mixer cues, disabled reason, log; 2141/0); Task 1 diagnosis DONE, Task 3/4 NOT RUN, Task 5 docs DONE. Dock fix 0.2.280-beta (2125/0), range marker 0.2.279-beta (2110/0), Task 2 DONE 0.2.278-beta (2110/0). Older: 0.2.276 Mixer layout repair, 0.2.273 chrome, 0.2.272 video layout, 0.2.268 Studio batch, 0.2.266/267 video rail/URL, 20261210-2 T4/T5/T5 review, 20261211-2 Studio tasks, 20261210-11 T1/T2, 20261210-1/2.