# Mixer fade-live diagnosis (batch 20261207-8 task 1)

Date: 2026-12-07. Start version: 0.2.206-beta (package.json). Read-only diagnosis; only this file created.
Owner symptom: the two fade handles on the music block are visible and their ramps are drawn, but dragging them does nothing at all. Trim handles and the block drag work. Prior diagnosis read first: docs/mixer-trim-fade-diagnosis.md.

## Evidence pointers (raw greps run in task 1 step 0)

- Music lane + block JSX: src/MixerPanel.jsx:1113-1120 (lane, onPointerDown/Move/Up/DoubleClick), :1121 canvas, :1122 empty-state (only when no music), :1124-1128 .mixer-music-block (left/width inline), :1129-1146 trim handles, :1148-1163 SVG ramp overlay, :1164-1173 fade-in handle, :1174-1183 fade-out handle, :1186 offset readout, :1187 playhead.
- Fade handlers: down :709-740, move :742-761, up :763-786, cancel :788-797, double-click :799-805. State written: fadePreview (:42 useState; set at :733, :758-760), committed fadeInSec/fadeOutSec via commitMusicClip (:783-785).
- Pure helper: src/mixDrag.js:53-70 fadeDrag (edge/fadeSec0/dSec/clipSec/otherFadeSec; clamp [0, clipSec-otherFadeSec], round 0.01).
- Block drag: down :953-968, move :970-984, up :986-999. Grep stopPropagation|closest(|target ===|data-handle in src/MixerPanel.jsx hits only stopPropagation at :355, :711, :801, :809, :925 — no closest/data-handle/target check anywhere.
- CSS: src/App.css:346 .mixer-lane (relative, overflow hidden), :350 .mixer-music-block (absolute, pointer-events: none, no z-index), :351-353 .mixer-trim-handle (absolute, pointer-events: auto, touch-action: none, no z-index), :356-359 .mixer-fade-handle (absolute, 10x10, pointer-events: auto, z-index: 4; hover z5 :357), :362-365 .mixer-fade-ramp-svg (pointer-events: none, z-index: 3), :367 readout (pointer-events: none), :370 canvas, :371 empty-state, :372 playhead (pointer-events: none).
- Preview to plan: commitMusicClip :128-133 -> musicClipState patch keys fadeInSec/fadeOutSec (:105-106) -> setMusicClip setParams(normalizeParams({...params, fadeInSec: clip.fadeInSec, fadeOutSec: clip.fadeOutSec})) (:120-125) -> params effect buildMixPlan({params}) + engine.setPlan (:460-477) -> src/mixPlan.js reads fadeInSec/fadeOutSec (:29-30 normalize clamp 0..30; :97-100 fade windows). Grep fadeInSec|fadeOutSec across MixerPanel/mixPlan/mixEngine run with 3 lines context; mixEngine has no hits (plan carries the keys).

## Answers (one line each, file:line)

(a) Inside: each fade handle span is inside .mixer-music-block (:1124-1184), which is inside the lane drag surface (:1113-1120); fade z-index 4 (App.css:356) is above the block (no z-index, :350), the trim handles (no z-index, :351) and the SVG (z3, :362).
(b) No explicit ignore: onMusicPointerDown (:953-968) has no closest/target/data-handle check; it relies only on the fade handler's stopPropagation (:711) — the lane drag object it creates (:960-967) has no kind field.
(c) Yes, both: fade pointerdown calls event.stopPropagation() (:711) and box.setPointerCapture(event.pointerId) (:718), same shape as trim (:809, :816).
(d) Seconds into the state the render reads: move writes setFadePreview({fadeInSec|fadeOutSec: value}) from fadeDrag (:758-760), musicBlock() reads fadePreview (:699-700) for handle left (:1166, :1176) and ramp (:1153, :1159); value is seconds, but dSec comes from pxPerSec0 taken from box.parentElement — the block, not the lane (:714, :721), so the scale is blockWidth/durationSec instead of laneWidth/durationSec.
(e) Yes on both counts: commit writes fadeInSec/fadeOutSec (:784-785) which setMusicClip forwards (:123-124) and buildMixPlan reads (mixPlan.js:29-30, :97-100); fadeDrag clamps to clipSec-otherFadeSec (mixDrag.js:57) with clipSec the cropped trimmed length snapshot (:719, :727).
(f) No: handle is pointer-events: auto, 10x10 (App.css:356); its parent .mixer-music-block is pointer-events: none (:350) but children with auto still receive events — the trim handles under the same parent work live, which proves the child-auto path.

## Cause

Cause: OTHER — the lane pointermove has no drag-kind guard (src/MixerPanel.jsx:972 checks only pointerId), so during a fade drag it also runs with the fade drag object (no startX/base/width/lastCommit, :734-739), computes raw=NaN and writes setDragOffset(NaN) (:978); musicOffsetNow() then returns that NaN (:560) and clipLayout snaps the block to offset 0, while fade pointerup never resets dragOffset (:763-786, grep exit 1; trim up does, :880). Most telling line: src/MixerPanel.jsx:972.

## What a fix must cover (for the owner's next task; batch 20261207-8 halts here)

1. Lane move/up must ignore drags whose kind is trim/fade (add kind to the lane drag object :960-967 and guard :972/:988, or stopPropagation in handle moves), and fade up/cancel should clear dragOffset like trim up (:880).
2. pxPerSec must come from the lane element, not box.parentElement (the block): :714 and :721 (same defect in trim down :812/:819, masked there by trimPreview precedence in musicOffsetNow :559 and by its clamps).
3. Fade handles lack touch-action: none (App.css:356 cf trim :351) — irrelevant for a mouse, noted only for completeness; not the named cause.

Drag feel, block position during a fade drag, and audible fades cannot be proven in this sandbox; the owner must test live.
