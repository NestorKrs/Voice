# Mixer box select v2: diagnosis

## Baseline
Before this task `npm test` (unfiltered): 1864 pass / 0 fail / 10 suites / 0 skipped, ~14.5 s. No failing names. Version 0.2.234-beta, not committed.

## A) Current box code (v1, removed)
State: src/MixerPanel.jsx:70 `boxRect`; :79 `boxDragRef`; :81 `suppressBoxClickRef`.
Handlers: :177 onBoxDown; :189 onBoxMove; :204 onBoxUp; :218 onBoxCancel; :227 onBoxClickCapture; :164 boxBlocked.
JSX: :2494 lanes wrap has onPointerDown={onBoxDown}, onPointerMoveCapture={onBoxMove}, onPointerUpCapture={onBoxUp}, onPointerCancelCapture={onBoxCancel}, onLostPointerCapture={onBoxCancel}, onClickCapture={onBoxClickCapture}; :2753 inline `.mixer-box-select` div inside the lanes wrap.
CSS: src/App.css:361 `.mixer-box-select { position:absolute; ... z-index:3; }`.
Where it can start: only a left pointerdown whose target is inside `.mixer-sfx-lane` or `.mixer-lane-music` and not blocked (onBoxDown :181 + boxBlocked :164-175). Empty SFX lane: yes. Block: no (blocked). Ruler: no. Gap between lanes: no (not inside a lane). Controls row: no. Background around timeline: no. Folder panel: no. Bottom bar: no.
Left pointerdown on voice lane: the lane's onPointerDown={onPanDown} (:2507) runs first and calls setPointerCapture on the lane (:1996); the lanes wrap onBoxDown is a bubble handler and sees panRef.current and returns (:179), so no box. Music lane: onMusicPointerDown (:2250) starts a block drag inside the block or onPanDown(event,true) outside (:2260), which captures the lane and sets panRef; the lanes wrap box returns. So the box starts only on the empty SFX lane in practice.

## B) Lane left-drag pan
Yes: the voice lane and the music lane's empty area still start the PAN handlers. The voice lane onPanDown (:1991) calls setPointerCapture on the lane and does not stopPropagation; the lanes wrap onBoxMove/onBoxUp are on the lanes wrap, so after the lane captures the pointer the moves/up are retargeted to the lane and the box never updates. On the music lane, onMusicPointerDown (:2250) calls onPanDown(event,true) outside the block (:2260) with the same capture. Which wins: the lane handler (target phase) runs before the lanes wrap bubble handler; the pan's capture is the prime suspect. The box "rarely appears" because it starts only on the empty SFX lane and is captured on the voice/music lanes.

## C) Overlay parent / clipping
The box overlay is the inline div at :2753 inside `.mixer-lanes-wrap` (:2494), position:absolute. The conversion at :196-200 is client pixels minus the lanes-wrap rect (`client.left - wrapRect.left`, etc.). The lanes wrap is position:relative (:356) with no overflow:hidden/transform found; the lanes clip their own content, but the box is a sibling of the lanes, so not clipped by them. No ancestor transform/overflow smaller than the travel was proven; the box is not clipped by the lanes wrap. The "rarely appears" is the start/capture restriction (B), not clipping.

## D) Text selection / draggable
Current CSS has user-select:none on some elements (:9, :85, :403, :416, :432, :452, :568) but no `.mixer-panel` rule; no mousedown preventDefault, no selectstart preventDefault, no removeAllRanges in the box code. MixerBrowser.jsx:367/394/422 set draggable={row.kind === 'file'}; native drag would cancel pointer events on folder rows. The box drag can select text across the app.

## E) Causes
Proven: (1) box start restricted to SFX/music lanes (:181), so no box on ruler/gap/background/controls/folder/bottom; (2) voice/music lane pan captures the pointer (:1996, :2260) and the lanes wrap box move/up never receive it, so no box/update there; (3) the box is inline in the lanes wrap, not a portal, so it is tied to that layout and cannot start outside it; (4) no text-selection prevention (D).
Unproven: whether a real browser clips the inline box at the panel edge (no browser run); the exact user actions behind "rarely"; whether the picker/seek suppression works after a box drag in the current build.

## Proposal
- Replace the lanes-wrap box handlers with one document-level pointerdown listener (capture, no stopPropagation/setPointerCapture before threshold), window pointermove/up/cancel capture listeners, a one-shot document click suppressor, and a body.mixer-box-dragging class.
- Ignore interactive elements, blocks/handles/fade strip/ruler/volume/folder rows/drawer/statusbar/playerbar/scrollbar; remove lane left pans (voice/music) and keep ruler/middle/wheel/zoom pans; lane click-to-seek/picker stays below threshold.
- Portal the box to document.body as fixed client-pixel div, z-index 9000; add user-select:none on .mixer-panel with inputs/textareas excepted, and the dragging rule; add data-no-box to the ruler and folder panel root; keep selection lists, Delete branch, browserOpen deps, no speech/fetch.
- Extend mixBoxSelect.js with isInteractiveTarget and its test; retarget only tests the lane-pan removal breaks, naming them.

## Stop conditions
- Halt and paste the raw error on any failure/unclear step; no guessing/workarounds.
- No forbidden file edits; no dependency; no network; no build/lint here; .jsx/.css cannot compile; pointer/draw/layout unproven.
- If a forbidden file would need an edit, halt and list why.

## Probe

A) deps `[]` at src/MixerPanel.jsx:327; the effect body has no early return before the document addEventListener calls at :307-309; every early return is inside `onDocumentPointerDown` at :231-247, so the listeners attach on mount unconditionally, not gated on voiceInfo/refs/state.
B) No: deps `[]` at :327; the effect is not re-created while dragging; the window listeners at :248-250 stay until pointerup/cancel or unmount.
C) The portal at :2835 renders only when boxRect is truthy; setBoxRect(box) at :265 runs only after the boxExceeded early return at :255 and the first moved move; setBoxRect(null) at :290/:325 clears it.
Logging: listener on/off at :309/:317; down/ignored per pointerdown via boxIgnoreReason at :234/:237; start at the threshold at :261; end in onWindowPointerUp via endBoxGesture at :283/:288; cap 40 per gesture in boxLog at :206; no pointermove lines.