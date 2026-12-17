# Mixer lane height diagnosis (Voice lane fills the whole panel height)

## Step 0
- package.json version: 0.2.332-beta (this task bumps it to 0.2.333-beta).
- CHANGELOG first "## " line: `## 0.2.332-beta - 2026-12-17`.
- CHANGELOG entries from 0.2.328-beta to current mentioning lane, height, video width or Mixer layout, with the files they name:
  - 0.2.332-beta: voice lane canvas out of flow so it cannot measure the lane and write its size back (App.css `.mixer-lane:not(.mixer-lane-video) > .mixer-lane-canvas`; tests/mixerLayoutFixSource.test.mjs)
  - 0.2.331-beta: removed the hardcoded `max-width: 45%` cap on `.mixer-video-dock` (App.css `.mixer-video-dock`)
  - 0.2.330-beta: removed `align-items: stretch` overshoot via `align-self: start` so the voice lane no longer renders at extreme height (App.css `.mixer-lane`)
  - 0.2.329-beta: removed the duplicate `max-width: 100%` overriding the `max-width: 45%` cap on `.mixer-video-dock` (App.css `.mixer-video-dock`)
  - 0.2.328-beta: lanes `flex 1 1 0` with `min-height 112px` (App.css `.mixer-lane`; MixerPanel.jsx lane markup)

## Part A - evidence

a) CSS rules in src/App.css that size the lane wrapper/row/lanes/header/body/canvas, `.mixer-stage-row` and `.mixer-lanes-block` (file order; selectors appearing more than once marked [xN]):
- `.app { display: flex; flex-direction: column; height: 100vh; padding-bottom: 28px; }` (app root, definite height)
- `.columns { ... flex: 1; min-height: 0; overflow: hidden; }`
- `.panel { display: flex; flex-direction: column; ... min-height: 0; overflow: auto; }`
- `.mixer-panel { ... flex: 1; min-height: 0; overflow-y: auto; ... }` (App.css `.mixer-panel`)
- `.mixer-lanes-block { display: flex; flex-direction: column; gap: 0; flex: 1 1 0; min-width: 0; }` (no min-height, no definite height)
- `.mixer-lanes-wrap { position: relative; width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 0; }` (no min-height)
- `.mixer-lanes { position: relative; flex: none; display: flex; flex-direction: column; gap: 16px; }` (no min-height, no definite height)
- `.mixer-lane { position: relative; flex: 1 1 0; min-height: 112px; min-width: 0; border: ...; overflow: hidden; align-self: start; }` [height via min-height: 112px, flex: 1 1 0]
- `.mixer-lane-music { display: flex; flex-direction: column; }`
- `.mixer-lane canvas { display: block; width: 100%; height: 100; }`
- `.mixer-lane:not(.mixer-lane-video) > .mixer-lane-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }`
- `.mixer-video-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }`
- `.mixer-lane-collapsed { height: var(--mixer-collapsed-height); border-style: dashed; ... }` [fixed height 96px on a lane]
- `.mixer-stage-row { display: flex; align-items: stretch; gap: 12px; min-width: 0; flex: 1 1 0; }` (no min-height)

b) Inline styles in src/MixerPanel.jsx on those elements: none set height/flex/minHeight/maxHeight on the lane wrapper, lane row, lanes, lane header or lane body. The lane `<div>`s use `className` only (no `style=`). Inline `style={{ '--val': ... }}` appears on volume pill sliders, which are not lanes and are untouched.

c) Where the voice canvas gets its height: no `height` attribute, no `style.height`. The draw effect measures `voiceCanvas.getBoundingClientRect()` and writes `canvas.width`/`canvas.height` (the pixel buffer) from the measured CSS box (MixerPanel.jsx redraw effect, `.mixer-lane-canvas`). The canvas is `position: absolute; inset: 0` (out of flow since 0.2.332), so the buffer write does NOT feed back into layout. No feedback loop in the current code: lane height is set by the flex/grid container, not by the canvas. The loop that locked the voice lane at panel height existed before 0.2.332 (canvas in flow); it is already broken, but the equal-share invariant still does not hold.

d) Height chain from app root to the lane wrapper, first ancestor lacking `min-height: 0` or a definite height:
- `.app` height: 100vh (definite)
- `.columns` min-height: 0
- `.panel` min-height: 0
- `.mixer-panel` min-height: 0
- `.mixer-body` { display: block; min-width: 0; } <-- FIRST ancestor lacking min-height: 0 or a definite height
- `.mixer-stage-row` flex: 1 1 0 (no min-height)
- `.mixer-lanes-block` flex: 1 1 0 (no min-height)
- `.mixer-lanes-wrap` width: 100% (no min-height)
- `.mixer-lanes` (the wrapper, no min-height in the original rule)

e) Lanes in the DOM when only a voice is loaded: voice, SFX and Music lanes are rendered; the Video lane is NOT rendered (only rendered when `videoUrl` is set). The vertical `.video-strip` (labelled VIDEO at the right edge) IS rendered when no video is loaded. SFX and Music are not visible in the screenshot because they are rendered but collapsed/pushed out: the voice lane (flex: 1 1 0 consuming available height via its in-flow canvas) takes the available height while SFX/Music sit at their 112px minimum, so they are pushed out of the visible area (rendered, not clipped or zero-height).

f) Hand computation for a 740px lane wrapper with 3 lanes using the original rules exactly: `.mixer-lanes` is `flex: none` (content-sized) and `.mixer-lane` is `flex: 1 1 0; min-height: 112px`, so each lane resolves to its 112px minimum, total ~336px, NOT 740. The voice lane does NOT get 246.67px because the wrapper has no definite height (ancestors lack min-height: 0, see d) and the voice canvas (in flow before 0.2.332, measured and written back, see c) expanded the voice lane to fill the panel instead. With the new grid rule `repeat(3, minmax(112px, 1fr))` on a 740px wrapper each lane is 740 / 3 = 246.67px.

g) Root cause (one line): lane height came from the content/flex distribution (`.mixer-lane: flex: 1 1 0; min-height: 112px` inside a content-sized `.mixer-lanes: flex: none`) up a chain whose first ancestor `.mixer-body` lacks `min-height: 0` or a definite height, so the voice lane expanded to fill the panel. Layer: CSS cascade + ancestor chain. Rules/lines from earlier attempts now dead, duplicated or conflicting: `.mixer-lane { align-self: start; }` (0.2.330 attempt, deleted), `.mixer-lane-collapsed { height: var(--mixer-collapsed-height); }` (fixed collapsed height, conflicts with equal grid, deleted), `.mixer-lane { flex: 1 1 0; min-height: 112px; }` (replaced by the grid template).
