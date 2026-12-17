# Mixer handoff

Status: 2026-12-17, version 0.2.333-beta (lane height rebuilt: the lanes wrapper is display: grid with repeat(var(--mixer-lane-count), minmax(112px, 1fr)) so Voice/SFX/Music/VIDEO share the height equally; lane canvases stay out of flow; min-height: 0 added to the height-chain ancestors; earlier height rules deleted).

## What is in this build

- Layout: playhead layer measured to the last lane bottom (VIDEO with video, MUSIC without) via useLayoutEffect/playheadBottom; icon row and captions outside it. Undo/Redo/Zoom buttons gone from .mixer-mix-row; controlRef undo/redo/zoomIn/zoomOut kept. Timer chip 208px + 1fr, margin-bottom 20px (8 + 12). Dashed .video-strip margin-left 6px, dashed left border. Lane titles and .mixer-head-group .editor-scope-select use var(--accent). MUSIC name/length only under the lane; no Offset text in the VIDEO header. Batch 20261213-5: the range time label sits in the ruler-spacer cell on the ruler line (not the timer row, not absolute) and the handles stay as 6px tabs at the ruler bottom under the numbers; the VIDEO strip is measured (inline marginTop/height, remeasured on resize) from the voice lane top to the music lane bottom instead of stretching the whole column.
- SRT: buildMixerCues reads start/end or startSec/endSec; the handler exports captionSegmentsRef (same array as the strip) via buildMixerSrt and saveFile; empty reason "No voice text to export yet." unchanged. Batch 20261213-5: the Export SRT button is a plain button in the Mixer header portal between Download and Close (same style as Download, same handler and disabled/title from srtReason), shown with or without a video, and gone from the dock and the clip editor.
- Video box: .mixer-video-stage container-type inline-size; .mixer-video-caption clamp(9px, 3.4cqw, 22px), 4px 10px, 1.3, max 2 lines, one fixed height per video size (batch 20261213-5: height calc(font * 2 * 1.3 + 8px), so cues never move anything below); size slider no bubble and no visible Size title (aria-label kept); Ctrl+Shift+Space video fullscreen (Mixer document keydown, App skips text fullscreen only with mixerOpen && mixerHasVideo); fullscreen .mixer-video-dock padding/margin 0 and stage flex 1; shortcuts entry + README line. Batch 20261213-5 sizing: the video's own width/height are read on loadedmetadata; portrait fills the available height (voice-lane-top to last-lane-bottom minus measured dock chrome) through the pure src/videoSizing.js helper, the slider maximum equals the filled size (panel min 280px) and a loaded portrait starts at that maximum, while landscape and 1:1 keep the 16:9 frame and the 320-560 slider exactly. The one full screen button is MixerVideo children inside the frame, over the picture bottom-right above the caption, with the Text panel's enter/exit glyphs; the fixed corner exit button is deleted, so full screen has exactly one exit control. No key on the video element, so resizing/full screen switches never remount it or stop playback.
- Video header: after the volume slider, Remove X, Duck (enabled with a video audio track: aria-pressed params.videoDuck, disabled only without videoAudioInfo/videoAudioRemoved, new no-audio/on titles; 0.2.325-beta), Loop (videoLoop, aria-pressed, modulo playback in MixerVideo, repeated drawing in VideoAudioLane), Replace. Dock keeps the fullscreen error, the size slider and the hidden file input (Export SRT moved to the Mixer header in batch 20261213-5). The video Duck envelope is built from the decoded video PCM, resampled to the voice rate and combined with the voice envelope by element-wise minimum, live and in the export; Download mix excludes video audio.
- Batch 20261215-4 (0.2.324-beta): lane header button rows pinned to the bottom with one shared mixer-lane-buttons row; the folder panel is a 280px column beside the lanes; the size slider drives the Voice/SFX/Music lane heights 140-280px through --mixer-lane-h and the video column fills that height; Fullscreen is a real Fullscreen API request on the video stage with an Escape guard; Remove video is the same X and Replace video a refresh arrow; Duck HALTED over the batch size limit; the owner allowed a new task and the full Duck fix shipped in 0.2.325-beta (4 files, >60 lines in MixerPanel).

## Decisions

- Playhead end uses a measured bottom (no hardcoded heights); the icon row stays a normal in-flow row under the lanes.
- Undo/Redo/Zoom were removed from the row only as controls; their functions survive on the controlRef handle and keyboard/wheel.
- The SRT fix is a read-shape change in the pure builder, not a handler rewrite: the handler already used the strip's source.
- Video loop is implemented in the existing playback effect (modulo) and the lane draw (repeated spans); no new engine or export path.
- Duck is implemented (0.2.325-beta): the video PCM is decoded once, the envelope is resampled to the voice rate, combined with the voice envelope by element-wise minimum, and used live and in the export; the button is enabled with a video audio track and disabled without. The old disabled state was the 20261215-4 task 5 halt over the size limit.
- 20261216-1: the video slider sets the video width (min 360px, max half the stage row, at most the room left for lanes); lanes flex 1 1 0 with min-height 112px; all Loop buttons show the same on state via one extended play-active CSS rule.
- 20261216-1 FIX (0.2.330-beta): removed `align-items: stretch` overshoot on `.mixer-lane` grid items by adding `align-self: start`, so voice lane no longer renders at extreme height; other lanes unaffected.
- 20261216-1 FIX (0.2.331-beta): removed hardcoded `max-width: 45%` cap on `.mixer-video-dock` so dock width is set solely by `--mixer-video-w` (computed by mixVideoWidth.js) as designed; retargeted four source tests to assert absence of `max-width: 45%` while keeping `max-width: 100%` regression guard.

## Owner must test live

1. Playhead at the last lane bottom with and without a video, never over the icon row.
2. Ctrl+Z/Ctrl+Y/Ctrl+Shift+Z and wheel zoom; counter centred at narrow/full width; dashed box fully visible; music title only under the lane; no Offset for video.
3. Subtitle size/height at small and big video sizes; size thumb no number; fullscreen corner, Ctrl+Shift+Space toggle, box to the bottom, Esc/icon exit.
4. Video header X/Duck(disabled title)/Loop/Replace; Loop repeats to the mix end; Export SRT saves a file; titles/dropdown teal; Requests counter unchanged.

## Not proven here

JSX/CSS compilation, browser behaviour (video decode/fullscreen/codecs/memory), loop playback, lane repeats, subtitle scaling, the saved .srt, and Duck behaviour are unproven; only source tests and node --check pass. The Duck path is implemented (0.2.325-beta) but its live behaviour is unproven here (no build/browser); source tests pass.
20261216-1: Duck on video and video stutter root causes UNPROVEN (need browser); layout/video/audio/pointer behaviour unproven here; only source tests and node --check pass.

## Known gaps
- Lane heights are source-scan proven only; equal-height layout under resize, fullscreen and zoom needs the owner's live build check (no DOM here).

## Task log (latest)

- 20261215-5 (0.2.325-beta): video Duck full fix (new task after the 20261215-4 halt; owner allowed 4 files/>60 lines in MixerPanel): mixDuck helpers, MixerPanel PCM/ref/caches/button/plan/export, mixCore/mixExport duckEnv, mixPlan videoDuck; 8 new + 7 retargeted tests; 2347/0; JSX/CSS not compiled; browser/live unproven.
- 20261215-4 (0.2.324-beta): Tasks 1-4 DONE, task 5 HALTED over the batch size limit (4 code files, >60 lines in MixerPanel), task 6 DONE; 2339/0; JSX/CSS not compiled; browser/live unproven.
- 20261213 batch 20261213-4 (0.2.290-beta): Tasks 1-5 DONE as above, Task 6 DONE; 2187/0; JSX/CSS not compiled; browser/live unproven; 20261213 video section fixes (0.2.289-beta): 88px box, centred video/title, bubble without px, size row hidden in full screen, pyramid waveform, Remove audio X removed; 2172/0; 20261213 batch 20261213-2 (0.2.288-beta): Tasks 1-6 DONE (subtitles/playhead, strip/dock, waveform/header/captions, app-root full screen, handoff); 2171/0; Older: 0.2.287 corral icons, 0.2.285 chrome height, 0.2.284 range marker lane bottom, 0.2.283 crash fix, 0.2.281 20261213-1 Tasks 2-4, 0.2.280 dock fix, 0.2.279 range marker.