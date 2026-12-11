# Mixer chrome diagnosis (read-only)

Date: 2026-12-11. Version: 0.2.270-beta (package.json:4, CHANGELOG.md:3). Read-only: no `src/`, `tests/`, `package.json`, `CHANGELOG.md` or `docs/handoff.md` edited; this doc is the only file written. No `npm test` (task says read-only). No version bump, no vship.

## Step 0 anchors

- `package.json:4` `"version": "0.2.270-beta"`; `CHANGELOG.md:3` `## 0.2.270-beta - 2026-12-11`. Match.
- `grep -n -F 'className="mixer-mix-row"' src/MixerPanel.jsx` -> 3584, count 1.
- `grep -n -F 'className="clip-time-row"' src/MixerPanel.jsx` -> 3581, count 1.
- `grep -n -F 'className="mixer-range-times"' src/MixerPanel.jsx` -> 3750, count 1.
- `grep -n -F '.mixer-mix-row {' src/App.css` -> 495, count 1; `.clip-time-row {` -> 498, count 1; `.mixer-range-times {` -> 387, count 1; `.mixer-ruler {` -> 379, count 1; `.mixer-timeline-headers {` -> 364, count 1.
- `.mixer-lanes-wrap {` -> 378 (base) and 689 (`@media (max-width: 900px)` override: `flex: none; width: 100%`). The base rule is unique; the second is a scoped mobile override, not a duplicate definition. If the owner's Step 0 treats any second hit as ambiguous, this is the one line to re-read; the gap analysis uses 378 because the media query does not set `gap`.

## a) Toolbar

Current DOM (top of the panel):

```
src/MixerPanel.jsx:3581  <div className="clip-time-row"> ... </div>
src/MixerPanel.jsx:3584  <div className="mixer-mix-row">
src/MixerPanel.jsx:3586  Folder panel button (aria-label="Folder panel")
src/MixerPanel.jsx:3595  Loop playback button
src/MixerPanel.jsx:3604  Undo button
src/MixerPanel.jsx:3612  Redo button
src/MixerPanel.jsx:3617  Zoom out button
src/MixerPanel.jsx:3618  Zoom in button
src/MixerPanel.jsx:3621  Toggle the range button
src/MixerPanel.jsx:3631  </div> .mixer-mix-row close
src/MixerPanel.jsx:3632  <div className="mixer-body">
```

The row is a panel-level flex child: `.mixer-panel` (App.css:329, flex column, gap 16, padding 16 20, overflow-y auto), after `.clip-time-row` and before `.mixer-body`. CSS: App.css:495 `flex: none; display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px`.

208px header design from 0.2.268:

- App.css:364 `.mixer-timeline-headers { display:grid; grid-template-columns:208px minmax(0,1fr); align-items:start; gap:0; flex:1 1 auto; min-width:0; }`
- :365 `.mixer-track-heads { display:flex; flex-direction:column; width:208px; flex:none; }`
- :366 `.mixer-head-spacer { flex:none; height:20px; margin-bottom:12px; }`
- :367 `.mixer-track-head { ... height:140px; margin-bottom:16px; ... }`
- :368 `:last-child { margin-bottom:0 }`, :369 `.is-short { height:44px }`, :377 `.mixer-lane-collapsed { height:44px; dashed }`
- The header column's 20 + 12 + 140 + 16 mirrors the timeline column's ruler 20 + wrap gap 12 + lane 140 + track gap 16, so the VOICE head top and the voice lane top both sit 32px below the timeline top. The toolbar is outside this grid (above `.mixer-body`), so it does not participate in the 208px alignment.

Moving the row under all lanes:

- CSS-only: keep the div where it is and use flex `order` on `.mixer-mix-row` vs `.mixer-body` inside `.mixer-panel`. The row would render after the body, under the lanes, but still span the full panel width (including the browser column) and stay outside the timeline column. Reset `margin-top:0` (the current 12px would add space) and check the gap before `.mixer-message`. DOM order and all text/order source assertions stay the same. This is the only CSS-only option; CSS cannot move a panel-level sibling into `.mixer-timeline`.
- Markup: move the `.mixer-mix-row` div into `.mixer-lanes-wrap` after `.mixer-lanes` (MixerPanel.jsx:3755) so it sits under the lanes in the 1fr column. This is a JSX move, not a reorder; the row width becomes the lane column. It breaks three source-scan order assertions:
  - tests/mixerTrackLayoutSource.test.mjs:28-33 (`mixRow < ruler`)
  - tests/mixerTimelineSource.test.mjs:44-53 (`mixRow < ruler`)
  - tests/mixerTrackHeadersSource.test.mjs:42-47 (`mixRow < ruler`)
  Row slices: mixerFxButtonsSource.test.mjs:13-14 slices rowAt..mixer-message; mixerSfxLaneSource.test.mjs:172-173 same; mixerSfxLaneSource.test.mjs:206-208 slices rowAt..mixer-body, so a move after `.mixer-body` makes that slice empty (its "not in row" assertion passes vacuously). A move before `.mixer-message` keeps the fx/zoom/sfx first slices meaningful.
- Layout breaks: the row would no longer span the browser column; the panel's 12px margin-top and 16px gap would need resetting; inside the lanes wrap the 12px gap would separate it from the last lane; the row would be in the scroll content below the lanes (not fixed). If it stays in `.mixer-panel` with `order`, it still spans the full width and is below the browser column, not aligned to the lanes.
- Recommendation: "under all lanes" in the timeline column needs markup and the three order tests need retargeting (owner decision). "Under the panel/body" is CSS-only and the tests keep passing.

## b) Counter/timer

- The only readout: MixerPanel.jsx:3581-3583:
```
<div className="clip-time-row">
  <span className="clip-time" ref={readoutRef}>{formatTime(Math.round(position * (voiceInfo ? voiceInfo.rate : 1)), voiceInfo ? voiceInfo.rate : 1)} / {voiceInfo ? formatTime(voiceInfo.total, voiceInfo.rate) : '0:00.000'}</span>
</div>
```
It prints current position / total. There is no separate counter element in the Mixer panel: `grep -n -i counter src/MixerPanel.jsx` returns no hits, and `grep -n -i timer` hits only `mixSaveTimerRef`/`statusTimerRef` (timer ids), not a count; the only visible count is `Clips ({pushedClips.length})` in the scope option at MixerPanel.jsx:3573. If the owner means a separate clip count, it is not above the first lane today.
- CSS: App.css:498 `.clip-time-row { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; }`; :510 `.clip-time { grid-column:2; font-size:19px; ... background:rgba(0,0,0,0.55); border:1px solid var(--line); border-radius:6px; padding:4px 14px; }`.
- The readout is a child of `.mixer-panel` (:329 flex column, gap 16, padding 16 20, overflow-y auto), before `.mixer-mix-row` (:3584) and before `.mixer-body` (:3632). It is not inside the timeline column.
- Gap above the first lane: the first lane is the voice lane at MixerPanel.jsx:3756-3762 (`.mixer-track` 3756, `.mixer-lane` 3757, 140px App.css:400). Chain from the readout: panel gap 16 (App.css:329) -> toolbar margin-top 12 (:495) -> `.mixer-body` gap 12 (:332) -> `.mixer-timeline-headers` grid :364 -> the timeline column -> `.mixer-lanes-wrap` gap 12 (:378) -> ruler 20 (:379) -> `.mixer-lanes` gap 16 (:390) -> `.mixer-track` gap 16 (:391) -> lane. (`.mixer-timeline` gap 16 at :331 is horizontal, between the lanes wrap and the video rail, so it adds no vertical space.) The immediate gap above the voice lane is the `.mixer-lanes-wrap` gap 12 (:378) between the ruler (MixerPanel.jsx:3748-3753) and `.mixer-lanes` (:3755). The header column's spacer 20 + margin 12 (:366) puts the VOICE head at the same 32px offset.
- Smallest offset: if the readout moves into `.mixer-lanes-wrap` immediately after the ruler and before `.mixer-lanes`, the element that owns the separation is `.mixer-lanes-wrap` gap 12 (App.css:378). Set that gap to 0 (or `.clip-time-row { margin:0 }` plus `gap:0`) so the readout bottom touches the lane top; the ruler stays 20px above it. If the readout stays at the panel top, no px offset can put it "directly above the first lane" without moving it out of the panel flow; the smallest fix is the markup move, not a px value.
- Header alignment break: the 208px design's 20 + 12 = 32px offset assumes no readout in the timeline column. A readout of height H (about 33px: 19px font, 4px/4px padding, 1px borders, normal line-height) above the lane moves the lane top to 20 + H (gap 0) or 20 + H + 12 (gap 12). The VOICE head stays at 32px unless the header spacer/margin absorbs H (App.css:366 becomes 20 + H + 12, or 20 + H with gap 0). Otherwise the VOICE head and the voice lane disagree by H. This is the main layout cost of moving the readout; the 208px column width does not need to change.

## c) Range markers

- Element/position: MixerPanel.jsx:3750 puts `<span className="mixer-range-times">{rangeTimeText}</span>` inside `.mixer-range-band`, which is inside `.mixer-ruler` (:3748-3753). CSS: App.css:382 `.mixer-range-band { position:absolute; top:0; bottom:0; ... overflow:hidden; }`; :387 `.mixer-range-times { font-size:10px; line-height:20px; ... padding-left:4px; }`; :379 `.mixer-ruler { position:relative; height:20px; overflow:hidden; }`.
- The band spans the ruler height (top/bottom 0). The label's 20px line-height exactly equals the ruler height, so its box fills the ruler; there is no top offset today. The band and ruler both have overflow hidden, so any top offset > 0 clips the label.
- Overlap: the ruler canvas draws tick lines and m:ss labels at the bottom (MixerPanel.jsx:2186-2194: font 11px monospace, tick lines deviceHeight-6..deviceHeight, labels baseline deviceHeight-8). The 10px label's 20px line-height covers the whole ruler, so it overlaps the ruler's own time labels. That is the overlap with the timeline at the top.
- The gap below the ruler is `.mixer-lanes-wrap` gap 12 (:378); the first lane has overflow hidden (:400). A label moved into that gap with line-height 20 would overflow 8px into the lane; the lane's overflow hidden clips the box, and any glyph below the lane's top edge would be clipped.
- Proposal (smallest safe):
  - Option 1, stay in ruler, CSS only: grow `.mixer-ruler` to 24px and `.mixer-range-times` line-height to 24px (App.css:379, :387). The label moves down 2px inside a 24px ruler, no clip; the ruler grows 4px, so the lanes and first lane move down 4px, and the 208px header spacer (20px, :366) must grow to 24px to keep the VOICE head aligned. The ruler canvas redraws at the new height (it reads the bounding rect; the resize observer sets redraw). 3 CSS lines, shifts the lane top by 4px.
  - Option 2, below ruler, markup + CSS: move the `.mixer-range-times` span out of the band into `.mixer-lanes-wrap` after the ruler, `top:22px` (20px ruler + 2px), `line-height:10px` so it is 10px tall, spans 22-32 and ends exactly at the lane top before `.mixer-lanes`, so it fits the 12px gap and does not reach the lane's overflow hidden edge. The ruler stays 20px; the band stays in the ruler for the dashed range; the label becomes a separate absolutely positioned span. This is the only way to get the label below the ruler without clipping; it needs a JSX move and a new position. Note: the band is `aria-hidden="true"`, so the label is currently hidden from AT; moving it out makes it visible to AT (check whether that is wanted).
  - Check: ruler height 20 = label line-height 20 (App.css:379/:387); a 4px shift needs 24/24 and the 208px spacer 20->24. The smallest offset that does not clip inside the ruler is 0; any downward shift inside 20px clips.

## Root cause

The Mixer keeps the readout and toolbar as panel-level siblings above `.mixer-body` while the ruler/lanes are nested in the 208px grid, and pins the range label to a 20px ruler with a 20px line-height, so the chrome cannot be moved into the lane flow without changing the header offset or clipping.

## Failure layer

None of (a)-(f): this is authoring-time CSS/JSX layout (static), not a wiring, UI-state, logic, provider, browser, or dev-tooling failure.

## Smallest fix

Move the readout into `.mixer-lanes-wrap` after the ruler and before `.mixer-lanes`, set that wrapper's gap to 0, and grow the header spacer/margin by the readout height so the VOICE head stays aligned with the lane; move the toolbar into the same wrap after `.mixer-lanes` if it must be under the lanes and retarget the three order assertions. For the range label, move it out of the overflow-hidden ruler into the lanes wrap at 22px with line-height 10px (or grow ruler/label/header spacer to 24/24/24 if it must stay in the ruler).

## Not verified / owner live checks

- Toolbar position at desktop widths and at <=900px (the media query at App.css:687-696).
- The counter/timer gap and the 208px header/lane alignment after any move.
- Range marker overlap and clipping at the ruler's bottom labels.
- The 208px header layout.

## Lessons checked
docs/lessons.md: the positioned-popup lesson (an absolutely positioned element outside its positioned parent resolves against the viewport) applies to moving `.mixer-range-times` out of `.mixer-ruler`; the duplicated-control lesson applies to reusing the existing toolbar buttons, not rebuilding them.