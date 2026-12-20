# Editor parity proof — batch 20261221-1 Task 4

Final build: `/tmp/dist-check` (vite build, 5 physical builds: Part A build for the lane gap, Part B build for the overlay display, one more for the head overflow; the last two were needed by two Part A FAILs). Harness: `node tools/editor-parity.cjs --no-build --prefix after --port 4227` (fresh preview server and browser context per run). Full earlier proof: `node tools/editor-measure.cjs --no-build --port 4228` → `SUMMARY 140/140 PASS`. `npm test` → 2546 pass / 0 fail. PNGs in tools/parity-out/: before-clip-*/before-mixer-* (Task 1) and after-clip-*/after-mixer-* (this task).

## Verdicts (Part A, 1920x1080 and 1366x900, Script widths saved / 180 / 400)

| # | Check | Verdict | Raw numbers (1920 saved / narrow / wide) |
| --- | --- | --- | --- |
| 1 | Script head label ≤20px, scrollWidth ≤ clientWidth, head height equal, chevron visible, label hidden <220 | PASS | label 45.1x16.5 one line at all widths; head 32px all; scroll 262/262, 257/257, 374/374 (1366: 260/260, 260/260, 375/375); chevron 28x28 inside head; <220 rule is in the source test, the app clamps at its 280px track minimum so the browser proof cannot reach 220 |
| 2 | Highlight padding ≤4px, radius 4px | PASS | computed padding 1.95px 1.95px, radius 4px, clone, background rgba(79,169,162,0.30) |
| 3 | Small square buttons count 0 in both heads | PASS | clip head stray 0, lane head stray 0; Mixer lane head stray 0, 8 working `.icon-btn.edit-tool` (Mute/Remove/Duck/Loop) are the documented lane controls, not the stray square |
| 4 | Select all label/switch gap ≤12, switch right within 1px of delete right at 1920/1600/1366/1280/1024 | PASS | label-to-switch gap 8, label right 1780 / switch left 1788 (1920) and 1226/1234 (1366); switch right 1828 vs delete right 1827.8 (0.2), 1274 vs 1273.8 (0.2) |
| 5 | Lane head metrics equal, label top offset ≤1, label left offset ≤1, width equal within 0.5 | PASS | label 11px Instrument Sans 600 rgb(106,112,120) ls .88px both; topRelFrame 0 both; label offset 6 both; width 208 both; duration 12px mono rgb(160,165,172) both |
| 6 | Ruler height equal, gap 6, background equal, tick font/colour equal, band edges equal within 1 | PASS | height 20 both; ruler bottom→frame top -6 both; bg rgba(0,0,0,0.35) both; ticks 10px rgb(160,165,172), line rgb(54,60,69) both; bandLeft/Right 0/0 both |
| 7 | Overlay left = canvas playhead x within 1px at 25/50/75%, hidden outside | PASS (within view) | overlay/playhead left 959.5625/960.0625, 1271.046875/1271.046875, 1582.515625/1582.015625; display block, 1px wide, 19 tall at ruler top 161. Outside-view hide: code path (`inside` false → display none), not reachable by clicking the wave inside the clip; DEFERRED |
| 8 | Timecode/ruler/frame/tool row spacing equal within 1 except DEFERRED | PARTIAL | ruler→frame gap 6 both; lane head topRelFrame 0 both; timecode row height 44 both. The clip timecode→ruler 4 vs Mixer 36 (Mixer chip-row margin 20 + lane gap) and the tool-row distance (clip transport 4 below frame, Mixer mix row 302 below lanes) differ by layout; DEFERRED as Mixer-only tool row |
| 9 | tools/editor-measure.cjs full proof still passes | PASS | SUMMARY 140/140 PASS on the same build |

## Before → after (the numbers that changed)

- Script label: 17.8x49.5 (3 lines) at 261.9, 15x82.5 (5 lines) at 257.4 → 45.1x16.5 (1 line) at every width; head height 49.5/82.5/28 → 32; head scroll 279/262 and 276/257 → 262/262 and 257/257.
- Highlight: padding 2px 0, radius 8px → 1.95px 1.95px, radius 4px (font size unchanged at 13px).
- Select all: label-to-switch gap 1328.1 → 8; switch/delete gap 0.2 (unchanged); count stays left.
- Lane head: clip topRelFrame 6 → 0 (frame moved up 6 with the 6px gap, lane pulled up with it); label offset 12 → 6; ruler gap -12 → -6; ruler background transparent → rgba(0,0,0,0.35); border 0 → 1px bottom rgb(38,43,50).
- Ruler playhead overlay: hidden at 25/50/75 while the canvas playhead moved → shown, within 0.5px of the canvas x; 1px, 19 tall, ruler top 161.

## DEFERRED / UNPROVEN

- Item 7 outside-view hide (code path only; the wave click cannot seek outside the clip).
- Item 8 absolute tool-row distance (Mixer tool row is after the lanes; the clip transport is after the frame) — Mixer-only layout.
- Audio output, real OS drag and export: UNPROVEN by design (the harness mocks speech and uses synthetic clicks).
- The Mixer old audio popup was not open in the harness; no popup-caused number was distorted, so no popup DEFERRED rows. If the reviewer opens it, the Mixer lane/playhead/timecode rows are the ones to defer.
- The Script head's Find icon measures 28x2 (height) in both before and after; pre-existing, not introduced by this batch, noted under Unsure.

## Tests

New: tests/clipEditorHeadFixSource.test.mjs (4), tests/editorParityRulerSource.test.mjs (3). Retargeted (named): editorRulerSource.test.mjs edit-ruler rule; mixerChromeLayoutSource.test.mjs ruler class string x2, gap 12→6, VOICE head ruler height; mixerLayoutFixSource.test.mjs gap 12→6; mixerLayoutLikeEditorSource.test.mjs ruler class; mixerLookSource.test.mjs lanes 12→6; mixerParitySource.test.mjs ruler height/background to the shared rule; mixerTimelineSource.test.mjs, mixerTrackHeadersSource.test.mjs, mixerTrackLayoutSource.test.mjs, mixerVideoLayoutSource.test.mjs ruler class string; clipEditorHeadFixSource.test.mjs stats selector after the last CSS change. npm test 2546/0.

Temporary files deleted except tools/parity-out/ and tools/editor-parity.cjs / tools/editor-measure.cjs; the before-copy is at /root/outbox/review/20261221-1/before.