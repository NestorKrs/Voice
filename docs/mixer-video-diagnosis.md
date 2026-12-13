# Mixer video diagnosis (batch 20261213-4, Task 1, read-only)

Date 2026-12-13. Version before 0.2.289-beta. No source file changed by this task.

## Baseline

`npm test` (unfiltered, /workspace/voice): 2172 pass, 0 fail, exit 0.

## Step 0

```
grep -rln "Export SRT" src            -> src/MixerPanel.jsx, src/srt.js (exit 0)
grep -rn "No voice text to export" src -> src/srt.js:89, src/MixerPanel.jsx:2093 (exit 0)
grep -rn "mixer-playhead" src/MixerPanel.jsx src/App.css -> MixerPanel.jsx:4064-4065, App.css:375,493 (exit 0)
```

## V1) Files holding video code (`grep -rli video src`)

- src/MixerPanel.jsx (4225): the panel, the VIDEO header, the dock, the SRT button, the full-screen state props.
- src/MixerVideo.jsx (211): the `<video>` element, its mute/volume, the drag strip, the caption strip, the video audio lane canvas.
- src/VideoRail.jsx (91): the empty dashed 32px strip that loads a video.
- src/VideoPanelBoundary.jsx (40): error boundary around the dock with a Remove fallback.
- src/MixerErrorBoundary.jsx (33): panel-level error boundary.
- src/MixerBrowser.jsx (506): folder tree; "Use as video" loads a file.
- src/mixVideo.js (61): pure video rules (accept limits, target time, resync, rail width).
- src/mixSession.js (70): saved/restored session metadata.
- src/srt.js (112): SRT text builder and the Export SRT disabled reason (the word appears in comments/log text).
- src/App.css (860): every video, strip, dock, caption and full-screen rule.

## V2) Video lane JSX and preview box (MixerPanel.jsx)

- VIDEO header controls row: 4016-4034. Mute button 4020-4025, volume slider 4026-4029, then `mixer-head-actions` 4031-4033 with `<span className="mixer-music-length">Offset {signedOffsetText(videoOffset)}</span>` at 4032.
- Lane: `<VideoAudioLane>` 4035-4049 (peaks, duration, offset, view, drag handlers). File name under the lane: `mixer-lane-caption` 4050-4053 (name centred, duration right). The dock title above the picture is `mixer-video-dock-title` at 4136.
- Preview box: dock 4123-4197. Title 4136, stage 4137-4167 (`<MixerVideo>` 4138-4165), size row 4168-4174 (label 4169, slider 4171, bubble 4172), actions 4175-4194: Full screen 4176-4178, Replace 4180-4182, Remove X 4183, Export SRT 4184-4192, hidden file input 4193.

Answers: "Offset 0.00 s" is the span in the VIDEO header controls row (4032). The round icons (Full screen, Replace, Remove X) are in the dock actions row (4175-4194), not under the picture. The file name under the lane is the `mixer-lane-caption` (4050-4053); the dock title (4136) is above the picture.

## V3) Playhead

JSX: `<div className="mixer-playhead-layer" style="left:208px;right:0;top:0;bottom:0">` 4064, containing `<div className="mixer-playhead" style="left:playheadLeft;top:0;bottom:0">` 4065. CSS: `.mixer-playhead-layer` absolute left 208/right 0/top 0/bottom 0 (App.css:375); `.mixer-playhead` absolute top 0/bottom 0, 2px coral, z-index 4 (App.css:493).

The positioned parent of the playhead line is `.mixer-playhead-layer`; its containing block is `.mixer-timeline-rows` (`position: relative`, App.css:368). Its bottom edge is `bottom: 0` of that layer, i.e. the bottom of `.mixer-timeline-rows`. That box includes the icon row (`.mixer-mix-row`, 4067-4114), which is a sibling AFTER the layer (4064 vs 4067) but inside the same parent, so the layer's full height overlaps the icon row. That is why red reaches the icon row.

Icon row JSX (4067-4114): Folder panel (4068-4075), Loop playback (4076-4083), Undo (4084-4091), Redo (4092-4099), Zoom out (4100-4101), Zoom in (4102-4103), Toggle the range (4104-4113). It is outside the layer in DOM but inside `.mixer-timeline-rows`, so the layer's `bottom: 0` covers it. No hardcoded lane height is used; the layer simply spans the whole timeline.

## V4) Time counter

JSX: `mixer-chip-row` 3740-3747 (spacer 3741, `clip-time-row` 3742-3747 with `mixer-range-times` and `clip-time` 3744), inside `mixer-timeline-headers` 3739, which also contains `mixer-rows-area` 3747. CSS: `.clip-time-row` grid 1fr auto 1fr (App.css:504); `.clip-time` grid-column 2, 19px accent (506); `.mixer-chip-row` grid 208px minmax(0,1fr), margin-bottom 8px (366); `.mixer-timeline-headers` flex column, flex 1 1 auto (365); `.mixer-rows-area` flex row, gap 16px (333); `.mixer-timeline-rows` flex column (368).

Today the counter is centred in the chip row's second column: headers width minus the 208px label column. The wave area is narrower: `.mixer-rows-area` also holds the 32px strip or the dock plus a 16px gap (333), so the lane column is 48px (strip) or dock-width+16px narrower. The element with exactly the wave width is `.mixer-ruler`: the second grid column of `.mixer-ruler-row` (App.css:370-371), width 1fr with the 208px label column excluded. The counter is therefore off-centre by half that difference and shifts when the folder/dock changes width.

## V5) Export SRT

Handler: MixerPanel.jsx 2079-2110. It reads `const segments = captionSegmentsRef.current` (2085), calls `buildMixerCues(segments)` (2091) and `buildMixerSrt(segments)` (2100). If cues.length is 0 it shows the exact string "No voice text to export yet." (2093).

Caption segments are built at 2030-2063 as `{ start: startSec, end: endSec, text: text.text, estimated: text.estimated }` (about 2050). The subtitle strip uses `captionCueAt(captionSegments, position)` (2067, 4146), and `captionCueAt` reads both `start`/`end` and `startSec`/`endSec` (src/mixerCues.js:8-12).

`buildMixerCues` (src/srt.js:53-77) reads only `s.startSec` and `s.endSec` (57-58). For the mixer segments those are undefined, so every segment is filtered out and cues is empty. Root cause: the segment shape (`start`/`end`) does not match the SRT builder's shape (`startSec`/`endSec`); the caption strip's helper tolerates both, the SRT builder does not. The text source is the same `captionSegments` array for the strip and the export; the bug is the key names, not a different source.

## V6) Subtitle strip

JSX: `<div className="mixer-video-caption">{caption || ''}</div>` in src/MixerVideo.jsx:199-201. CSS App.css:459-465: height 88px, box-sizing border-box, flex centred, padding 0 8px, margin-top 4px, background var(--bg-app), color var(--accent), font-size 36px, line-height 1.2, overflow hidden, border-radius 4px.

Too big: font-size 36px with no clamp and no relation to the video width. Too tall: a fixed 88px height plus 4px top margin and 0 8px padding, with no max-line clamp, so a one-line caption still reserves 88px and the box never shrinks.

## V7) Size slider

JSX MixerPanel.jsx:4168-4174: label, `.pill-slider.mixer-video-dock-size-slider` with input min 320 max 560 step 1 (4171) and `<span className="slider-bubble">{videoDockWidth}</span>` (4172). CSS: `.pill-slider .slider-bubble` absolute at the thumb, width/height from --pill (App.css:243); thumb is a plain round teal circle (239-240). The number is rendered by the bubble span, not the thumb.

## V8) Empty video strip

JSX src/VideoRail.jsx:76-90: a `button.video-strip` with a vertical "VIDEO" span and a hidden file input. CSS App.css:478-490: flex 0 0 auto, width 32px, align-self stretch, 1px dashed border, `border-left: none`, `border-radius: 0 4px 4px 0`, background, colour, cursor.

The left edge is not drawn: the rule sets `border-left: none` and a right-only radius, so the left side has no border and no corner. As a flex item it sits after the timeline rows in the 16px gap (App.css:333), so the left edge also has no neighbour line to read it against. Fix: restore a left dashed border and add a 6px left inset so the whole dashed box is visible.

## V9) Music title places

- Music lane header (controls row): `mixer-music-name` and `mixer-music-length` spans at MixerPanel.jsx:3911-3913, inside `.mixer-track-head`.
- Under the lane body: `mixer-lane-caption` 4008-4011 (name centred, duration right).

The header one is the one to remove; the static "MUSIC" label stays at 3878.

## V10) Video audio route

The only playback path is the HTMLVideoElement in MixerVideo.jsx:120-140. Mute/volume are element properties (MixerVideo.jsx:79-86). There is no MediaElementAudioSourceNode, no MediaStreamDestination and no separate buffer for the video. The mix engine and export carry no video: `onDownloadMix` builds the plan from voice+music+SFX (MixerPanel.jsx:1886-1910) and `renderMix` receives no video; the video audio is therefore NOT in the Download mix.

Duck and loop would have to be applied on the video element itself. `duckEnvRef` (176, 650-665, 1886-1895) holds the envelope from `duckEnvelope(voice.samples, rate)`, but it is consumed only by `buildMixPlan`/the engine and by the export's SFX duck; it is not reachable from the video element. A route would need a Web Audio graph (MediaElementSource + gain) or an element-level gain, plus a loop time wrap; that is beyond the 120-line limit for a safe change, so Duck is reported unavailable and the export is left as is.

## V11) Full screen and the Ctrl+Shift+Space gap

App.jsx: `mixerFullscreen`/`mixerFullscreenError` state 485-486; `toggleMixerFullscreen` 507-537 (requestFullscreen on `appRef.current`, refusal message, fullscreenchange listener 539-546); Esc handler 548-559. CSS App.css:698-710 hides the topbar, text panel, col-handle, start-bar and sel-speaker, makes one column, widths the dock to min(100%,1100px), caps the stage video at 70vh, hides the size row, keeps the player bar, and styles the corner exit at top 12/right 12. The bottom gap comes from `.mixer-video-dock { padding: 8px }` and `position: sticky; top: 8px` (App.css:468-470), the hidden size row (707) and the panel/player-bar spacing; the dock's bottom padding and the panel's bottom padding remain in full screen.

App.jsx Ctrl+Shift+Space: `handleTextFullscreen` 400-410 toggles `setTextFullscreen` on ctrl+shift+Space with no check for the Mixer or a video. To skip it, App needs the Mixer's video-loaded state (the Mixer owns `videoUrl`, App does not) and the Mixer must handle the key when a video is loaded.

## V12) Teal

Lane titles: `.mixer-track-head-name` is `color: var(--accent)`, 11px, 600, letter-spacing (App.css:376), so VOICE/SFX/MUSIC/VIDEO are teal today. `.mixer-track-head .mixer-music-name` is also accent (380). The chunk dropdown: `.mixer-head-group select` sets `color: var(--muted)` (App.css:555), which is the rule that hits `.editor-scope-select` (no dedicated rule exists), so it is grey today, not teal.

## Proposal

- Task 2: MixerPanel.jsx (chip row into the lane column, playhead layer into the lanes wrap with a measured bottom, remove four toolbar buttons and add zoomIn/zoomOut to controlRef, remove Offset and the music header name) + App.css (chip margin, video-strip left border/inset, editor-scope-select teal) + new tests/mixerVideoLayoutSource.test.mjs; retarget the toolbar-count and music-name tests.
- Task 3: src/srt.js (buildMixerCues reads start/end as well as startSec/endSec) + tests/mixerSrtSource.test.mjs; handler unchanged except it now gets cues.
- Task 4: MixerPanel.jsx (drop the size bubble, move Full screen into the video stage as an absolute corner button) + App.css (container-type, cqw caption, plain thumb already, fullscreen corner/padding) + App.jsx (skip text fullscreen only with the Mixer open and a video) + shortcuts.js (one Mixer entry) + README.md (one line) + new tests/mixerVideoBoxSource.test.mjs.
- Task 5: MixerPanel.jsx (Remove/Duck/Loop/Replace in the lane controls row, video loop state and modulo playback, lane repeat drawing) + App.css (nothing new beyond reuse) + new tests/mixerVideoHeaderSource.test.mjs; Duck disabled with the exact title if the route cannot be added.
- Task 6: docs/handoff.md and docs/mixer-handoff.md only.

## Stop conditions

Halt on: any new npm test failure that is not one of the named retargets; a JSX brace/parse error found by node --check or the owner's build; a speech request in the Mixer (must be zero); a change to clip editor modules, mixEngine/mixPlan/mixCore/mixExport/clipView/waveformPeaks/projectStore/playerEngine; a new dependency; any "#" colour literal in added CSS; any edit outside the files each task names.