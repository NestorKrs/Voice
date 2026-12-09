# Mixer Draw Diagnosis

## Baseline
- npm test: 1758 pass, 0 fail

## D1) Voice/music draw effect
**File:line** draw effect: src/MixerPanel.jsx:1182-1293
**Deps**: `[voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, trimPreview, dragOffset, mixView]`
**Values read**:
- `view = mixView || (voiceInfo ? fullView(voiceInfo.total) : { start: 0, span: 0 })` (line 1223) — uses `voiceInfo.total` (voice length), NOT `mixSec`
- `viewSec()` at line 1139-1142: `rate = voiceInfo.rate`, `view = mixViewRef.current || (voiceInfo ? fullView(voiceInfo.total) : { start: 0, span: 0 })` — again voice length
- `viewSec().spanSec` = view.span / rate = voice length (116.483s), NOT mixSec (300.074s)
- `draw()` for voice uses `view.start`, `view.span` (voice length)
- `drawMusic()` uses `peakWindow({ ..., durationSec: viewSec().spanSec, ... })` — view span = voice length

**Evaluation for voice=116.483s, music=300.074s**:
- mixSec = 300.074 (longest lane, capped at 660)
- durationSec = 116.483 (voice length)
- BUT view = fullView(voiceInfo.total) → view.span = 116.483s worth of samples
- viewSec().spanSec = 116.483s (voice length), NOT 300.074s (mixSec)
- Music at offset 300s → x = (300 - 0) / 116.483 * width ≈ 2.57 * width → OFF SCREEN
- Voice peaks drawn over 0-116s view span, but music at 300s invisible

## D2) Mix view state
**Initial view** (line 1142): `setMixView(fullView(voiceInfo.total))` — uses voice length, NOT mixSec
**fullView** (clipView.js): `{ start: 0, span: totalSamples }` where totalSamples = voiceInfo.total (voice length in samples)
**viewSec()**: `spanSec = view.span / rate` = voice length (116.483s), NOT mixSec (300.074s)
**pxPerSec** (line 1144): `deviceWidth / viewSec().spanSec` = deviceWidth / 116.483, NOT deviceWidth / 300.074

**By hand for voice=116.483s, mixSec=300.074s**:
- Initial view: start=0, span=116.483s (voice length)
- viewSec().spanSec = 116.483s
- pxPerSec = width / 116.483
- Music at 300s → x = (300 - 0) / 116.483 * width ≈ 2.57 * width → off-screen right
- Ruler shows 0-116s only, music at 300s invisible

## D3) Ruler tick code
**Call** (line 1282): `rulerTicks({ viewStartSec: viewSec().startSec, viewSpanSec: viewSec().spanSec, widthPx: deviceWidth })`
- viewSec().startSec = 0, viewSec().spanSec = 116.483 (voice length)
- rulerTicks with viewSpanSec=116.483, widthPx≈800
- STEPS: for step=60: (60/116.483)*800 ≈ 412px ≥ 70 → step=60
- Ticks: k=0 → sec=0, x=0; k=1 → sec=60, x≈412; k=2 → sec=120 > 116.483 → break
- **Should produce 2 ticks**: 0 and 60

**Why only "0:00.0" visible**: UNPROVEN — code produces 2 ticks. Possible causes: ruler canvas width 0, label "1:00.0" at 60s not noticed, or tick at 60s rendered but label says "1:00.0". The user reported only "0:00.0 at the left".

## D4) Effect block white fill
**Block markup** (line 2057-2085):
- Outer `div.mixer-sfx-block` with inline style `left/width/top` (percentage)
- Child `canvas.mixer-sfx-canvas` (draws peaks)
- Child `svg.mixer-fade-svg` (fade ramps)
- CSS `.mixer-sfx-block` (App.css:368): `background: var(--accent-fill);` — semi-transparent accent
- CSS `.mixer-fade-fill` (App.css:359): `fill: rgba(0,0,0,0.35);` — dark semi-transparent
- SVG `viewBox="0 0 100 100" preserveAspectRatio="none"` fills block
- Fade polygons only cover fade areas (left/right edges)

**Why white**: UNPROVEN — block background is `var(--accent-fill)` (accent color), not white. Canvas fill is `panel` (dark). SVG only covers fade edges. If `--accent-fill` is misconfigured or CSS not loaded, block could appear white. Canvas draws peaks on dark background (line 1317-1318: `ctx.fillStyle = panel; ctx.fillRect...`).

**Ramp widths for fade=0s, block=300s**:
- block.clipSec = 300s (trimEnd - trimStart)
- fadeInSec = 0 → fadeInPct = 0 → fade-in polygon: points="left,0 left,0 left,100" → zero width, invisible
- fadeOutSec = 0 → fadeOutPct = 0 → fade-out polygon: points="right,0 right,0 right,100" → zero width, invisible
- No ramp drawn when fade=0

## D5) Peak drawing early returns
**Voice draw** (line 1224): `draw(voiceCanvasRef.current, voiceInfo, view.start, view.span)` — if `!voiceInfo`, clears canvas and returns (line 1201-1204)
**Music draw** (line 1266): `drawMusic()` — if `!musicInfo` returns (line 1238); if `!win` from peakWindow returns (line 1256)
**Effect draw** (line 1304): loops `sfxClips` — if `!entry` (buffers not loaded) continues (line 1315); if `!ctx` continues (line 1313)
**Ruler draw** (line 1270): `if (ruler && voiceInfo && mixSec > 0)` — all must be truthy

## D6) Comparison to pre-batch code
No backup of pre-20261209-1 draw effect in docs/ or backup. The batch 20261209-1 introduced `mixSec` and changed deps from `durationSec` to `mixSec` (line 1293), but `view` initialization still uses `fullView(voiceInfo.total)` (voice length) instead of `fullView(mixSec)`.

## Root causes
1. PROVEN: src/MixerPanel.jsx:1223 — `view = mixView || (voiceInfo ? fullView(voiceInfo.total) : ...)` uses voice length, not `mixSec`
2. PROVEN: src/MixerPanel.jsx:1142 — initial `setMixView(fullView(voiceInfo.total))` uses voice length, not `mixSec`
3. PROVEN: src/MixerPanel.jsx:1139-1142 — `viewSec()` derives span from view (voice length), not `mixSec`
4. UNPROVEN: Ruler only shows one tick — code produces 2 ticks for 116s view
5. UNPROVEN: Effect blocks white — CSS `var(--accent-fill)` should be accent color, canvas fills with `panel` (dark)
6. PROVEN: Music at 300s off-screen — pxPerSec = width/116.483, music at 300s → 2.57*width

## Proposal
1. Line 1142: `setMixView(fullView(mixSec))` — initialize view to mixSec
2. Line 1223: `const view = mixView || fullView(mixSec);` — fallback to mixSec
3. Line 1139-1142: `viewSec()` already uses `view` from ref — no change needed once view is correct
4. Add `mixSec` to draw effect deps (already at line 1293)
6. Verify `var(--accent-fill)` CSS is set correctly for effect blocks

## Root causes (summary)
- PROVEN: MixerPanel.jsx:1142,1223 — view initialized from voice length, not mixSec
- PROVEN: MixerPanel.jsx:1139-1142 — viewSec span from voice length, not mixSec
- UNPROVEN: Single ruler tick, white effect blocks
- PROVEN: Music at 300s off-screen due to voice-length view

## Proposal (max 10 lines)
1. `setMixView(fullView(mixSec))` at initial view (line 1142)
2. `const view = mixView || fullView(mixSec);` at draw effect (line 1223)
3. No other changes — viewSec, pxPerSec, rulerTicks derive from view automatically
4. Effect block white: verify `--accent-fill` CSS; canvas draws on dark `panel`
5. Ruler ticks: code correct for 116s view; with 300s view will show 0,60,120,180,240,300

Report ends with:
Patch: NOT RUN (diagnosis only)
READY TO COMMIT: git add docs/mixer-draw-diagnosis.md docs/batch.md