# Editor parity diagnosis — batch 20261221-1 Task 1 (read-only)

Source of truth: current tree, measured in Chromium 1243 with
`tools/editor-parity.cjs` (new). No file under src or tests changed; npm test not run.

## Step 0

- package.json version: 0.2.354-beta. CHANGELOG.md first `## ` line: `## 0.2.354-beta - 2026-12-20`.
- Existing harness: tools/editor-measure.cjs (A1-A7, `--outDir`, `--port`, `--viewports`, `--build`, `--no-build`; builds only with `--build`; fresh preview server and context per viewport; speech mocked at https://openrouter.ai/api/v1/audio/speech with a 6 s 16 kHz WAV; dummy `voice.apiKey`).
- Build: `cd /workspace/voice && npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir`
- Serve: `npx vite preview --configLoader native --outDir /tmp/dist-check --base /voice/app/ --host 127.0.0.1 --port 4211 --strictPort`
- New harness: `node tools/editor-parity.cjs [--outDir /tmp/dist-check] [--port 4211] [--no-build] [--repo <voice repo>]` (builds only with `--build`).
- PNGs in tools/parity-out/: before-clip-1920-w290/w180/w400.png, before-clip-1366-w290/w180/w400.png, before-mixer-1920.png, before-mixer-1366.png. The w290 shots are the saved Script width the harness seeded (261.9 / 259.6 panel: the app re-saved the seed), w180 is the drag target (the app clamps at its 280 px side minimum), w400 is the drag to 400.
- Fixture: the earlier harness text (8x “The quick brown fox…” + “Pack my box…”), mocked speech, seed `voice.clipMarkers.v1` with markers 1.5/3/4.5 s, three items; Mixer opened with audio. No speech requests; Requests counter unchanged.

## a) Script panel head (clip editor mode)

At 1920 the saved width is 261.9 px: `.text-panel .panel-head` is 261.9x49.5, scrollWidth 279 vs clientWidth 262; `.panel-title` (SCRIPT) is 17.8x49.5 (three lines) at left 50; the chevron is 28x28 at 14,77.8; `.text-head-stats` is 173.1x0 at 83.8,91.8. At 257.4 the head is 257.4x82.5, the label 15x82.5 (five lines), scroll 276/257. At 374.1 the head is 374.1x28, the label 45.1x16.5 (one line), scroll 374/374. At 1366 the saved 259.6 head is 66 tall with the label 16.3x66 (four lines); the 375 state is one line (45.1x16.5). Winning rule: `.text-panel * { min-width: 0; overflow-wrap: anywhere; }` (src/App.css:21) plus `.panel-title` with no white-space/flex none (src/App.css:19) inside `.panel-head { display:flex; gap:8px; min-height:20px }` (src/App.css:18); `.text-panel-collapse` is 28x28 (src/App.css:793). The label is a plain block (`display:block`, `white-space:normal`, `overflow-wrap:anywhere`), so it takes the whole head width and breaks per letter; the stats are 0-height flex items pushed to a second line. The chevron stays visible and clickable at every width.

## b) Script text and highlight

Computed font-size 13px, line-height 20.8px, family Literata, Georgia… (the textarea inline style is `100%` = textZoom 100%; the read view uses the CSS 13px). One `.text-hl` (“dog.”) 27x23 at 81.8,235.7, padding `2px 0`, border-radius 8px, box-decoration-break clone (both prefixes), background rgba(79,169,162,0.3). Rule: `.text-panel .text-hl { … border-radius: 8px; padding:2px 0; -webkit-box-decoration-break: clone; box-decoration-break: clone; }` (src/App.css:26). One highlighted line box for this clip text; in the narrow panel the same one-line span is chunky (27x23) and any wrapped fragment becomes a separate pill.

## c) VOICE lane header, clip editor and Mixer

Clip editor (1920): `.clip-lane-left .edit-lane-head` 208x52.5 at top 193, left 327.9; `VOICE` 11px/16.5 Instrument Sans 600, uppercase, letter-spacing .88px, color rgb(106,112,120), padding 0, align start, at 333.9,199; duration `0:06.000` 12px JetBrains Mono, rgb(160,165,172), at 472.3,221.5 (right edge 529.9 = head right). Head top == frame top (0). Mixer (1920): `.mixer-track-row .mixer-track-head.edit-lane-head` 208x123.2 at top 271, left 34; the same label and duration metrics at 40,277 and 178.4,337.5; head top == frame top (0). The 123.2 height is the Mixer's mute/volume/loop/remove controls, not a label difference.

## d) Ruler

Clip editor: `.edit-ruler` 1008.1x20 at 161-181 (1920), background rgba(0,0,0,0), no border, ticks 10px, tick colour rgb(160,165,172), tick line rgb(54,60,69); bottom 181 to frame top 193 = 12 px gap; band left/right 0 (same width and edges as the frame). Mixer: `.mixer-ruler` 1590x20 at 239-259, background rgba(0,0,0,0.35), canvas 1590x20, same 12 px gap and same band edges. Both rulers are 20 high and 12 px above the frame; only the band background differs (clip transparent, Mixer 0.35 alpha).

## e) Playhead

Clip editor: DOM. `.clip-playhead-line` 2px, rgb(255,111,111), top 194/bottom 332 (1 px inside the frame top/bottom), painted in px by `paintPlayhead` (src/ClipEditor.jsx:171-183) from `viewRef.current || fullView(total)` and `xAtSample`; the triangle `.clip-playhead-handle` is 10x8 at the same left, top 194. It does not enter the ruler (33 px below the ruler bottom). The position is kept in refs (`playheadLineRef`, `playheadHandleRef`) and the view in `viewRef`/`view` state, not React state per frame. Mixer: DOM `.mixer-playhead` 2px coral at 239-672.6, starting at the ruler top (0 relative to ruler) and running 32 px above the frame top through the lane.

## f) Head icon buttons

Clip editor head (`ClipEditor.jsx:1300-1309`): scope select + Download + SRT, zero `.icon-btn`. Mixer lane heads (`MixerPanel.jsx:3676+`, `3709+`, `3799+`, `3935+`): eight working 32x32 `.icon-btn.edit-tool` at left 40 — Mute voice (299.5), Mute SFX (438.7), Remove effects (495.4), Duck effects (495.4), Mute music (577.9), Remove music (634.6), Duck music (634.6), Loop music (634.6). The only small square button at a left edge is the Mixer folder rail `mixer-folder-rail-btn` (`MixerPanel.jsx:3645-3652`), a body control, not a head button. No stray square head button exists in either editor; every Mixer lane-head button has a working handler.

## g) Select all row

`clip-select-all` is 1566.1x22 at 327.9,381 (1920); `Selected: 0/1` 70.8x18 at 327.9,383; `Select all` 49.1x18 at 410.7,383; the switch 40x22 at 1788-1828,381; the delete button right 1827.8 (switch right 1828, gap 0.2). The label-to-switch gap is 1328.1 px because the label sits after the count and the switch has `margin-left:auto` (`.clip-select-all .switch`, src/App.css:630); the row rule is `.clip-select-all { display:flex; gap:12px; padding-right: calc(var(--clip-actions-w) + 2px) }` (src/App.css:621). At 1366 the same shape: label at 408.4, switch at 1234-1274, delete right 1273.8.

## h) Timecode and tool row

Clip: `.clip-time-row` 1566.1x44 at 113,113; `.edit-timecode` 258x44 at 1085.9,113, 20px, rgb(79,169,162); `.clip-transport` 1566.1x40 at 337,337 with four 32x32 buttons from 327.9 (Loop, Blade, Cut at sentences, Delete cut). Mixer: `.mixer-chip-row .clip-time-row` 1798x44 at 159,159; `.edit-timecode` 258x44 at 908,159, 20px, same colour; the Mixer tool row is `.mixer-mix-row` (`MixerPanel.jsx:4015`), a wrapping flex row at the bottom of the panel, not a fixed 40 px row. The timecode row is identical in both; the tool rows are structurally different by design.

## Parity table

| Pair | Clip editor (1920) | Mixer (1920) | Delta |
| --- | --- | --- | --- |
| VOICE head top vs frame top | 193 = frame top | 271 = frame top | 0 |
| VOICE label font/size/colour/ls | 11px/16.5/rgb(106,112,120)/.88px | same | 0 |
| VOICE duration font/colour | 12px mono/rgb(160,165,172) | same | 0 |
| Head column width | 208 | 208 | 0 |
| Head height | 52.5 | 123.2 | +70.7 (Mixer controls, by design) |
| Ruler height | 20 | 20 | 0 |
| Ruler background | rgba(0,0,0,0) | rgba(0,0,0,0.35) | alpha difference |
| Ruler bottom to frame top | 12 px (ruler above frame) | 12 px | 0 |
| Ruler band left/right vs frame | 0 / 0 | 0 / 0 | 0 |
| Tick font/colour/line | 10px/rgb(160,165,172)/rgb(54,60,69) | same (canvas) | 0 |
| Timecode row height | 44 | 44 | 0 |
| Timecode box | 258x44, 20px accent | 258x44, 20px accent | 0 |
| Tool row | .clip-transport 40 high, 4x32 buttons | .mixer-mix-row wrapping flex | different by design |
| Title font/size/colour/top | 11px/rgb(106,112,120)/76.8 | same | 0 (left differs by panel origin: 347.9 vs 46) |

At 1366 every relative value is identical: frame 806.4 wide, ruler 806.4, head 208, title top 76.8, timecode row 1014.4 wide, same fonts/colours.

## Root causes

- Script label wraps per letter: `.text-panel * { overflow-wrap: anywhere }` (App.css:21) plus `.panel-title` without nowrap/flex-none (App.css:19) and no head min-width/overflow (App.css:18); measured label 15x82.5 at 257.4 and 17.8x49.5 at 261.9, one line only at 374.1.
- Highlight pills: `.text-panel .text-hl` has 8px radius and 2px 0 padding (App.css:26) and `box-decoration-break: clone` but the narrow panel breaks the line, so fragments get separate rounded boxes; the text size is not the cause (13px in both states).
- Ruler band: `.clip-ruler` (App.css:679) has no background/border while `.mixer-ruler` (App.css:433) has rgba(0,0,0,0.35); both sit 12 px above the frame and span its width, so the clip ruler looks detached and band-less.
- Playhead: the clip line is painted in px inside the frame only (ClipEditor.jsx:171-183, App.css:680-681) and never enters the ruler; the Mixer playhead spans ruler-to-lane (App.css:564), so the clip playhead is not visible through the ruler.
- Select all: the label is a normal flex item after the count and the switch has margin-left auto (App.css:621,630; ClipEditor.jsx:1419-1426), so the label is at the left and the switch at the right (gap 1328.1).
- Head square buttons: none exist in the clip head; the Mixer's eight are working lane controls (MixerPanel.jsx:3676+), so there is no stray button to remove.

## Proposal (tasks 2 and 3; max 12 lines)

1. Task 2: extend `.panel-head`/`.panel-title` in place — `.panel-title { white-space: nowrap; flex: 0 0 auto; min-width: 0; }` and a `.text-panel .panel-head { min-width: 0; overflow: hidden; }` plus `white-space: nowrap` on the stats/text children; the head stays 32px tall by a fixed height on the head only when it is one line; under 220px hide `.panel-title` and keep the chevron (container query on `.text-panel`, since the panel is the query container).
2. Task 2: change `.text-panel .text-hl` padding to `0 0.15em`, border-radius 4px, keep clone and the same background; do not touch the 13px font size.
3. Task 2: no head square button exists (grep 0 in both heads); remove nothing; the eight Mixer lane-head buttons are working controls and stay.
4. Task 2: extend `.clip-select-all` in place — `margin-left: auto` on `.clip-select-label`, gap 8px to the switch, keep the count at the left and the column variables; the switch stays right-aligned with the delete column.
5. Task 3: extend `.edit-lane-head`/`.mixer-track-head-name`/`.mixer-voice-length` into one shared rule set; the clip markup (ClipEditor.jsx:1323-1326) and Mixer markup (MixerPanel.jsx:3676+) already use them; add the 11px/12px/tabular-nums values only if a computed diff shows a gap.
6. Task 3: extend `.edit-ruler`/`.clip-ruler`/`.mixer-ruler` into one band rule: 20px high, background rgba(0,0,0,0.35) with a var fallback, 1px bottom line var(--line,#262b32), labels 10px mono var(--text-dim,#a0a5ac), ticks var(--line-strong,#363c45), 6px gap to the frame in both editors; remove the redundant per-editor rule only after the grep shows zero other users.
7. Task 3: add one `.edit-ruler-playhead` div inside the clip `.edit-ruler` (absolute, top 0, bottom 0, 1px, var(--signal,#ff6f6f), pointer-events none, hidden until positioned) and set its left through a ref in `paintPlayhead` (ClipEditor.jsx:171-183) to `(position - viewStart)/(viewEnd - viewStart)*100%`; no new state or timer; hide when outside the view; the canvas playhead stays.
8. Task 3: align the clip timecode/ruler/frame/tool row distances to the Mixer's using the table above, except the intentional Mixer-only controls and the taller clip frame (fade lane).

## Deferred

No Mixer number is distorted by the old audio popup or its trigger box: this build has no audio popup (the Mixer uses hidden OS file inputs). The Mixer lane-head height and the taller clip frame are intentional, not DEFERRED defects.