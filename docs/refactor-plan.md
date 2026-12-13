# Speed and structure plan (read-only) - 2026-12-13

Audited: 0.2.293-beta (package.json). This is the only new file; no code, test or config changed, no version bump. Patch: NOT RUN (read-only).

Evidence is from grep/read of the current tree. UNPROVEN = cannot be measured here (no build, no browser, no React DOM); the owner's vship build and a browser run are the real checks.

## S1 - state updated per animation frame or timer tick

| # | What | Component / state | Rate | Re-render scope | Evidence |
|---|---|---|---|---|---|
| 1 | Word/sentence highlight while reading | TextReadView hlRange (App.jsx:203) | rAF, throttled 50 ms (App.jsx:217), equality-guarded setHlRange (:232) | TextReadView only (a reader child), not App | App.jsx:179-181 comment, :217, :232, weights memo :206 |
| 2 | Mixer playhead while playing | MixerPanel position (MixerPanel.jsx:107) | rAF loop (:2005-2040), setPosition(at) only when the value changes (:2020) | MixerPanel (4306 lines) plus MixerVideo (position prop) every frame; App's bar gets position at 250 ms via sendTransport (:2045-2062) through onTransportRef | :2005-2040, :2045-2062 |
| 3 | Mixer zoom follow while playing | MixerPanel mixView (:2219) | rAF loop (:2312-2330), setMixView when ensureVisible changes | MixerPanel plus all lane canvases (mixView is a canvas-effect dep, :2461) | :2312-2330, :2461 |
| 4 | Mixer wheel zoom | MixerPanel mixView | Native wheel listener (:2295-2305) calls setMixView per wheel event, no rAF | MixerPanel plus canvases per event; wheel events can exceed 60/s on a trackpad | :2295-2305, :2461 |
| 5 | ClipEditor playhead | ClipEditor playPos (:55) plus view (:52) | rAF loop (:597-604), throttled 50 ms, equality-guarded setPlayPos, setView when ensureVisible changes | ClipEditor (1658 lines) plus the waveform canvas (deps end :591) | :591, :597-604 |
| 6 | ClipEditor scrub / marker / fade drag | ClipEditor playPos plus view | setPlayPos per pointermove (:775, :900); the canvas effect redraws per event | ClipEditor plus canvas per event, no rAF | :591, :775, :900 |
| 7 | App player position/state | App playerState (:452) | Engine onChange (App.jsx:1493); the engine reads the audio element's timeupdate, about 4/s (App.jsx:179-181) | The whole App (3051 lines), about 4/s; playerState appears on 48 lines (grep -c) | :1493, :179-181 |
| 8 | Mixer music drag | MixerPanel dragOffset (:84) | setDragOffset per pointermove (:3393) from onMusicPointerMove (:3355) | MixerPanel plus lane/ruler canvas per event (:2461), no rAF | :84, :2461, :3355, :3393 |
| 9 | Mixer playhead drag | paintPlayhead writes refs and textContent (:2957-2965), rAF coalescing (:2990) | Per animation frame, no setState | No React re-render per frame (good counter-example) | :2957-2965, :2990 |
| 10 | File drag ghost | App dragId | setDragId in a setTimeout 0 (:1626) | One render per drag start, not per move | :1626 |

## S2 - work during render and canvas redraws

Already memoized (keep the deps if anything moves):
- chunks = chunkText(text, chunkSize) on [text, settings.chunkSize] (App.jsx:1303; pinned by perfMemoSource.test.mjs).
- stats = computeStats(...) on [text, settings.chunkSize, usedToday, settings.dailyLimit] (App.jsx:602; same test).
- matches = findMatches(text, findQuery) on [text, findQuery] (App.jsx:1304).
- charWeights(chunk) on [chunk] in TextReadView (App.jsx:206).
- ClipEditor: peaks = buildPeaks(audio.samples) on [audio] (:84); spokenTexts (:111), textMapper (:116), clipTexts (:125), clipTextList (:129).
- MixerPanel: blockBlocks on its deps (:3803).

Not memoized, recomputed every render (cheap, but paid by every frame render in rows 2/3/5):
- mixSec (MixerPanel.jsx:2111) and mixSamples (:2119) from lane ends; musicEndSec (:2099) and sfxEndsSec (:2102) map over sfxClips. These are O(lanes), not O(text), so the gain is small; the real cost is the re-render they ride on.

Canvas redraws and their triggers:
- ClipEditor waveform, effect :391-591, deps end :591 [audio, peaks, total, width, message, view, playPos, cuts, selectedMarker, hoverSample, sliceMode, dragPreview, shiftDown, fades]. Redraws: 50 ms playPos while playing, every view change (pan/zoom), every cut/fade/marker/hover/slice/drag-preview change, and width/message changes. peaksForRange runs inside the draw, not during render.
- MixerPanel voice/music/ruler canvases, effect ending :2461, deps [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView, browserOpen]. Redraws all three on mixView (per frame while playing/zooming), on dragOffset (music drag), and on the redraw counter (layout changes).
- MixerPanel SFX canvases, effect ending :2503, deps [sfxClips, voiceInfo, mixView, mixSamples, redraw, browserOpen]. One canvas per SFX clip; a mixView change redraws every SFX canvas.

## S3 - lazy loading

- App statically imports ClipEditor, LibraryPanel and MixerPanel (App.jsx:35-37); MixerPanel imports MixerVideo statically (:28).
- Owner build input (docs/audit-input.txt:1559-1563): main chunk 602.34 kB (179.35 kB gzip), lamejs 162.73 kB separate dynamic chunk; mp3Encoder.js:19 and :45 dynamically import @breezystack/lamejs.
- Candidates: React.lazy plus Suspense for MixerPanel and ClipEditor (both default exports), optionally LibraryPanel/MixerBrowser. Expected saving: the initial chunk no longer parses/execs those modules, so the reader's first load drops by their size; the exact split is unproven (no build here). lamejs is already out of the initial chunk.
- Measure: npm run build before/after, comparing main chunk size, gzip size and chunk count; then in the browser, the Network timing for the main JS and the switch-to-view time. Risk: a Suspense fallback appears on first switch unless preloaded (hover/focus preload, or keep one static import); the app is local, so the cost is parse/exec, not network.

## S4 - responsibilities and clean cut lines

App.jsx (3051): text pipeline (text, chunks, stats, find), player engine plus scheduler, mixer session/pushed clips, clip editor audio, settings/API key/projects/library, transport wiring, header/layout and all handlers. Refs: playerEngineRef (:454), schedulerRef (:458), mapRef (:462), lastPlayheadRef/lastRunChunksRef (:460-461), mixerSessionRef (:474), editorActionsRef (:490), mixerCtlRef (:473). Cut lines: the reader panel (TextReadView, chunk list, find) is one coherent block; extracting it is the last step because 53 test files read App.jsx.

MixerPanel.jsx (4306): mixer engine (voice/music/SFX/video), timeline state (mixView :2219, position :107, playing :103, dragOffset :84, redraw :101), gestures (playhead drag, pan, box select, trim/fade, music offset), canvas drawing, history/undo-redo, saved mixes/load, the video rail. Refs: engineRef (:216), voiceRef (:182), musicRef (:184), sfxBuffersRef (:176), dragRef/panRef/playheadDragRef, controlRef/onTransportRef, canvas refs (:190-194). Cut lines: the canvas drawing effects (:2461, :2503) are pure drawing; the gesture handlers (:2990, :3355) are the second candidate.

ClipEditor.jsx (1658): audio decode, cuts/fades/markers, transport imperative handle, waveform canvas (:391-591), clip list, exports, marker persistence. Refs: playerRef (:41), viewRef (:31), canvasRef (:29), transportRef, clipRangeRef (:40), namesRef/fadesRef (:36-37). Cut lines: the waveform drawing effect (:391-591) is pure drawing; the transport handle is already imperative.

Shared: playerState is the widest object in App; a progress-only child (position/total/status) fed by a subscription to the engine would cut the App re-render in row 7 without moving the engine.

## S5 - source-text tests that would break on a move

- 53 test files read App.jsx, 95 read MixerPanel.jsx, 19 read ClipEditor.jsx (grep -l counts). A move that removes a declaration or string those files name breaks them; a move that keeps the old name (re-export or alias) and changes only internals passes.
- Pinned examples: perfMemoSource.test.mjs pins the chunks/stats useMemo in App.jsx; mixerCrashBoundary.test.mjs pins the Mixer boundary in App.jsx and MixerErrorBoundary.jsx; resetPathsSource.test.mjs and staleNotesSource.test.mjs slice handler bodies by name (handleLoadFile, handleDropFile, resetForNewText, handleClearKey), so moving a handler breaks the slice; dropResetAndClearKeySource.test.mjs (this batch) slices handleDropFile and handleClearKey.
- Which can become behaviour tests of a pure module: the mixer math (mixTrim/mixArrange/mixSfxPlan/mixRange/mixSnap), clip cuts/fades (clipCuts/clipFades), peaks (waveformPeaks) and video sizing (videoSizing) already have behaviour tests; moving their logic out of the components and keeping the components thin would let those source tests shrink to wiring checks.

## PLAN

Speed tasks first, ranked by expected gain (the owner measures each):

1. Stop re-rendering App about 4/s while playing (S1 row 7). Move the progress consumers to a child subscribed to the engine (useSyncExternalStore or a small subscription), keeping playerState for the transport handlers. Measure: App render count while playing a 60 s file (React DevTools "Highlight updates" or a temporary render counter), plus the same long-task count before/after. Risk: medium; the engine is a ref and the subscription must be idempotent.
2. Cut MixerPanel's per-frame re-render (rows 2/3/8). Keep position/mixView in refs for the canvas and video sync, and push a throttled value (250 ms, the pattern sendTransport already uses) to the bar. Measure: MixerPanel render count while playing and during a zoom; confirm the video still syncs (it may need a ref-fed effect, since MixerVideo follows positionSec). Risk: medium; the video sync must not be starved.
3. rAF-coalesce wheel zoom and the music drag (rows 4/8), using the playhead drag pattern already in MixerPanel (:2990). Measure: pointermove/wheel event rate versus renders during one drag/zoom. Risk: low.
4. Lazy-load MixerPanel and ClipEditor (S3). Measure: build chunk sizes before/after and the switch-to-view time in the browser. Risk: medium (bundle graph, fallback/preload).

Extractions, one per task, safest first, moves without behaviour change:

E1. MixerPanel canvas drawing into pure helpers (drawVoiceLane/drawMusicLane/drawRuler/drawSfx) in a new module; the effects keep calling them. Tests: a new pure test with a fake ctx recording calls; existing mixer* source tests stay green if the JSX/effects stay put. Risk: low.
E2. ClipEditor waveform drawing into a pure drawWaveform helper, same shape. Risk: low.
E3. MixerPanel gesture hook (playhead drag first, then trim/fade), refs plus params for the state the handlers read. Tests: the existing mixerPlayheadDragSource/mixerFadeDragSource assertions, plus behaviour tests for pure hit-testing helpers. Risk: medium-high; one family per task.
E4. Extract the reader panel from App (last, after E1-E3). 53 App-reading tests must be retargeted; behaviour tests for chunkText/stats/findMatches already exist as pure modules. Risk: high (biggest file move).

No big-bang rewrite; each extraction keeps the current behaviour and its source tests green or retargets one named test.