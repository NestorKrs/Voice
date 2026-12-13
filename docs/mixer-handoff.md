# Mixer handoff

Status: 2026-12-13, version 0.2.290-beta (batch 20261213-4 Tasks 1-5 DONE: playhead last lane, Undo/Redo/Zoom out of the icon row with controlRef kept, timer centred +12px, dashed box 6px, teal titles/dropdown, music title under the lane, no Offset; SRT start/end fix; cqw subtitle, plain size thumb, fullscreen corner, Ctrl+Shift+Space, fullscreen bottom gap; Remove/Duck(disabled)/Loop/Replace in the video header, loop modulo and lane repeats, Duck unavailable title; 2187/0). Task 6 handoff DONE (this file and docs/handoff.md). Earlier: 20261213-1 Tasks 2-4 DONE 0.2.281, crash fix 0.2.283, range marker 0.2.279, corral icons 0.2.287, 20261213-2 Tasks 1-6 DONE 0.2.288, video section fixes 0.2.289. Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build

- Layout: playhead layer measured to the last lane bottom (VIDEO with video, MUSIC without) via useLayoutEffect/playheadBottom; icon row and captions outside it. Undo/Redo/Zoom buttons gone from .mixer-mix-row; controlRef undo/redo/zoomIn/zoomOut kept. Timer chip 208px + 1fr, margin-bottom 20px (8 + 12). Dashed .video-strip margin-left 6px, dashed left border. Lane titles and .mixer-head-group .editor-scope-select use var(--accent). MUSIC name/length only under the lane; no Offset text in the VIDEO header.
- SRT: buildMixerCues reads start/end or startSec/endSec; the handler exports captionSegmentsRef (same array as the strip) via buildMixerSrt and saveFile; empty reason "No voice text to export yet." unchanged.
- Video box: .mixer-video-stage container-type inline-size; .mixer-video-caption clamp(9px, 3.4cqw, 22px), 4px 10px, 1.3, max 2 lines, no min-height; size slider no bubble; fullscreen button absolute bottom-right in the stage; Ctrl+Shift+Space video fullscreen (Mixer document keydown, App skips text fullscreen only with mixerOpen && mixerHasVideo); fullscreen .mixer-video-dock padding/margin 0 and stage flex 1; shortcuts entry + README line.
- Video header: after the volume slider, Remove X, disabled Duck (title "Video duck is not available yet."), Loop (videoLoop, aria-pressed, modulo playback in MixerVideo, repeated drawing in VideoAudioLane), Replace. Dock keeps fullscreen error, Export SRT and hidden file input. Video audio is HTMLVideoElement volume, so Duck is unavailable; Download mix excludes video audio.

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