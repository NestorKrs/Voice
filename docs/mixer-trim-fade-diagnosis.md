# Mixer Trim & Fade Diagnosis

## a) Trim handle code — pointerdown, pointermove, pointerup

**Left & Right handles:**
- `onTrimHandleDown` (line 708-731): stores `base = musicTrim || { startSec: 0, endSec: total }` in `dragRef.current` with `secondsPerPx = (durationSec || 0) / rect.width`. `rect` from `lane.getBoundingClientRect()`.
- `onTrimHandleMove` (line 733-749): reads `dragRef.current`, computes `d = (event.clientX - drag.startX) * drag.secondsPerPx`. Uses `drag.base.startSec` and `drag.base.endSec` from snapshot. **No getBoundingClientRect in move handler.**
- `onTrimHandleUp` (line 751-775): recomputes `d = (event.clientX - drag.startX) * drag.secondsPerPx` from the **same snapshot** (`drag.base`, `drag.startX`, `drag.secondsPerPx`). Commits with `commitMusicClip`.

**Origin of movement:** `event.clientX - drag.startX` (stored pointerdown X). Element holding pointer capture: the handle `span` (line 712, 716: `box.setPointerCapture`). Handle is a child of `mixer-music-block` which has `style={{ left: ..., width: ... }}` — the block moves during drag because `musicBlock()` reads `trimPreview` (line 626).

**Move handlers read:** `dragRef.current` (a ref), not React state. `setTrimPreview` updates preview state for rendering.

---

## b) LEFT drag — values recomputed on each pointermove

From `onTrimHandleMove` (line 739-744):
1. `d = (event.clientX - drag.startX) * drag.secondsPerPx`  (px → sec)
2. `maxStart = drag.base.endSec - 0.1`  (MIN_TRIM_SECONDS = 0.1 from mixTrim.js:3)
3. `start = clamp(drag.base.startSec + d, 0, maxStart)`
4. `offset = clampMusicOffset(params.musicStartSec + (start - drag.base.startSec))`  — **trim start and offset change by same delta**
4. `setTrimPreview({ startSec: start, endSec: drag.base.endSec })`
5. `setDragOffset(offset - params.musicStartSec)`

**Pixel-to-seconds formula:** `dSec = dPx * secondsPerPx` where `secondsPerPx = durationSec / rect.width` (line 728). `durationSec = voiceInfo.total / voiceInfo.rate` (line 534). `rect.width` = music lane width in CSS px.

**Block geometry vs handle maths:** Block left/width in `musicBlock()` (line 633-634):
- `left = start * 100` where `start = params.musicStartSec / durationSec + trim.startSec / durationSec`
- `width = span * 100` where `span = trimmedSeconds / total`

The handle drag uses `secondsPerPx = durationSec / rect.width` (lane width). The block uses `%` of timeline (voice duration). **Different denominators**: lane width (CSS px) vs timeline width (voice duration %).
- Handle: `dSec = dPx * (durationSec / laneWidthPx)`
- Block: `left% = (musicStartSec + trimStartSec) / durationSec * 100`

**They do NOT use the same pixels-per-second.** The handle uses lane pixel width; the block uses voice duration percentage. This is a root cause of jumpiness.

---

## c) Music strip content drawing

`musicCanvasRef` (line 583) draws via `draw()` in `useEffect` (line 537-615):
- Canvas, not DOM.
- `peaksForRange(info.peaks, info.samples, viewStart, viewStart + viewSpan, deviceWidth)` — slice of peaks.
- `viewStart=0`, `viewSpan=musicInfo.total` (full music) for music lane (line 583).
- **Shift applied in draw loop** (line 571-576): `shift = Math.round((params.musicStartSec / durationSec) * deviceWidth)`. The waveform is drawn **shifted by the offset**.
- On trim drag: `trimPreview` changes `musicBlock()` geometry (left, width) but **musicCanvas draws full music with shift**. The slice is **not re-cut or resampled on each move** — `draw()` runs on `redraw` state (line 615), not on every `pointermove`. `trimPreview` only affects the overlay block (`mixer-music-block`), not the canvas.

**Waveform image:** Stays under the block (drawn with shift), block moves over it. The block's left edge = `musicStartSec + trimStartSec`. The canvas shift = `musicStartSec`. So the waveform moves with the **offset**, not the trim start.

---

## d) Clamp order in LEFT drag

`onTrimHandleMove` (line 739-744):
1. `maxStart = drag.base.endSec - 0.1`
2. `start = Math.min(Math.max(drag.base.startSec + d, 0), Math.max(maxStart, 0))`
3. `offset = clampMusicOffset(params.musicStartSec + (start - drag.base.startSec))`
4. `clampMusicOffset` (line 73): `Math.min(durationSec, Math.max(-musicSec, startSec))` — clamps to `[-musicSec, durationSec]`
5. Separate `clampOffset` (line 16) for `dragOffset` display: `[-60, +60]`

**Do trim start and offset always change by same amount?**
- In `onTrimHandleMove`: yes, `offset = params.musicStartSec + (start - drag.base.startSec)` — same delta `d`.
- In `onTrimHandleUp` (line 764-767): same formula, then `commitMusicClip({ trimStartSec: next.startSec, trimEndSec: next.endSec, musicStartSec: offset })` — committed together.

**Does handle detach at clamp?**
- `start` clamped to `[0, maxStart]`. `offset` clamped by `clampMusicOffset` to `[-musicSec, durationSec]`.
- If `offset` hits its clamp but `start` hasn't, they **diverge** — the handle stays under pointer (start changes) but offset stops. The block would jump.
- The 0.1 s minimum (`maxStart`) is applied **before** offset clamp. If `start` hits 0.1 s from end, it stops but offset may continue.

---

## e) Exact difference between LEFT and RIGHT handler causing jumpiness

**RIGHT handler** (`onTrimHandleMove` line 745-748):
```js
const end = Math.min(Math.max(drag.base.endSec + d, drag.base.startSec + 0.1), drag.total);
setTrimPreview({ startSec: drag.base.startSec, endSec: end });
```
- Only changes `endSec`. `startSec` fixed. No offset coupling.

**LEFT handler** (line 739-744):
```js
const start = Math.min(Math.max(drag.base.startSec + d, 0), Math.max(maxStart, 0));
const offset = clampMusicOffset(params.musicStartSec + (start - drag.base.startSec));
setTrimPreview({ startSec: start, endSec: drag.base.endSec });
setDragOffset(offset - params.musicStartSec);
```
- Changes `startSec` **AND** `musicStartSec` (offset) by same delta.
- Uses `clampMusicOffset` which has different bounds than the trim clamp.
- **Block geometry**: `musicBlock().left = (params.musicStartSec + trimStartSec) / durationSec * 100`. When both change together, `left` should stay stable. But:
  - `secondsPerPx` for handle = `durationSec / laneWidthPx`
  - Block left % = `(musicStartSec + trimStartSec) / durationSec`
  - If `musicStartSec` and `trimStartSec` change by same `dSec`, numerator changes by `2*dSec` → block shifts!
  - **Root cause**: The block left formula adds both, but the handle only accounts for one. The offset coupling was meant to keep the block still, but the math is wrong because `musicBlock().left` uses sum while handle drag uses single `secondsPerPx`.

---

## f) Mixer fade handles — position, drag, sign, conversion, clamp

**JSX (line 997-1014):**
```jsx
// Fade IN handle
<span className="clip-fade-handle mixer-fade-handle mixer-fade-in-handle"
  style={{ left: musicBlock().fadeIn + '%' }}
  onPointerDown={onFadeHandleDown('in')}
/>
// Fade OUT handle
<span className="clip-fade-handle mixer-fade-handle mixer-fade-out-handle"
  style={{ left: (100 - musicBlock().fadeOut) + '%' }}
  onPointerDown={onFadeHandleDown('out')}
/>
```

**Position expressions:**
- Fade IN: `left = fadeIn%` (from block left edge)
- Fade OUT: `left = (100 - fadeOut)%` (from block right edge)

**Drag handlers:**
- `onFadeHandleDown` (line 640-662): stores `length = trimmedSeconds`, `base = { fadeInSec, fadeOutSec }`, `secondsPerPx = durationSec / rect.width` (lane width)
- `fadeDragValue` (line 664-673):
  ```js
  // 'in': raw = base.fadeInSec + d  (pointer RIGHT → fade grows)
  // 'out': raw = base.fadeOutSec - d  (pointer LEFT → fade grows)
  ```
  **Sign is inverted for 'out'**: `raw = fadeOutSec - d`
- Clamp: `max = Math.max(length - otherFadeSec, 0)`, then `Math.min(Math.max(rounded, 0), max)`

**CSS classes from clip editor that apply to Mixer handles:**
Mixer handles use `clip-fade-handle` (line 998, 1007). In App.css:
- `.clip-fade-handle` (line 440): `position: absolute; top: 5px; width: 10px; height: 10px; margin-left: -5px; border-radius: 2px; background: var(--accent); pointer-events: auto; cursor: ew-resize; z-index: 3;`
- `.mixer-fade-handle` (line 355): `top: 2px; z-index: 4;` — overrides top
- `.mixer-fade-in-handle`, `.mixer-fade-out-handle` — no extra rules

**Clip editor fade handle classes (ClipEditor.jsx line 1179, 1195):**
- Uses `className="clip-fade-handle"` with inline `style={{ left: xi + 'px' }}` / `style={{ left: xo + 'px' }}` — **pixel values, not %**
- Position: `xi = xAtSample(current, segment.start + fade.inN, width) + (fade.inN === 0 ? 2 : 0)` — from clip start
- `xo = xAtSample(current, segment.end - fade.outN, width) - (fade.outN === 0 ? 2 : 0)` — from clip end
- **Transform**: none (uses `left` in px). Mixer uses `left` in **%**.

**Why Mixer handle moves opposite:**
- Fade OUT: `style={{ left: (100 - fadeOut)% }}`. When `fadeOut` increases, `left` **decreases** (moves left).
- `fadeDragValue` for 'out': `raw = base.fadeOutSec - d`. Pointer moves RIGHT (`d > 0`) → `raw` decreases → `fadeOut` decreases → `left = 100 - fadeOut` **increases** (moves right).
- **Pointer RIGHT → handle moves RIGHT** for fade out. But user expects: drag handle RIGHT → fade OUT grows → handle moves LEFT (toward block center).
- The sign in `fadeDragValue` is correct for "pointer RIGHT → fade grows" but the **position formula `100 - fadeOut` inverts it visually**.
- Clip editor: `xo` decreases when `fadeOut` grows (handle moves LEFT). Mixer: `left = 100 - fadeOut` increases when `fadeOut` grows (handle moves RIGHT). **Opposite direction.**

---

## g) Clip editor reference — fade handle parity table

| Aspect | Mixer | Clip Editor | Difference |
|--------|-------|-------------|------------|
| Handle class | `clip-fade-handle mixer-fade-handle mixer-fade-in/out-handle` | `clip-fade-handle` | Mixer inherits clip editor class |
| Position unit | `%` of block width (`fadeIn%`, `100-fadeOut%`) | **px** from clip start/end (`xi`, `xo`) | **Different coordinate system** |
| Position formula | `left: fadeIn%` / `left: 100-fadeOut%` | `left: xi px` / `left: xo px` | Mixer: % from block edges; Editor: px from clip edges |
| Transform | none (only `top: 2px` from `.mixer-fade-handle`) | none | Same |
| Drag sign (in) | `raw = base + d` (pointer RIGHT → grows) | `value = sample - start` (pointer RIGHT → grows) | Same logic |
| Drag sign (out) | `raw = base - d` (pointer RIGHT → grows) | `value = end - sample` (pointer LEFT → grows) | **Inverted**: Mixer uses `-d`, Editor uses `end-sample` |
| Clamp | `max = length - otherFade` | `setFade` clamps to clip length | Similar |
| Ramp drawing | CSS `.mixer-fade-ramp` with `transform: rotate(-8deg)` | Canvas: filled triangle + stroke from `(x0,0)` to `(xi,0)` to `(x0,deviceHeight)` | **Completely different**: CSS rotated lines vs canvas triangles |
| Live label | None (only `dragOffset` for trim) | `clip-fade-label` at handle, shows `in X ms` / `out X ms` | Mixer missing |
| Double-click reset | `onFadeHandleDoubleClick` → `commitMusicClip({fadeInSec:0})` | `resetFade` → `setFade(..., 0)` | Same behavior |

---

## h) Mixer ramp drawing — endpoint formulas, state source, anchor issue

**Ramp JSX (line 991-996):**
```jsx
{musicBlock().fadeIn > 0 && <span className="mixer-fade-ramp mixer-fade-in" style={{ width: musicBlock().fadeIn + '%' }} />}
{musicBlock().fadeOut > 0 && <span className="mixer-fade-ramp mixer-fade-out" style={{ width: musicBlock().fadeOut + '%' }} />}
```

**CSS (App.css line 356-358):**
```css
.mixer-fade-ramp { position: absolute; top: 50%; height: 1px; background: var(--accent); pointer-events: none; }
.mixer-fade-in { left: 0; transform: rotate(-8deg); transform-origin: left centre; }
.mixer-fade-out { right: 0; transform: rotate(-8deg); transform-origin: right centre; }
```

**Endpoint formulas:**
- Fade IN: line from `(block left, block center)` to `(block left + fadeIn%, block center)` — rotated -8° around left center.
- Fade OUT: line from `(block right, block center)` to `(block right - fadeOut%, block center)` — rotated -8° around right center.

**State source:** `musicBlock()` reads `fadePreview` if dragging, else `params.fadeInSec/fadeOutSec` (line 630-631). **Uses preview while dragging.**

**Why lines not anchored at block corners:**
- `transform-origin: left centre` / `right centre` — rotation pivot is at **vertical center** of block (`top: 50%`).
- `rotate(-8deg)` rotates around center, not bottom corner.
- Clip editor ramps: from `(x0, 0)` [top-left] to `(xi, 0)` [top] to `(x0, deviceHeight)` [bottom-left] — **anchored at corners**.
- Mixer ramps: horizontal line at vertical center, rotated → endpoints at center-left/center-right, not corners.

---

## i) "NaN s" label — JSX expression, operand sources, first NaN entry

**JSX (line 975-976 in musicBlock return):**
```jsx
<span className="mixer-trim-handle mixer-trim-start" ... />
```
Wait, the label is not on the handle. Let me search for "NaN s"...

Looking at `musicBlock()` (line 623-638), it returns `{ left, width, fadeIn, fadeOut }`. No label there.

The "NaN s" label at top-left of music block — must be from somewhere else. Let me check the block title...

Actually, looking at line 974-975: the block has `title="Drag to move the music..."`. No label inside.

Wait, the batch says: "The music block shows the label 'NaN s' at its top-left." and "Screenshot facts: one fade handle square sits far from both block edges at the top of the block".

Let me check if there's a label rendered inside the block... Looking at JSX lines 969-1016, the block contains:
- trim handles (start, end)
- fade ramps (fade-in, fade-out)
- fade handles (in, out)

No explicit label element. Unless... the `title` attribute shows as tooltip? But "NaN s" at top-left suggests rendered text.

Search for "NaN" in MixerPanel.jsx... Not found. Maybe it's in the CSS `::before` or something? No.

Wait — `musicBlock().fadeIn` and `fadeOut` are percentages. `fadeIn = length > 0 ? Math.min(fadeIn / length, 1) * 100 : 0` (line 635). If `length = 0`, `fadeIn = 0`. But `length = trimmedSeconds(trim.startSec, trim.endSec)`.

`trimmedSeconds` (mixTrim.js:24): `Math.max(endSec - startSec, 0)`. If `trim` is null, `musicBlock()` returns early (line 625).

When music loads: `resetMusicTrim` (line 157-164) sets `musicTrimRef.current = { startSec: 0, endSec: music.seconds }`. `musicTrim` state set to same.

But `musicBlock()` at line 626: `const trim = trimPreview || musicTrim || { startSec: 0, endSec: total };`

If `musicTrim` is null initially? `resetMusicTrim` sets it. But `musicInfo` comes from `applyMusicFile` (line 274-280) which calls `resetMusicTrim(music)` (line 271). `musicInfo` set after.

**Possible NaN source:** `musicBlock().fadeIn` = `Math.min(fadeIn / length, 1) * 100`. If `fadeIn` is NaN or `length` is 0/NaN.

`fadeIn` from `fadePreview ? fadePreview.fadeInSec : params.fadeInSec` (line 630). `params.fadeInSec` from `normalizeParams` (mixPlan.js:29) defaults to 0. `finiteOr` handles non-finite.

But `length = trimmedSeconds(trim.startSec, trim.endSec)`. If `trim.startSec` or `trim.endSec` is NaN...

`clampTrim` (mixTrim.js:7-22) returns `{ startSec: 0, endSec: 0 }` if `totalSec` non-finite. Otherwise clamps to finite.

**First NaN entry:** At music load, before `musicRef.current` is set? `fullMusicSeconds()` (line 72) returns `musicRef.current ? musicRef.current.seconds : 0`. If `musicRef.current` not set yet but `musicInfo` is... `applyMusicFile` sets `musicRef.current = music` (line 269) THEN `resetMusicTrim(music)` (line 271) THEN `setMusicInfo(...)` (line 274). Order seems correct.

But `musicBlock()` called during render. If `musicInfo` exists but `musicRef.current` doesn't... `fullMusicSeconds()` returns 0. `trim = { startSec: 0, endSec: 0 }`. `length = 0`. `fadeIn = 0`. No NaN.

**Maybe the label is from a different component?** Let me check the `mixer-trim-handle` title... No.

Actually, looking at the batch screenshot fact: "one fade handle square sits far from both block edges at the top of the block". The fade handles are at `top: 2px` (CSS line 355). The ramps are at `top: 50%`. The "NaN s" label — could it be the `dragOffset` readout? Line 1017: `{dragOffset !== null ? <span className="mixer-offset-readout">{signedOffsetText(dragOffset)}</span> : null}`. `signedOffsetText` (line 18): `(seconds > 0 ? '+' : '') + seconds.toFixed(2) + ' s'`. If `dragOffset` is NaN, `NaN.toFixed(2)` = "NaN" → "NaN s".

**When is `dragOffset` NaN?** `setDragOffset(offset - params.musicStartSec)` (line 744). `offset = clampMusicOffset(...)` (line 743). `clampMusicOffset` (line 73): `Math.min(durationSec, Math.max(-musicSec, startSec))`. If `durationSec` or `musicSec` is NaN...

`durationSec = voiceInfo.total / voiceInfo.rate` (line 534). `voiceInfo` from `setVoiceInfo` (line 220) with `rate: v.rate`. Should be finite.

`musicSec` from `fullMusicSeconds()` = `musicRef.current.seconds`. Set at line 269.

**Most likely:** During initial render before music loads, or if `musicTrim` has NaN values. But `clampTrim` guards against it.

Let me check `musicClipState` (line 80-91): `trimStartOf(trim)` (line 78): `trim ? trim.startSec : 0`. If `trim` exists but `startSec` is NaN... `clampTrim` should prevent.

**Conclusion:** The "NaN s" is likely `signedOffsetText(dragOffset)` where `dragOffset` becomes NaN when `clampMusicOffset` receives NaN `durationSec` or `musicSec` during a brief window. Or `params.musicStartSec` is NaN (but `normalizeParams` guards).

---

## j) Default values and initialisation order at music load

**Defaults (mixPlan.js:5-13):**
```js
DEFAULT_PARAMS = {
  voiceGain: 1,
  musicGain: 0.5,
  musicStartSec: 0,
  loop: false,
  fadeInSec: 0,
  fadeOutSec: 0,
  duck: false,
}
```

**Initialisation order in `applyMusicFile` (line 237-291):**
1. `musicRef.current = music` (line 269)
2. `musicFileRef.current = file` (line 270)
3. `resetMusicTrim(music)` (line 271) → sets `musicTrimRef.current = { startSec: 0, endSec: music.seconds }`, `setMusicTrim(full)`, `setTrimPreview(null)`, `historyRef.current = createHistory(full ? musicClipState() : null)`
4. `pendingSeekRef.current = wasPlaying ? position : 0` (line 272)
5. `setMusicWarning('')` (line 273)
6. `setMusicInfo({ name, peaks, samples, total, rate })` (line 274-280)

**`musicClipState()` (line 80-91) called in `resetMusicTrim` via `createHistory`:**
- `trimStartOf(trim)` → `trim.startSec` = 0
- `params.musicStartSec` → 0 (DEFAULT_PARAMS)
- `params.fadeInSec` → 0
- `params.fadeOutSec` → 0

**Any computed before music duration known?**
- `resetMusicTrim` receives `music` (has `.seconds`). Called **after** `musicRef.current = music`.
- `musicClipState()` uses `fullMusicSeconds()` which reads `musicRef.current.seconds`. Available.
- `params.musicStartSec` = 0 (default). `clampMusicOffset` uses `durationSec` (voice) and `musicSec` (music). Both known: voice from `voiceInfo`, music from `musicRef.current`.

**No values computed before music duration known.** All defaults are 0. `clampTrim` receives `totalSec = music.seconds`.

---

## Root causes

| Symptom | Layer | Exact line | Proven? |
|---------|-------|------------|---------|
| S1: LEFT trim handle jumpy | **Drag maths / geometry mismatch** | MixerPanel.jsx:728 (`secondsPerPx = durationSec / rect.width`) vs musicBlock:633-634 (block left uses sum of offset+trim over durationSec) | **PROVEN** — different px/sec for handle vs block |
| S2: Fade handles move opposite | **Position formula sign inversion** | MixerPanel.jsx:1008 (`left: (100 - fadeOut)%`) + line 671 (`raw = base.fadeOutSec - d`) | **PROVEN** — position % inverts the correct drag sign |
| S3: "NaN s" label | **Guard missing in signedOffsetText** | MixerPanel.jsx:18 (`seconds.toFixed(2)`), line 1017 (renders dragOffset), line 743-744 (dragOffset = offset - params.musicStartSec, offset from clampMusicOffset) | **PARTIAL** — dragOffset can be NaN if clampMusicOffset gets NaN; guard needed at render |

## Proposal

1. **Task 2:** Create `src/mixDrag.js` with pure drag maths: `pxToSec`, `trimDragLeft`, `trimDragRight`, `fadeDrag`. Single `pxPerSec` function used by both block geometry and handle maths.
2. **Task 3:** Rewrite trim handles to use snapshot model: store `{ startSec0, endSec0, offsetSec0, x0, pxPerSec0 }` at pointerdown. On move: `dSec = pxToSec(e.clientX - x0, pxPerSec0)`, preview from `trimDragLeft/Right`. Commit on up. Define `pxPerSec` once.
3. **Task 4:** Give Mixer fade handles own classes (`mixer-fade-handle` with `mixer-fade-in/out`). Position: `left = blockLeft + fadeIn * pxPerSec` (px, not %). Drag sign: 'in' = `+d`, 'out' = `-d` but position from **right edge** so pointer RIGHT → handle moves LEFT. Ramp: SVG overlay from block corners.
4. **Task 5a:** Guard `signedOffsetText` and any label: `Number.isFinite(v) ? v.toFixed(2) : ''`. Fix root cause in `clampMusicOffset` if needed.
5. **Task 5b:** Centre music info in Reader head: grid `1fr auto 1fr`, music info in column 2 `justify-self: center`, `text-overflow: ellipsis`.