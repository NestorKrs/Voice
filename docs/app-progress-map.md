# App progress map (batch 20261213-12, Task 1, read-only)

Nothing changed. Line numbers are src/App.jsx at 0.2.305-beta and drift; find code with grep.

## A) Idle resets in src/App.jsx

`grep -n "state: 'idle'"` gives the useState initializer at 437 plus five reset statements. The initializer is not a reset copy. Every reset statement is exactly:

    setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] });

| # | Handler (declaration line) | Statement line | Statement before | Statement after |
| --- | --- | --- | --- | --- |
| 1 | handleProviderChange (705) | 721 | `cancelScheduler();` (720) | `if (playerEngineRef.current) playerEngineRef.current.stop();` (722) |
| 2 | handleSaveSettings (1154), in the else branch | 1167 | `cancelScheduler();` (1166) | `setPauseNotes({});` (1168) |
| 3 | handleDropFile (1262), inside reader.onload | 1277 | `lastPlayheadRef.current = null;` (1276) | `setJobError('');` (1278) |
| 4 | useEffect on [provider.id, settings.voice, settings.chunkSize] (1520) | 1527 | `cancelScheduler();` (1526) | `}, [provider.id, settings.voice, settings.chunkSize]);` (1528, last statement) |
| 5 | resetForNewText (2290) | 2300 | `}` closing the scheduler-clear if (2299) | `setJobError('');` (2301) |

Verdict: all five copies are byte-identical as statement text. Only the leading indentation differs (6, 8, 6, 4, 4 spaces, following each block's nesting). The object literal is field-for-field identical: state 'idle', resetAt null, playhead 0, chunks [].

## B) Progress: engine to App

1. One channel only. src/playerEngine.js:48-51 `emitChange()` calls `onChange(getState2())`; getState2 (37-47) builds one snapshot {total, index, status, rate, volume, buffering, position, duration} reading `audio.currentTime`/`audio.duration` live. App creates the engine once in a useEffect (1497-1516) with `onChange: (next) => setPlayerState(next)` (1507). App stores the whole snapshot in `const [playerState, setPlayerState] = useState(...)` (469). There is no separate position channel and no error field in the snapshot.
2. position/duration readers in App.jsx:
   - Handler (NOT display): seekNudgeRef.current (1062-1068): `if (!playerState.duration) return;`, `const from = playerState.position;`, `const next = nudgeTarget(from, playerState.duration, delta);`
   - Derived display state: seekPosition/seekDuration/seekDisabled (2515-2517), read by the seek bar JSX (2825-2827): `--val` ratio, input value/max, disabled, and the elapsed bubble `formatClock(seekPosition)`. This is the only time label in App; there is no remaining-time label.
   - Display: chunk row progress (2764): `playerState.duration ? playerState.position / playerState.duration * 100 : 0`, only for the active row with status 'playing'.
3. Other fields. index (boundary: ENDED/NEXT/PREV/JUMP/load): 823, 902-903, 1539, 1557, 1559, 1575, 2481, 2694, 2760 via activeRowIndex (playerCore.js:117), 2802, 2822, 2824. status (boundary: play/pause/stop/ended/error): 961, 1006-1007, 1062, 1555-1556, 1573-1576, 2285, 2480, 2513, 2588-2589, 2798. total (boundary: setTotal): 1007, 1518, 1555, 1573, 2480, 2514, 2822, 2824, 2832. rate (user slider only): 2494, 2795, 2831-2833. volume (user slider only): 2550-2552, 2751, 2795. buffering (load boundaries, playerEngine.js:96/111/120/167/176/191/202): no App reader besides the state declaration. duration also changes when a loaded chunk's metadata first becomes known, with no other field changing.
4. Effects depending on playerState fields: [playerState.index, schedState.state] (1550, sends playhead to scheduler); [playerState.status, playerState.total, playerState.index, editorOpen, text, chunks] (1570, caret restore after stop); [settings.highlightMode, playerState.total, playerState.index, playerState.status] (1576, chunk map). None depends on position or duration.
5. Module-level components: FontWeightControl (104), LeadingControl (121), TextToggle (138), TextReadView (203), ShortcutsPanel (307), all plain functions, none memo. ChunkRow is module-level memo in src/chunkRow.jsx:6, fed primitives by App (2767). The seek bar, time bubble, volume and speed sliders are inline JSX in App (2825-2833, volumeControl at 2550).
6. Frequency: timeupdate listener (playerEngine.js:61) -> onTimeUpdate (74-82) throttles to one emitChange per 250 ms while the active audio plays, so about 4 reports a second during a chunk, each carrying a new position. Seek (314-320) also emits immediately.

## C) Tests naming these in a slice

- chunkRowSource.test.mjs:34 pins `playerState.position / playerState.duration * 100` and the active-row progress shape; also pins the ChunkRow import/render.
- mixerBarControlSource.test.mjs:76 pins `(mixerOpen || editorOpen) ? panelTransport.position : playerState.position` for the seek slider.
- projectsUiSource.test.mjs:313 pins `nudgeTarget(from, playerState.duration, delta)` in the seekNudgeRef slice; :164 pins the idle literal inside resetForNewText.
- clipEditorSource.test.mjs:326 pins `speed={playerState.rate}`; editorMixerSwitchSource.test.mjs:54-55 and headerSwitchFrontPageSource.test.mjs:41 pin playerState.status in the Mixer button; mixerSliderMarkupSource.test.mjs:24 pins that MixerPanel has no Seek slider; clipEditorSource.test.mjs:483 pins the .slider-seek CSS.
- seekNudge.test.mjs tests the pure nudgeTarget only (no App slice).

## Proposal

- Idle helper: `resetSchedToIdle`, component-level const, 2-space indent, directly above `const handleProviderChange` (705). Signature: `const resetSchedToIdle = () => { setSchedState({ state: 'idle', resetAt: null, playhead: 0, chunks: [] }); };` (no args, no hooks). It must sit there, not above panelClass (2438): panelClass is below every call site and a const helper there would be in the temporal dead zone at call time.
- Progress without App re-rendering: one store from createProgressStore() held in a ref; App's engine onChange writes {position, duration} to the store every report and calls setPlayerState only when a field other than position changed (total, index, status, rate, volume, buffering) or duration changed. Display-only readers that can subscribe: the seek bar and its elapsed bubble (2825-2827) and the active chunk row's progress (2764). The inactive rows need no position (their progress is the constant 0 or 100).
- NOT display-only: the seekNudgeRef handler (1063-1068) reads position and duration to compute the arrow-key seek target. It must read the store snapshot instead of playerState, or it would seek from a stale position once position-only reports stop updating state. No effect reads position or duration (B.4), so no effect needs the store.
