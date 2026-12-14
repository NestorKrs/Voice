# Mixer music block drag map

Read-only, 2026-12-14, MixerPanel.jsx 3972 lines (0.2.307-beta); no file changed by Task 1, no tests run.

## 1. Grep hits (grep -n "onMusicPointerDown|onMusicPointerMove|onMusicPointerUp|onMusicPointerCancel|kind: 'block'|dragRef|setDragOffset|setPointerCapture" src/MixerPanel.jsx)
```
2976  const onMusicPointerDown = (event) => {      2978 if (dragRef.current) return;
2986    box.setPointerCapture(event.pointerId);    2988-2999 dragRef.current = { kind: 'block', pointerId, startX, base, width, pxPerSec0, moved, lastCommit, raf, pending, trimStart0, trimEnd0 }
3014    setDragOffset(pending.dragOffset);        3023  const onMusicPointerMove = (event) => {
3024    const drag = dragRef.current;             3069  const onMusicPointerUp = (event) => {
3070    const drag = dragRef.current;             3074-3075 dragRef.current = null; setDragOffset(null)
3098  const onMusicPointerCancel = (event) => {  3099    const drag = dragRef.current;
3103-3104 dragRef.current = null; setDragOffset(null);   3112 if (dragRef.current) return;
3213  fadeDragSide = ... dragRef.current.kind === 'fade' (not block)
3686-3690  lane JSX onPointerDown/Move/Up/Cancel/LostPointerCapture -> the four handlers
425  active-drag guard lists dragRef (box select); 2332 wheel zoom guard; 2352 unmount effect cancels dragRef.current.raf
2364  playhead follow skips while dragRef; 2881 hasActiveMixerDrag includes dragRef
1181/1484/1497/1505/1628/1697  SFX lane setPointerCapture hits (not music)
1499/1506/1526  SFX block drag: sfxDragRef, kind 'block', setSfxPreview (different ref and object)
2501/2517  fade/trim factory deps include dragRef, setDragOffset (not the block drag)
2550/2554  pan down (panRef); 2603/2607 range drag (rangeDragRef); 2775/2822 range handle / mid pan capture
```
1181 and 1484-1506 are the SFX lane's own `kind: 'block'` drag, a different ref and a different object; the music block drag uses `dragRef` and the `kind: 'block'` at 2989 only.

## 2. Functions serving the music block drag (all plain consts; none useCallback/useMemo, none inside an effect)
| line | declaration | form |
|---|---|---|
| 2976 | `const onMusicPointerDown = (event) =>` | plain const |
| 3007 | `const flushMusicDrag = (drag) =>` | plain const helper, called only from the move |
| 3023 | `const onMusicPointerMove = (event) =>` | plain const |
| 3069 | `const onMusicPointerUp = (event) =>` | plain const |
| 3098 | `const onMusicPointerCancel = (event) =>` | plain const |
Not movers: onMusicDoubleClick (3108) — batch rules say the double-click reset stays. onMusicSeek (2536) is shared with pan (2587) and stays.

## 3. Identifiers read, written or called
onMusicPointerDown (2976): dragRef (232 ref); musicInfo (97); musicBlock() (2465); musicTrimNow() (2381); params (103); pxPerSec (2303); setDragOffset (85); commitMusicClip (673); DRAG_THRESHOLD_PX (48); DRAG_COMMIT_MS (49); requestAnimationFrame/Date.now (globals). Writes dragRef.current {kind:'block', pointerId, startX, base, width, pxPerSec0, moved, lastCommit, raf, pending, trimStart0, trimEnd0}.
flushMusicDrag (3007): drag param; setSnapping (90); setTrimPreview (99); setDragOffset (85); commitMusicClip (673); DRAG_COMMIT_MS (49); Date.now. Writes drag.raf, drag.pending, drag.lastCommit; commits {musicStartSec, trimStartSec} at most every 100 ms.
onMusicPointerMove (3023): dragRef (232); DRAG_THRESHOLD_PX (48); edgeCropMove (import mixEdgeCrop.js:22); MIN_TRIM_SECONDS (import mixTrim.js:11); SNAP_PX/snapSeconds (import mixSnap.js:17); requestAnimationFrame (global); flushMusicDrag (3007). Writes drag.moved, drag.pending, drag.raf; no commit, no setParams, no getBoundingClientRect.
onMusicPointerUp (3069): dragRef (232); requestAnimationFrame (cancel); setDragOffset/setSnapping/setTrimPreview (85/90/99); onMusicSeek (2536) when !moved; commitMusicClip (673); edgeCropMove (22); MIN_TRIM_SECONDS (11). Writes dragRef.current=null, drag.pending=null, drag.raf=0; one commit from a recomputation, not from pending.commit.
onMusicPointerCancel (3098): dragRef (232); requestAnimationFrame (cancel); setDragOffset/setSnapping/setTrimPreview (85/90/99). Writes dragRef.current=null, pending=null; never commits, never seeks.
onMusicDoubleClick (3108, not a mover): dragRef (232); musicBlock (2465); applyOffset (2459); showFullView (2952).
onMusicSeek (2536): laneBox (1473), viewSec (2290), timeFromX (import mixerTime.js:13), engineRef, setPosition, showStatus, logEvent; try/catch.

## 4. Shared refs/helpers (also used elsewhere; pass in, do not move)
dragRef (232): trim/fade drags in mixerGestures.js, music block, guards 425/2332/2352/2364/2881, fadeDragSide label (3213).
musicLaneRef (196): trim down in mixerGestures.js, lane JSX ref, fade down.
musicInfo (97)/musicTrim (98)/params (103): many callers.
musicTrimNow (2381): drawMusicLane (2420), musicBlock (2468), block down (2987).
fullMusicSeconds (609): offsetBounds (612), musicBlock (2466), trim/fade factories, block down via musicTrimNow default.
pxPerSec (2303): SFX block/trim/fade (1473/1697/2781), pan/range, block (2994).
commitMusicClip (673): trim/fade/block up, double-clicks, applyOffset and others.
setDragOffset (85)/setSnapping (90)/setTrimPreview (99): trim/fade/block.
DRAG_THRESHOLD_PX (48): SFX block (1187) and block (3027). DRAG_COMMIT_MS (49): only flushMusicDrag.
edgeCropMove (22)/MIN_TRIM_SECONDS (11)/SNAP_PX (17)/snapSeconds: SFX block/trim/fade and block.
onMusicSeek (2536): pan up (2587, always false, see below) and block up when !moved (3081).
requestAnimationFrame/cancelAnimationFrame/Date.now: wheel zoom (2318ff), playhead follow, block drag.

## 5. Tests naming or slicing these functions
tests/mixerBoxOnlySfxSource.test.mjs:44-49 slices Down->Cancel, pins kind 'block' in the down slice.
tests/mixerDragKindGuardSource.test.mjs:26-45 slices Move->Up, Up->DoubleClick, Down->Move; pins the kind guard in move/up and kind 'block' in down.
tests/mixerDragOffsetSource.test.mjs:16-19 and tests/mixerEdgeCropSource.test.mjs:31-39 and tests/mixerFadeKeepSource.test.mjs:24-34: Move->Up and Up->Cancel slices, flushMusicDrag index in the last two; fadeKeep's comment says the block move previews through flushMusicDrag.
tests/mixerFrameCoalescingSource.test.mjs:54-69 and tests/mixerSnapWiringSource.test.mjs:30-69: Move->Up, Up->DoubleClick/Cancel->DoubleClick slices, flushMusicDrag index in snap; pin the rAF call, the flush shape and the absence of a commit in move.
tests/mixerHistorySource.test.mjs:28-30 slices flushMusicDrag before Move (comment: block move previews through flushMusicDrag).
tests/mixerLayoutWiringSource.test.mjs:50 and tests/mixerPreviewSource.test.mjs:35 slice Move->Up and Move->DoubleClick for their wiring assertions.
tests/mixerMusicButtonSource.test.mjs:37 pins onPanUp's `if (pan.fromMusic && musicInfo) onMusicSeek(event);` (not the block).
tests/mixerOffsetSliderSource.test.mjs:16 pins the JSX wiring string; tests/mixerViewWiringSource.test.mjs:33-34 finds the move/up indices for its wiring assertions.

## 6. Compared with createTrimDrag/createFadeDrag in src/mixerGestures.js
Same dep names available: dragRef, musicInfo, musicTrim, params, fullMusicSeconds, pxPerSec, setDragOffset, setSnapping, commitMusicClip. Block-only: musicTrimNow (mirrors trimPreview||musicTrim||default), onMusicSeek (called on an unmoved up), flushMusicDrag (raf/Date.now/DRAG_COMMIT_MS), requestAnimationFrame. Pure imports for the factory: edgeCropMove from mixEdgeCrop.js (not imported in mixerGestures.js today) plus MIN_TRIM_SECONDS, snapSeconds/SNAP_PX already there. DRAG_THRESHOLD_PX/DRAG_COMMIT_MS live in MixerPanel.jsx:48-49, so they arrive in deps rather than being re-declared.

## Move list
Movers, whole body serves only the music block drag: onMusicPointerDown (2976), flushMusicDrag (3007, internal helper), onMusicPointerMove (3023), onMusicPointerUp (3069), onMusicPointerCancel (3098).
Not movers: onMusicDoubleClick (3108), onMusicSeek (2536), the unmount effect (2351-2356, still needed: it reads dragRef.current.raf), the JSX wiring (3686-3690), which keeps calling the same names.
Quirks preserved by the move: (a) block down/up/cancel have no stopPropagation/preventDefault, unlike trim/fade (2508/2524/2761), so a Shift+block drag also starts the lanes capture scrub; (b) the final commit recomputes from startX and ignores the last pending.commit, so a fast drag still commits the pointer position; (c) up cancels the raf and nulls pending before committing, so a pending frame cannot double-commit; (d) a click inside the block seeks through onMusicSeek, outside the block does nothing, double-click inside resets the offset and outside shows full view; (e) pan.fromMusic is never true (only onRulerDown calls onPanDown without the flag), so the pan-to-seek path stays dead code as it is now.