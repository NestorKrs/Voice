# Mixer music trim drag map

Read-only, 2026-12-13, MixerPanel.jsx 4203 lines (package 0.2.304-beta); no file changed by Task 1, no tests run.

## 1. Grep hits (grep -n "TrimHandle|trimDrag|trimPreview|getMusicLanePxPerSec|setPointerCapture" src/MixerPanel.jsx, trim parts)
```
13:import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from './mixDrag.js';
99:  const [trimPreview, setTrimPreview] = useState(null);
339:  const trimDragSnapshotRef = useRef(null);
1634:    ? trimDragLeft({ startSec0: drag.startSec0, endSec0: drag.endSec0, offsetSec0: drag.offsetSec0, dSec, offsetMin: -drag.clipSec, offsetMax: durationSec })
1635:    : trimDragRight({ startSec0: drag.startSec0, endSec0: drag.endSec0, offsetSec0: drag.offsetSec0, dSec, totalSec: drag.fullSec }));
2381:  const musicTrimNow = () => trimPreview || musicTrim || { startSec: 0, endSec: fullMusicSeconds() };
2383:    if (trimPreview && musicTrim) return params.musicStartSec + (trimPreview.startSec - musicTrim.startSec);
2434:  }, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView, browserOpen]);
2600:  const onTrimHandleDown = (side) => (event) => {
2609:    box.setPointerCapture(event.pointerId);
2615:    trimDragSnapshotRef.current = {
2634:  const onTrimHandleMove = (event) => {
2646:      preview = trimDragLeft({
2659:          preview = trimDragLeft({
2671:      preview = trimDragRight({
2683:          preview = trimDragRight({
2701:  const onTrimHandleUp = (event) => {
2706:    trimDragSnapshotRef.current = null;
2718:      preview = trimDragLeft({
2727:      preview = trimDragRight({
2740:  const onTrimHandleCancel = (event) => {
2745:    trimDragSnapshotRef.current = null;
2753:  const onTrimHandleDoubleClick = (side) => (event) => {
3244:    setTrimPreview(pending.trimPreview);
3293:      trimPreview: { startSec: preview.trimStartSec, endSec: drag.trimEnd0 },
3966-3981: onPointerDown={onTrimHandleDown('left'|'right')} onPointerMove={onTrimHandleMove} onPointerUp={onTrimHandleUp} onPointerCancel/onLostPointerCapture={onTrimHandleCancel} onDoubleClick={onTrimHandleDoubleClick(...)}
```
getMusicLanePxPerSec: no hits in src/MixerPanel.jsx (tests/mixerViewWiringSource.test.mjs:54 asserts its absence). Other setPointerCapture hits are fade/block/pan/range/playhead handlers, not trim.

## 2. Functions serving the music trim drag (all plain consts; none useCallback/useMemo, none inside an effect)

| line | declaration | form |
|---|---|---|
| 2600 | `const onTrimHandleDown = (side) => (event) =>` | plain const, curried |
| 2634 | `const onTrimHandleMove = (event) =>` | plain const |
| 2701 | `const onTrimHandleUp = (event) =>` | plain const |
| 2740 | `const onTrimHandleCancel = (event) =>` | plain const |
| 2753 | `const onTrimHandleDoubleClick = (side) => (event) =>` | plain const, curried; stays per batch rules |

## 3. Identifiers read, written or called
onTrimHandleDown (2600): musicInfo (state,97); musicTrim (state,98); params.musicStartSec (params state,103); fullMusicSeconds (local helper,609); pxPerSec (local helper,2303); musicLaneRef (ref,196); trimDragSnapshotRef (ref,339); dragRef (ref,232); setTrimPreview (setter,99). Writes trimDragSnapshotRef.current, dragRef.current {kind:'trim'}, setTrimPreview(base).
onTrimHandleMove (2634): trimDragSnapshotRef (339); dragRef (232); pxToSec (import mixDrag.js:13); offsetBounds (local,612); trimDragLeft/trimDragRight (imports,13); fullMusicSeconds (609); durationSec (derived,610); SNAP_PX, snapSeconds (imports mixSnap.js:15); setSnapping (setter,90); setTrimPreview (99); setDragOffset (setter,85); params.musicStartSec (103, left branch only).
onTrimHandleUp (2701): trimDragSnapshotRef (339); dragRef (232); pxToSec (13); trimDragLeft/trimDragRight (13); offsetBounds (612); fullMusicSeconds (609); clampTrim (import mixTrim.js:11); commitMusicClip (local,673); reloadMusicEngine (local,841); setTrimPreview/setDragOffset/setSnapping (99/85/90).
onTrimHandleCancel (2740): trimDragSnapshotRef (339); dragRef (232); setTrimPreview/setDragOffset/setSnapping (99/85/90) only.
onTrimHandleDoubleClick (2753, not a mover): musicInfo (97); musicTrim (98); fullMusicSeconds (609); clampTrim (11); setTrimPreview (99); commitMusicClip (673); reloadMusicEngine (841).

## 4. Shared refs/helpers (also used elsewhere; pass in, do not move)
dragRef (232): music block drag (2523-2583), fade drag, lanes capture (3219-3343), wheel/pan guards (2332,2781,2834,3112). musicLaneRef (196): fade down (1484ff) and lane ref JSX. setTrimPreview/trimPreview (99): musicTrimNow (2381), draw deps (2434), block-drag flush (3244), double-click (2762). setDragOffset (85) and setSnapping (90): fade and block drags. offsetBounds (612): clampMusicOffset (613). fullMusicSeconds (609), pxPerSec (2303), durationSec (610), commitMusicClip (673), reloadMusicEngine (841): many callers. trimDragSnapshotRef (339): only the four trim handlers above (grep: 2615,2635,2702,2706,2741,2745).

## 5. Tests naming/slicing these functions
tests/mixerTrimHandlesSource.test.mjs: slices onTrimHandleMove->Up and Up->DoubleClick; snapshot-ref, capture, pxPerSec assertions.
tests/mixerDragKindGuardSource.test.mjs: slices Down->Move and Cancel->DoubleClick (kind 'trim', lane width, cancel resets).
tests/mixerLayoutWiringSource.test.mjs:51: slices Move->Up (offsetMin:0 x2, bounds.max x2; panel offsetBounds().min/max x1 each in Up).
tests/mixerFadeKeepSource.test.mjs:44: slices Up->Cancel (no fade writes, exact commitMusicClip line).
tests/mixerSnapWiringSource.test.mjs: slices Down->Move, Move->Up, Up->Cancel (ctrlKey, snap targets, setSnapping(false)).
tests/mixerHistorySource.test.mjs: slices Move->next `const on` (no push/commitMusicClip).
tests/mixerViewWiringSource.test.mjs:36: slices Move->Up (no getBoundingClientRect), asserts getMusicLanePxPerSec absent.
tests/mixDrag.test.mjs covers only the pure mixDrag.js trimDragLeft/Right maths (unchanged).

## Move list
Movers, whole body serves only the music trim drag:
- onTrimHandleDown (2600)
- onTrimHandleMove (2634)
- onTrimHandleUp (2701)
- onTrimHandleCancel (2740)

Not movers: onTrimHandleDoubleClick (2753) — batch rules say double-click reset stays. No trim branch was found inside a shared handler: the block/fade/pan handlers have their own kinds, and dragRef kind 'trim' is only checked inside the four movers. The JSX wiring at 3966-3981 stays unchanged and keeps calling the same names.
