# Mixer playhead drag map

Read-only, 2026-12-13, MixerPanel.jsx 4267 lines; no file changed, no tests run.
## 1. Grep hits (raw, grep -n "playhead\|onPointerDown\|onPointerMove\|onPointerUp\|onPointerCancel\|setPointerCapture\|requestAnimationFrame" src/MixerPanel.jsx, drag region)

```
2863:  // Dragging near the playhead scrubs instead of panning. The ruler is 20px
2869:  // The lane box is the box the playhead layer draws in: it starts after the
2878:  const playheadTimeAt = (clientX, rect = laneBox()) => {
2895:  // Paint the playhead and the time readout straight to the DOM during a drag.
2896:  // A setPosition per pointermove re-renders the whole Mixer and the playhead
2900:    if (playheadRef.current) playheadRef.current.style.left = left;
2901:    if (playheadHandleRef.current) playheadHandleRef.current.style.left = left;
2913:    if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
2914:    playheadDragRef.current = {
2927:    const drag = playheadDragRef.current;
2931:    drag.raf = requestAnimationFrame(() => {
2936:      const at = playheadTimeAt(drag.pendingX, rect);
2938:      paintPlayhead(at);
2951:    const drag = playheadDragRef.current;
2953:    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
2955:    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
2957:    const at = playheadTimeAt(event.clientX, rect);
2974:    const drag = playheadDragRef.current;
2976:    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
2978:    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
2980:    const at = playheadTimeAt(event.clientX, rect);
2995:  const onRulerDown = (event) => {
2996:    if (playheadDragRef.current && playheadDragRef.current.settled) playheadDragRef.current = null;
3003:        onPlayheadPointerDown(event);
3014:  const onRulerMove = (event) => {
3015:    const drag = playheadDragRef.current;
3017:      onPlayheadPointerMove(event);
3027:  const onRulerUp = (event) => {
3028:    const drag = playheadDragRef.current;
3030:      onPlayheadPointerUp(event);
3040:  const onRulerCancel = (event) => {
3041:    const drag = playheadDragRef.current;
3043:      onPlayheadPointerCancel(event);
```

## 2. Functions that serve the drag (all plain consts; none useCallback/useMemo, none inside an effect)

| line | declaration | form |
|---|---|---|
| 2871 | `const laneBox = () =>` | plain const, shared |
| 2878 | `const playheadTimeAt = (clientX, rect = laneBox()) =>` | plain const |
| 2883 | `const seekEngineAt = (at, commit) =>` | plain const |
| 2898 | `const paintPlayhead = (at) =>` | plain const, shared with the playback loop |
| 2908 | `const onPlayheadPointerDown = (event, fromLane = false) =>` | plain const |
| 2926 | `const onPlayheadPointerMove = (event) =>` | plain const |
| 2950 | `const onPlayheadPointerUp = (event) =>` | plain const |
| 2973 | `const onPlayheadPointerCancel = (event) =>` | plain const |
| 2995 | `const onRulerDown = (event) =>` | plain const, shared ruler dispatch |
| 3014 | `const onRulerMove = (event) =>` | plain const, shared ruler dispatch |
| 3027 | `const onRulerUp = (event) =>` | plain const, shared ruler dispatch |
| 3040 | `const onRulerCancel = (event) =>` | plain const, shared ruler dispatch |
## 3. Identifiers read, written or called
playheadTimeAt (2878): laneBox (local helper, 2871); timeFromX (import, mixerTime.js); viewSec (local helper, 2284).
seekEngineAt (2883): engineRef (ref, 216); setPosition (state setter, 108); showStatus (local helper, 583); logEvent (prop, signature line 61).
onPlayheadPointerDown (2908): voiceInfo (state, 95); mixSec (derived, read at 2124); engineRef (ref, 216); playing (state, 103); playheadDragRef (ref, 233).
onPlayheadPointerMove (2926): playheadDragRef (ref, 233); voiceInfo (state, 95); requestAnimationFrame (global); PLAYHEAD_MOVE_PX (local const, 2867); playheadTimeAt (2878); paintPlayhead (2898); engineRef (216); setPlaying (state setter, 104); showStatus (583).
onPlayheadPointerUp (2950): playheadDragRef (233); cancelAnimationFrame (global); timelineRef (ref, 193); playheadTimeAt (2878); PLAYHEAD_MOVE_PX (2867); paintPlayhead (2898); engineRef (216); setPosition (108); setPlaying (104); showStatus (583); logEvent (61); suppressNextClick (local helper, 393).
onPlayheadPointerCancel (2973): playheadDragRef (233); cancelAnimationFrame (global); timelineRef (193); playheadTimeAt (2878); PLAYHEAD_MOVE_PX (2867); paintPlayhead (2898); engineRef (216); setPosition (108); setPlaying (104); showStatus (583).
Shared, not movers: laneBox (2871) also at 2755 (onPanDown), 2822 (onRangeDragMove), 3067 (onRangeHandleDown), 3429 (seekAt); paintPlayhead (2898) also at 2025/2034 in the playback loop; playheadDragRef (233) also at 2016, 2347, 2996, 3176, 3180, 3191, 3203, 3218, 3419-3420; the ruler handlers also read rangeDragRef (~224) and call onRangeDragMove/Up/Cancel (2836-2861) and onPanMove/Up/Cancel (2793-2830); the lanes capture clears the ref after a release (3206-3207, 3221-3222) and calls onPlayheadPointerDown/Move/Up/Cancel.

## 4. Tests that name these functions or slice their bodies
tests/mixerPlayheadDragSource.test.mjs (71 lines): slices `const onRulerDown`->`const onRulerMove`, `const onRulerMove`->`const onRulerUp`, `const onRulerUp`->`const onRulerCancel`, `const onPlayheadPointerMove`->`const onPlayheadPointerUp`, `const paintPlayhead`->`const onPlayheadPointerDown`; asserts the playhead branch wins over range and pan, that move paints directly with no setPosition, and that paintPlayhead gets one argument.
tests/mixerFrameCoalescingSource.test.mjs:15-16 slices the playback loop `// Playhead and readout follow getPosition` -> `// The bottom bar reads the Mixer position` and asserts `paintPlayhead(at)` is in it.
tests/mixerSubtitleScrub.test.mjs:60 asserts the literal `const laneBox = () =>` exists in MixerPanel.jsx. No other test names onPlayheadPointer*, playheadTimeAt, seekEngineAt or paintPlayhead; mixerFadeDragSource.test.mjs slices only the fade handlers.

## Move list
Movers, whole body serves only the playhead drag:
- seekEngineAt (2883)
- onPlayheadPointerDown (2908)
- onPlayheadPointerMove (2926)
- onPlayheadPointerUp (2950)
- onPlayheadPointerCancel (2973)

Not movers, reported: laneBox (2871, shared by pan/range/seekAt), paintPlayhead (2898, also called by the playback loop at 2025/2034), and onRulerDown/Move/Up/Cancel (2995-3047, each a shared ruler dispatch with a playhead branch). playheadTimeAt (2878) is a mover too: its only calls are at 2936/2957/2980, so its whole body serves the drag even though its default argument is laneBox.