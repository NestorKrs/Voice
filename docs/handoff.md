# Handoff

Version: 0.2.291-beta (2026-12-13). Backup counter: 1 in docs/backup-log.md. Batch 20261213-4: Tasks 1-5 DONE, Task 6 handoff DONE (this file and docs/mixer-handoff.md). The batch start version was 0.2.289-beta, so the batch PATCH bump is 0.2.290-beta; the ClipEditor unmount fix after it is 0.2.291-beta. Earlier: 20261213-1 Tasks 2-4 DONE, the 20261213 crash fix DONE, the range marker lane-bottom fix DONE, the corral bar icons DONE; 20261213-2 Tasks 1-6 DONE; the video section fixes DONE.

## State

- Layout pass (Task 2): the playhead layer is measured to the bottom of the last lane (VIDEO with a video, MUSIC without) through useLayoutEffect and a playheadBottom state; the icon row and lane captions are outside that range. Undo, Redo and Zoom out/Zoom in are gone from the icon row; Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, wheel zoom and the controlRef undo/redo/zoomIn/zoomOut still work (zoomInRef/zoomOutRef point at the live handlers). The timer chip row is a 208px + 1fr grid with a 20px gap above the lanes (8px + 12px), matching the ruler width; the clip-time text stays centred in the wave-area column. The dashed VIDEO strip has margin-left 6px and a dashed left border so its full edge shows. VOICE/SFX/MUSIC/VIDEO titles and .mixer-head-group .editor-scope-select use var(--accent). The music file name/length are only under the MUSIC lane; the VIDEO header has no Offset text.
- SRT (Task 3): buildMixerCues now reads start/end OR startSec/endSec, so the handler's captionSegmentsRef (start/end, the same array the strip shows) exports. The button keeps the disabled reason "No voice text to export yet." and the existing save-file-first flow; no new format logic.
- Video box (Task 4): .mixer-video-stage is a size container; .mixer-video-caption is clamp(9px, 3.4cqw, 22px), 4px 10px, line-height 1.3, max 2 lines, no min-height or 88px box; the size slider has no bubble/number; the fullscreen button is absolutely positioned bottom-right inside the video stage; Ctrl+Shift+Space toggles video fullscreen while the Mixer is open with a video (MixerPanel document listener, App.jsx skips its text toggle only when mixerOpen && mixerHasVideo; otherwise the text fullscreen is unchanged); fullscreen drops the dock bottom margin/padding and lets the stage fill.
- Video header (Task 5): the VIDEO controls row now has, after the volume slider, Remove X, a disabled Duck with the exact title "Video duck is not available yet.", Loop (videoLoop state, aria-pressed, modulo playback in MixerVideo and repeated lane drawing in VideoAudioLane), and Replace. The dock keeps only the fullscreen error, Export SRT and the hidden file input. The lane draws repeated waveform blocks to the mix end when looping. The video audio is the HTMLVideoElement volume, not the engine, so Duck is unavailable and disabled; the Download mix still excludes video audio.
- Shortcut/README: the Mixer group has Ctrl+Shift+Space "Toggle the video full screen (only with a video loaded)"; README lists it under Mixer.

## Verified here

- Full npm test: 2187 pass, 0 fail (after bookkeeping). node --check on src/srt.js and the new/retargeted test files passes. JSX/CSS are not compiled here.
- New: tests/mixerSrtSource.test.mjs (pure start/end cues, SRT blocks, old shape still works, handler source reads captionSegmentsRef/buildMixerSrt and the empty message), tests/mixerVideoBoxSource.test.mjs (cqw/clamp, no thumb number, fullscreen in the box, keydown+App skip, shortcut/README, fullscreen gap), tests/mixerVideoHeaderSource.test.mjs (four buttons in order, dock/box icon counts, loop modulo/repeat, Duck disabled title, no speech/counter/fetch).
- Retargeted: mixerVideoLayoutSource (dock no Replace/Remove, header four), mixerVideoLane (dock Export SRT only, header four), mixerVideoMuteSource (header Remove, dock none), mixerVideoDockSource (header remove/replace handlers), mixerVideoPanelSource (dock no icon buttons, header Remove/Replace).
- Playhead end, centring, dashed border, colours, subtitle scaling, fullscreen, the shortcut, loop, Duck and the saved .srt are not proven here; JSX/CSS not compiled.

## Owner must test live (batch 20261213-4)

1. No video: playhead stops at the music lane bottom; with a video, at the video lane bottom, never over the icon row.
2. Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z and wheel zoom still work; counter centred on the wave area at narrow and full width, clear of the ruler; dashed Load video box fully visible; music title only under the music lane; no Offset text for video.
3. Subtitle small on a small video, large at the biggest size, box only as tall as the text; size thumb has no number; fullscreen button bottom-right of the box; Ctrl+Shift+Space toggles it; box reaches the bottom; Esc and the icon exit.
4. Video header shows X, Duck (disabled with its exact title), Loop, Replace; Loop repeats to the end of the mix; Export SRT saves a file; titles and chunk dropdown teal; Requests counter never changes.

## Known gaps / Unsure

- Duck is disabled because the video audio is the HTMLVideoElement volume and the duck envelope is not reachable there; enabling it would need an engine/media route and would change the exported mix if it joined it.
- Video loop playback, lane repeat drawing, subtitle scaling, fullscreen behaviour and the SRT save file are unproven here (no browser/video).
- The icon-row removal is source-verified; no browser check of the resulting layout.

## Next steps

Owner: run the live checks above, paste any issue, then commit. If clean, the batch is done.

## Files not yet committed

src/MixerPanel.jsx, src/App.jsx, src/App.css, src/MixerVideo.jsx, src/shortcuts.js, README.md, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-video-diagnosis.md, tests/mixerSrtSource.test.mjs, tests/mixerVideoBoxSource.test.mjs, tests/mixerVideoHeaderSource.test.mjs, and the retargeted mixerVideo* tests.

## Task log (latest)

- 2026-12-13 ClipEditor unmount flush fix (0.2.291-beta): the unmount cleanup used the timer-local `store`; now `storeRef.current.save`, so unmounting with pending cuts/names/fades no longer throws ReferenceError; test added; full npm test 2188/0; JSX not compiled; browser/live unproven.
- 20261213 batch 20261213-4 (0.2.290-beta): Tasks 1-5 DONE as above, Task 6 handoff DONE; full npm test 2187/0; JSX/CSS not compiled; browser/live unproven.