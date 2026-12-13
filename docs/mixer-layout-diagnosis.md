# Mixer Layout Diagnosis

## V1: Mixer Body Element Tree

Wrappers in JSX order:
1. `mixer-panel` — flex column, gap 16
2. `mixer-body` — flex row, gap 12 (optional `mixer-browser` 300px)
3. `mixer-timeline-headers` — grid `208px | minmax(0,1fr) | var(--video-rail-width)`
   - Row 1: `mixer-video-row` (spans 3 cols) — video + footer (mute, volume, remove, Export SRT)
   - Row 2, col 1: `mixer-track-heads` (flex col, 208px) — spacer (54px) + 4 heads (140px, gap 16)
   - Row 2, col 2: `mixer-timeline` (grid 1fr/1fr, ref=timelineRef)
     - `mixer-lanes-wrap` (flex col, ref=lanesWrapRef): playhead (absolute, left:%), `clip-time-row` (grid, 34px), `mixer-ruler` (20px, canvas), `mixer-lanes` (flex col, gap 16, ref=lanesRef) — 4 tracks: `mixer-track` > `mixer-lane` (140px)
   - Row 2, col 3: `video-rail` (grid-col:3, grid-row:2/-1)
4. `mixer-mix-row` — toolbar
5. `VideoRail` (sibling of `mixer-body`) — load/replace rail
6. `mixer-message` — status

**1060px limit**: `.mixer-timeline` has `grid-column:2` where col 2 is `minmax(0,1fr)`. `VideoRail` is separate flex child of `.mixer-panel`, so grid reserves col 3 (280px/32px) but rail renders outside it → empty area on right.

## V2: Track Heads & Lanes

**Separate columns**: Heads in `.mixer-track-heads` (grid-row:2 of headers), lanes in `.mixer-lanes` (inside `mixer-timeline` > `mixer-lanes-wrap` > grid-row:1). Independent flows.

**Heights/gaps**: Heads 140px + 16px gap; spacer 54px. Lanes 140px + 16px gap. No lane spacer.

**Drift**: Video row pushes heads down; lanes start at inner grid-row:1. Spacer matches readout+ruler but ruler inside lanes-wrap. `is-short` heads (96px) for empty SFX/MUSIC desync further.

## V3: Video Row, `<video>`, Handlers

**Markup** (`videoUrl` only): `mixer-video-row` > `MixerVideo` + footer (mute btn, volume slider, remove X, Export SRT).

**`<video>`**: Single `videoRef` in `MixerVideo`. No ref callback. Sync effect deps: `[playing, positionSec, offsetSec, durationSec, visible, url, onPlayError]`. Remount at new JSX position re-runs effect but `videoRef` survives if component identity kept.

**Handlers/state** (MixerPanel): `videoMuted`/`videoVolume`, `toggleVideoMute`, `setVideoAudioVolume`, `handleRemoveVideo`, `onExportVideoSrt`, drag strip handlers. Drop: panel `onDrop` → `applyVideoFile`; `VideoRail` dragHandlers → `handleFiles` → `onReplace`/`onLoadMusic`.

**Replace box**: `VideoRail` collapsed (Video/Drop video), expanded empty (Load video + audio offer), expanded loaded (Drop to replace + Replace video). Drop overlay: `video-rail-drop-active`.

**VIDEO head/lane**: Head — name, title, offset, duration. Lane — `VideoAudioLane` (waveform, name, offset).

## V4: Timer Chip

**Markup**: `clip-time-row` (grid 1fr auto 1fr) in `mixer-lanes-wrap`, before `mixer-ruler`. Height 34px. Ruler: 20px, dark bg.

**Overlap**: Chip row and ruler are adjacent flex children of `mixer-lanes-wrap`, no gap. Chip row height 34px > readout line; ruler bg starts at top edge → 3px overlap.

## V5: Playhead

**Two elements**: `.mixer-playhead` (line, ref=playheadRef) + `.mixer-playhead-handle` (triangle, ref=playheadHandleRef). Both in `.mixer-timeline` (position:relative), `left:%` from `secToX`.

**Ruler**: `.mixer-ruler` canvas in `mixer-lanes-wrap`.

**If head+lane = one grid row**: Playhead uses `timelineRef` rect (works). `rangeArea` measures `lanesWrapRef` + `voiceCanvasRef` (still wraps all lanes). `seekAt` uses `timelineRef` (works). `pxPerSec` from lane rect changes if lane height changes but `mixSeconds` uses sample durations. **Alignment unproven.**
## V6: Empty-Lane Hints & Centre Line

**SFX**: `mixer-lane-empty` (`sfxHint`) + `mixer-sfx-divider` (top:70px, 1px line) + `mixer-sfx-hint` (top:70px, "CLICK OR DROP...").

**Music**: `mixer-lane-empty` (`musicHint`).

**Two hints**: `.mixer-lane-empty` (variable) and `.mixer-sfx-hint` (uppercase fixed).

**Centre line**: `.mixer-sfx-divider` at `top:70px` cuts through vertical centre of `.mixer-lane-empty` (height 140px, inset:0).
## V7: Tests Asserting Structure
- `mixerLayoutSource.test.mjs` — `.mixer-panel`, `.mixer-timeline`, `<MixerPanel>` once
- `mixerTrackHeadersSource.test.mjs` — head names, mute, volume, remove
- `mixerTrackLayoutSource.test.mjs` — `.mixer-track-head`, `.mixer-lane`, grid cols
- `mixerVideoLayoutSource.test.mjs` — `.mixer-video-row`, `<video>` count, `VideoRail`, replace, Export SRT
- `mixerVideoRailSource.test.mjs` — `VideoRail` collapsed/expanded, drop, replace
- `mixerSfxLaneSource.test.mjs` — `.mixer-sfx-lane`, `.mixer-sfx-block`, `.mixer-sfx-hint`, drag
- `mixerLayoutFixSource.test.mjs` — `.mixer-body`, `.mixer-timeline-headers` grid
- `mixerFullWidthSource.test.mjs` — timeline width, lane stretch
- `mixerChromeLayoutSource.test.mjs` — toolbar, `mixer-mix-row`

## Proposal (Tasks 2 & 3)

1. **Track rows**: `.mixer-track-row` (grid `208px minmax(0,1fr)`) × 4. Head=col1 (`align-self:stretch`), lane=col2. Remove spacer. Gap 16px.
2. **Ruler row**: `.mixer-ruler-row` (same 2 cols, empty 208px + ruler). All in `.mixer-timeline-rows` (position:relative).
3. **Playhead layer**: One element in `.mixer-timeline-rows` (`left:208px;right:0;top:0;bottom:0`).
4. **Chip row**: `.mixer-chip-row` above `.mixer-timeline-rows` (2 cols, chip centred in col2, `margin-bottom:8px`).
5. **Timeline width**: Remove limit; wrapper `width:100%;min-width:0`.
6. **Hints**: One per empty lane (longer limit text). Remove `.mixer-sfx-hint`/`.mixer-sfx-divider`. Remaining hint: `background:var(--bg-panel);padding:2px 10px;position:relative;z-index:1`.
7. **Video dock** (Task 3): `.mixer-body` → 2-col grid (`minmax(0,1fr) auto`, gap 16, `align-items:start`). Col1=timeline+toolbar. Col2=`.mixer-video-dock` (sticky, 16:9, S/M/L, controls, replace/Export SRT). Renders only when `videoUrl`. <1100px: 1 col, dock static above.
## Stop Conditions

1. Video sync breaks on remount (effect deps `url`/`positionSec`/`playing` cause re-seek) — **UNPROVEN**.
2. MixerPanel.jsx >160 changed lines (Task 2) or App.css >80 — halt.
3. MixerPanel.jsx >120 changed lines (Task 3) or App.css >80 — halt.
4. Handler/effect/engine code in src/App.jsx must change — halt.
5. `paintPlayhead`/`seekAt` need rewrite — halt.
6. Drag/drop handlers reference old DOM and can't be retargeted without logic changes — halt.
## Baseline
`npm test`: 2101 pass, 0 fail (0.2.277-beta).