# Mixer music fade drag map

Read-only, 2026-12-14, MixerPanel.jsx 4058 lines (package 0.2.306-beta); no file changed by Task 1, no tests run.

## 1. Grep hits (grep -n "FadeHandle|fadeDrag|fadePreview|fadeDragSnapshotRef|setPointerCapture" src/MixerPanel.jsx, fade parts)
```
13:import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from './mixDrag.js';
100:  const [fadePreview, setFadePreview] = useState(null);
340:  const fadeDragSnapshotRef = useRef(null);
1707,1720: fadeDrag({ ... }) in onSfxFadeMove/onSfxFadeUp (SFX, not this drag)
2475-2476: fadePreview read in musicBlock()
2498:  const onFadeHandleDown = (side) => (event) => {
2507:    box.setPointerCapture(event.pointerId);
2513:    fadeDragSnapshotRef.current = {
2531:  const onFadeHandleMove = (event) => {
2539,2567: fadeDrag({ ... }) in move/up
2552:  const onFadeHandleUp = (event) => {
2579:  const onFadeHandleCancel = (event) => {
2592:  const onFadeHandleDoubleClick = (side) => (event) => {
2640,2693,2861,2908,3072: setPointerCapture in block/pan/range handlers (not fade)
3299-3301: fadeDragSide/fadeInLabelMs/fadeOutLabelMs from fadePreview + dragRef
3784-3806: fade handle JSX (in 3784ff, out 3798ff) wires Down/Move/Up/Cancel/DoubleClick
1484,1497,1505,1628,1697: setPointerCapture in other handlers (not fade)
```
1181 is the range-selection capture; none of the other hits is the music fade drag.

## 2. Functions serving the music fade drag (all plain consts; none useCallback/useMemo, none inside an effect)

| line | declaration | form |
|---|---|---|
| 2498 | `const onFadeHandleDown = (side) => (event) =>` | plain const, curried |
| 2531 | `const onFadeHandleMove = (event) =>` | plain const |
| 2552 | `const onFadeHandleUp = (event) =>` | plain const |
| 2579 | `const onFadeHandleCancel = (event) =>` | plain const |
| 2592 | `const onFadeHandleDoubleClick = (side) => (event) =>` | plain const, curried; stays per batch rules |

## 3. Identifiers read, written or called
onFadeHandleDown (2498): musicInfo (state,97); params.fadeInSec/fadeOutSec (params state,103); musicTrim (state,98); musicLaneRef (ref,196); trimmedSeconds (import mixTrim.js:11); fullMusicSeconds (local helper,609); pxPerSec (local helper,2303); fadeDragSnapshotRef (ref,340); setFadePreview (setter,100); dragRef (ref,232). Writes fadeDragSnapshotRef.current, dragRef.current {kind:'fade'}.
onFadeHandleMove (2531): fadeDragSnapshotRef (340); dragRef (232); pxToSec (import mixDrag.js:13); fadeDrag (import,13); setFadePreview (100). No commit, no setParams, no getBoundingClientRect.
onFadeHandleUp (2552): fadeDragSnapshotRef (340); dragRef (232); pxToSec (13); fadeDrag (13); commitMusicClip (local,673); setFadePreview/setDragOffset/setSnapping (100/85/90); event.currentTarget has/releasePointerCapture.
onFadeHandleCancel (2579): fadeDragSnapshotRef (340); dragRef (232); setFadePreview/setDragOffset/setSnapping (100/85/90) only; never commits.
onFadeHandleDoubleClick (2592, not a mover): musicInfo (97); setFadePreview (100); commitMusicClip (673).

## 4. Shared refs/helpers (also used elsewhere; pass in, do not move)
dragRef (232): trim drag in mixerGestures.js, music block drag, playhead/lane guards, fadeDragSide label (3299). musicLaneRef (196): trim down in mixerGestures.js, lane JSX ref. setFadePreview/fadePreview (100): musicBlock() ramp (2475-2476), fade labels (3299-3301), double-click (2592). setDragOffset (85) and setSnapping (90): trim and block drags. pxPerSec (2303): block/SFX/lane maths (2867,3080). fullMusicSeconds (609), commitMusicClip (673), params (103), musicInfo/musicTrim (97/98): many callers. fadeDragSnapshotRef (340): only the four fade handlers (2513,2532,2553,2557,2580,2584). fadeDrag pure import (13) is also used by the SFX fade move/up (1707,1720), so the panel import stays.

## 5. Tests naming/slicing these functions
tests/mixerFadeDragSource.test.mjs: panel snapshot/cancel/import assertions; slices Move->Up, Up->Cancel.
tests/mixerFadeHandlesSource.test.mjs: slices Up->Cancel, Down->Move, Move->Up; snapshot/cancel/import assertions.
tests/mixerEffectsWiringSource.test.mjs:10-11: slices Up->DoubleClick (fadeInSec/fadeOutSec: value).
tests/mixerDragKindGuardSource.test.mjs:40,49,54,69,77: slices Down->Move, Up->Cancel, Cancel->DoubleClick (kind 'fade', lane ref, resets).
tests/mixerLayoutWiringSource.test.mjs:16: slices musicBlock->onFadeHandleDown (end anchor).
tests/mixerFadeKeepSource.test.mjs:52: slices musicBlock->onFadeHandleDown (end anchor).
tests/mixerSnapWiringSource.test.mjs:61: slices Up->Cancel (no snapSeconds in fade up).
tests/mixerHistorySource.test.mjs:20: slices Move->next `const on` (no push/commit in move).
tests/mixDrag.test.mjs covers only the pure mixDrag.js fadeDrag maths (unchanged).

## 6. Compared with createTrimDrag in src/mixerGestures.js
Same dep names available: dragRef, musicLaneRef, musicInfo, musicTrim, params, fullMusicSeconds, pxPerSec, setDragOffset, setSnapping, commitMusicClip. Fade-only names: fadeDragSnapshotRef (its own ref, mirrors trimDragSnapshotRef), setFadePreview (mirrors setTrimPreview). Trim-only: durationSec, offsetBounds, reloadMusicEngine. Pure imports for the fade factory: fadeDrag and pxToSec from mixDrag.js (already imported there), trimmedSeconds from mixTrim.js (new import in mixerGestures.js).

## Move list
Movers, whole body serves only the music fade drag:
- onFadeHandleDown (2498)
- onFadeHandleMove (2531)
- onFadeHandleUp (2552)
- onFadeHandleCancel (2579)

Not movers: onFadeHandleDoubleClick (2592) — batch rules say double-click reset stays. No fade branch was found inside a shared handler: the block, trim, SFX-fade, pan and playhead handlers keep their own kinds/snapshots, and dragRef kind 'fade' is only checked inside the four movers and the label read at 3299.
Quirks preserved by the move: (a) onFadeHandleDown calls box.setPointerCapture at 2507, then returns early at `if (lanePps <= 0) return;` (2511) with capture held and no snapshot — the trim down has the same shape; (b) onFadeHandleMove guards `value === (snap.edge === 'in' ? snap.fadeSec0 : snap.fadeSec0)` (2546) — both ternary branches are fadeSec0. The JSX wiring at 3784-3806 stays unchanged and keeps calling the same names.
