# Mixer handoff

Status: 2026-12-13, version 0.2.293-beta (batch 20261213-5 Tasks 1-5 DONE: diagnosis docs/mixer-ui-fix-diagnosis.md; Export SRT in the Mixer header between Download and Close, no Size title, range time label on the ruler line, VIDEO strip measured voice-top to music-bottom; portrait video fills the panel height by aspect with the slider maximum at the filled size (new src/videoSizing.js), subtitle box fixed height per video size, one full screen icon over the picture and no corner exit button in full screen; the 11 docs/lint-warnings.txt warnings fixed with no behaviour change and the trim/fade drags untouched; 2207/0). Task 5 handoff DONE (this file and docs/handoff.md). Earlier: 20261213-4 Tasks 1-5 DONE 0.2.290-beta (playhead last lane, Undo/Redo/Zoom out of the icon row with controlRef kept, timer centred +12px, dashed box 6px, teal titles/dropdown, music title under the lane, no Offset; SRT start/end fix; cqw subtitle, plain size thumb, fullscreen corner, Ctrl+Shift+Space, fullscreen bottom gap; Remove/Duck(disabled)/Loop/Replace in the video header, loop modulo and lane repeats, Duck unavailable title; 2187/0), 20261213-1 Tasks 2-4 DONE 0.2.281, crash fix 0.2.283, range marker 0.2.279, corral icons 0.2.287, 20261213-2 Tasks 1-6 DONE 0.2.288, video section fixes 0.2.289. Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build

- Layout: playhead layer measured to the last lane bottom (VIDEO with video, MUSIC without) via useLayoutEffect/playheadBottom; icon row and captions outside it. Undo/Redo/Zoom buttons gone from .mixer-mix-row; controlRef undo/redo/zoomIn/zoomOut kept. Timer chip 208px + 1fr, margin-bottom 20px (8 + 12). Dashed .video-strip margin-left 6px, dashed left border. Lane titles and .mixer-head-group .editor-scope-select use var(--accent). MUSIC name/length only under the lane; no Offset text in the VIDEO header. Batch 20261213-5: the range time label sits in the ruler-spacer cell on the ruler line (not the timer row, not absolute) and the handles stay as 6px tabs at the ruler bottom under the numbers; the VIDEO strip is measured (inline marginTop/height, remeasured on resize) from the voice lane top to the music lane bottom instead of stretching the whole column.
- SRT: buildMixerCues reads start/end or startSec/endSec; the handler exports captionSegmentsRef (same array as the strip) via buildMixerSrt and saveFile; empty reason "No voice text to export yet." unchanged. Batch 20261213-5: the Export SRT button is a plain button in the Mixer header portal between Download and Close (same style as Download, same handler and disabled/title from srtReason), shown with or without a video, and gone from the dock and the clip editor.
- Video box: .mixer-video-stage container-type inline-size; .mixer-video-caption clamp(9px, 3.4cqw, 22px), 4px 10px, 1.3, max 2 lines, one fixed height per video size (batch 20261213-5: height calc(font * 2 * 1.3 + 8px), so cues never move anything below); size slider no bubble and no visible Size title (aria-label kept); Ctrl+Shift+Space video fullscreen (Mixer document keydown, App skips text fullscreen only with mixerOpen && mixerHasVideo); fullscreen .mixer-video-dock padding/margin 0 and stage flex 1; shortcuts entry + README line. Batch 20261213-5 sizing: the video's own width/height are read on loadedmetadata; portrait fills the available height (voice-lane-top to last-lane-bottom minus measured dock chrome) through the pure src/videoSizing.js helper, the slider maximum equals the filled size (panel min 280px) and a loaded portrait starts at that maximum, while landscape and 1:1 keep the 16:9 frame and the 320-560 slider exactly. The one full screen button is MixerVideo children inside the frame, over the picture bottom-right above the caption, with the Text panel's enter/exit glyphs; the fixed corner exit button is deleted, so full screen has exactly one exit control. No key on the video element, so resizing/full screen switches never remount it or stop playback.
- Video header: after the volume slider, Remove X, disabled Duck (title "Video duck is not available yet."), Loop (videoLoop, aria-pressed, modulo playback in MixerVideo, repeated drawing in VideoAudioLane), Replace. Dock keeps the fullscreen error, the size slider and the hidden file input (Export SRT moved to the Mixer header in batch 20261213-5). Video audio is HTMLVideoElement volume, so Duck is unavailable; Download mix excludes video audio.

## Decisions

- Playhead end uses a measured bottom (no hardcoded heights); the icon row stays a normal in-flow row under the lanes.
- Undo/Redo/Zoom were removed from the row only as controls; their functions survive on the controlRef handle and keyboard/wheel.
- The SRT fix is a read-shape change in the pure builder, not a handler rewrite: the handler already used the strip's source.
- Video loop is implemented in the existing playback effect (modulo) and the lane draw (repeated spans); no new engine or export path.
- Duck is disabled rather than fake-enabled: the video audio is not in the engine, so a duck envelope cannot be applied without changing the audio/export path.

## Owner must test live

1. Playhead at the last lane bottom with and without a video, never over the icon row.
2. Ctrl+Z/Ctrl+Y/Ctrl+Shift+Z and wheel zoom; counter centred at narrow/full width; dashed box fully visible; music title only under the lane; no Offset for video.
3. Subtitle size/height at small and big video sizes; size thumb no number; fullscreen corner, Ctrl+Shift+Space toggle, box to the bottom, Esc/icon exit.
4. Video header X/Duck(disabled title)/Loop/Replace; Loop repeats to the mix end; Export SRT saves a file; titles/dropdown teal; Requests counter unchanged.

## Not proven here

JSX/CSS compilation, browser behaviour (video decode/fullscreen/codecs/memory), loop playback, lane repeats, subtitle scaling, the saved .srt, and Duck behaviour are unproven; only source tests and node --check pass.

## Task log (latest)

- 20261213 batch 20261213-4 (0.2.290-beta): Tasks 1-5 DONE as above, Task 6 DONE; 2187/0; JSX/CSS not compiled; browser/live unproven.
- 20261213 video section fixes (0.2.289-beta): 88px box, centred video/title, bubble without px, size row hidden in full screen, pyramid waveform, Remove audio X removed; 2172/0.
- 20261213 batch 20261213-2 (0.2.288-beta): Tasks 1-6 DONE (subtitles/playhead, strip/dock, waveform/header/captions, app-root full screen, handoff); 2171/0.
- Older: 0.2.287 corral icons, 0.2.285 chrome height, 0.2.284 range marker lane bottom, 0.2.283 crash fix, 0.2.281 20261213-1 Tasks 2-4, 0.2.280 dock fix, 0.2.279 range marker.