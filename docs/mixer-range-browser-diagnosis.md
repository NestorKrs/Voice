# Mixer range and browser diagnosis (batch 20261209-2, task 1)

## Step 0
ls src/mixTimeline.js src/mixEdgeCrop.js -> both exist, exit 0.
grep -n "mixSamples" src/MixerPanel.jsx -> hit at 1105 (const mixSamples = Math.round(mixSec * voiceInfo.rate)), exit 0.
grep -n "midPanRef|edgeCropMove" src/MixerPanel.jsx -> hits at 21, 99, 657+ and 1718+, exit 0.
grep -rn "mixRange|mixBrowse|MixerBrowser" src tests -> no hits, exit 1 (absent as required).

## Baseline
npm test (unfiltered, once): tests 1766, pass 1766, fail 0. Failing names: none.

## R1 Transport
controlRef handle (toggle/stop/seekTo/home/undo/redo): src/MixerPanel.jsx:1051-1079; seekTo calls engine.seek then setPosition/sendTransport(true) at :1053-1064.
Position RAF loop: src/MixerPanel.jsx:1019-1036 (playing only; setPosition(engine.getPosition()) at :1027-1031, cancelAnimationFrame cleanup).
Play/pause: onPlayPause src/MixerPanel.jsx:1942-1957 (engine.pause / engine.play); stop :1959-1971.
Engine ended callback: registered src/MixerPanel.jsx:928-931 (setPlaying(false), setPosition(getPosition)); voice source onended src/mixEngine.js:225-234 (stops music/sfx, status idle, position=durationSec, calls onEnd).
Seeking while playing reschedules all sources: src/mixEngine.js:300-310 seek() -> startVoice(at), scheduleMusic(at), scheduleSfx(at); paused/idle seek only sets position.
Bottom bar seek/time: sendTransport src/MixerPanel.jsx:1040-1048 (onTransport {position,total,playing}, 250 ms throttle); time display src/MixerPanel.jsx:2025 (.clip-time position / voice total).
Answer: loop check belongs in the existing RAF tick (:1024-1032) after getPosition: if loopTarget returns a start, call engine.seek(start) there (engine keeps playing, sources reschedule); no second timer needed. Engine-end loop (no range) belongs in the onEnd callback (:928) or the same tick guard. UNPROVEN: audible gap at loop point.

## R2 Ruler
Ruler element: src/MixerPanel.jsx:2030 (<div className="mixer-ruler" onClick={seekAt} onPointerDown={onPanDown} ... onDoubleClick={showFullView}>), canvas :2031, playhead handle :2032; playhead line in lanes wrap :2029.
Pan handlers: onPanDown src/MixerPanel.jsx:1666-1680 (pointer capture, snapshot view), onPanMove :1682-1690 (4 px threshold at :1686, panByPixels), onPanUp :1692-1705 (moved -> suppressSeekRef), onPanCancel :1707-1715.
Click-to-seek: seekAt src/MixerPanel.jsx:1920-1940 (timeline rect, xToSec at :1932, engine.seek); ruler itself has no scrub handler (pan down/up only). UNPROVEN: ruler scrub does not exist today.
Units: view values are SAMPLES (mixSamples src/MixerPanel.jsx:1105; clipView helpers src/clipView.js:7-59 take sample totals). Seconds conversion: viewSec() src/MixerPanel.jsx:1124-1129 (startSec=view.start/rate), secToX :1134-1137 and xToSec :1138-1141 operate in sec via viewSec; sample conversion at :1154 (Math.round(xToSec(...) * voiceInfo.rate)) and :1170.
Answer: range band and two handles are absolute children drawn inside .mixer-ruler (position:relative, height 20px, src/App.css:325), positioned with secToX (seconds in, converts internally); never pass seconds to fullView/zoomAt/panByPixels.

## R3 Toolbar, clip loop button, keys
Mixer toolbar row: src/MixerPanel.jsx:2282-2301 (<div className="mixer-mix-row"> Undo :2283-2290, Redo :2291-2298, Zoom out :2299, Zoom in :2300); all className="icon-btn" with inline svg viewBox="0 0 24 24".
Clip editor Loop button markup (copy source): src/ClipEditor.jsx:1268-1276, className 'icon-btn' + (loopOn ? ' active' : ''), aria-pressed, svg path d="M17 1l4 4-4 4" at :1276 (same d already used by the Mixer music Loop button src/MixerPanel.jsx:2274).
Mixer keydown listener: src/MixerPanel.jsx:847-864 (window keydown; early return on ctrl/meta/alt at :849, repeat/isComposing :850, Delete/Backspace only at :851).
Typing guard: src/MixerPanel.jsx:852-857 (INPUT/TEXTAREA/SELECT/isContentEditable and .slash-menu return).
Answer: I/O/X are unused in MixerPanel (grep no hits); Alt+X needs a branch before the altKey early-return at :849, I/O inside the same guarded listener. UNPROVEN: none.

## R4 Download mix
Handler: src/MixerPanel.jsx:244-291. Guards :246-251; format/mime :252-253; musicBase :254; fileName = uniqueNames([musicBase])[0] + '-mix.' + format at :255; seconds = voice.samples.length / voiceInfo.rate at :256.
Save call before first await: const saved = saveFile(fileName, mime, async () => {...}) at :257, first await inside callback at :259 (setTimeout 0); setExporting(true) at :279 after the call.
Render: renderMix({voice, music: getMixMusic(), rate, params, sfx?, totalSec: mixSec}) at :268-270; encode wav/mp3 :271-272; catch shows msg :273-277.
Success log: logEvent('Mixer export saved: ' + format + ', ' + seconds.toFixed(1) + ' s') at :282; cancel/false handled by helper comments :283-284; catch :285-290.
Titles: 'Download the mix as WAV' / 'Download the mix as MP3' at src/MixerPanel.jsx:2018 (enabled), disabled reason from mixExportDisabledReason :240-242.
Answer: slice rendered.left/right with sliceRange after renderMix (:270) and before encode (:271), inside the same saveFile callback; seconds for the log becomes sliced length/rate; suffix from rangeSuffix(range) appended to fileName at :255. UNPROVEN: saved file content.

## R5 Folder access and drops
grep -rn "showDirectoryPicker|FileSystemDirectoryHandle|webkitdirectory" src tests -> no hits, exit 1.
Panel-level drop: onDrop src/MixerPanel.jsx:511-525 (isFileDrag :485 checks dataTransfer.types includes 'Files'; files = event.dataTransfer.files :516; >1 warns 'Drop one music file at a time.' :518; one file -> applyMusicFile(files[0]) :524).
Lane-level drop: onSfxDrop src/MixerPanel.jsx:835-843 (applyEffectFiles(event.dataTransfer.files) :842); dragenter src/MixerPanel.jsx:820-825 via isFileDrag.
applyMusicFile signature: async (file) src/MixerPanel.jsx:395 (uses file.arrayBuffer() :418, file.name/size via musicFileRejection :404).
applyEffectFiles signature: async (files) src/MixerPanel.jsx:530 (Array.from(files) :531, loadSfxFile per file :553).
Answer: a dropped in-app File from handle.getFile() satisfies both signatures directly (name/size/arrayBuffer); drop handlers must check the custom type before reading dataTransfer.files. UNPROVEN: folder access and drag behaviour live.

## R6 Layout
Mixer panel outer: src/MixerPanel.jsx:2011 (<div className="mixer-panel" ref={rootRef} ...drop handlers>); CSS src/App.css:321 (display:flex; flex-direction:column; gap:12px; overflow-y:auto).
Children: head portal :2012-2021, hidden inputs :2022-2023, .clip-time-row :2024-2026, .mixer-timeline :2027 > .mixer-lanes-wrap :2028 (ruler :2030, .mixer-lanes :2034 with voice/sfx/music tracks), .mixer-mix-row :2282, .mixer-message :2302.
Full-width rule while Mixer open: src/App.css:317-320 (.columns:has(.reader-panel.mixer-open) grid 1fr, text panel/handle hidden, reader panel full width).
Geometry sources: timelineRef/lanesWrapRef rects (grep getBoundingClientRect at :1150, :1725, :1929); ResizeObserver on timelineRef src/MixerPanel.jsx:896-902 sets redraw which is in the draw deps :1310 and :1352.
Answer: a collapsible 260 px left column fits as a flex row wrapping only .mixer-timeline (browser aside + timeline), keeping .mixer-panel column flow and all lanes-wrap measurement intact; opening changes pixel width only, view stays samples, ResizeObserver/redraw repaints. UNPROVEN: live layout.

## R7 Effects lane (hint)
Lane element: src/MixerPanel.jsx:2058 (<div ref={sfxLaneRef} className="mixer-lane mixer-sfx-lane ..." onDragEnter/onDrop/onClick>), click opens picker: onClick={() => { setSfxSelectedId(null); openSfxPicker(); }} same line.
Lane CSS: src/App.css:367 (.mixer-sfx-lane display:flex; flex-direction:column; overflow:hidden) and .mixer-lane src/App.css:337 (position:relative; height:140px; overflow:hidden).
Children: .mixer-sfx-content src/MixerPanel.jsx:2059 (CSS src/App.css:368 position:relative; width:100%), blocks :2074, conditional empty hint :2105, divider :2106 (CSS src/App.css:373 pointer-events:none).
z-index in the family: fade svg src/App.css:358 z:3, playhead src/App.css:379 z:4, fade handle src/App.css:352 z:6 (label :355 z:7); blocks/divider/trim handles have no z-index (pointer-events:auto on trim handles src/App.css:346-349 region, no blocking child except handles themselves).
Static box: .mixer-sfx-content does not move/transform on pan or zoom (blocks move by left% from clipLayout via sfxBlockFor src/MixerPanel.jsx:1996-2004); the lane box .mixer-sfx-lane likewise. The hint must be a direct child of .mixer-sfx-content (position:relative) to fill the lane exactly.
Answer: hint as direct child of .mixer-sfx-content with z-index 5 (above blocks/divider/svg, below fade handles z:6) UNPROVEN: live overlap with the conditional empty hint at :2105 when zero clips (both centred).

## Proposal
1. mixRange.js and mixBrowse.js pure helpers in seconds (range) / entries (browse), imports reused from mixLoad, no DOM.
2. SFX hint: one always-visible teal caps line inside .mixer-sfx-content, pointer-events none, z-index 5.
3. Range state (session only) in MixerPanel: I/O/Alt+X in the existing guarded listener, Shift+drag and two handles on the ruler via secToX/xToSec, tint via var(--accent-fill), Loop button copied from ClipEditor with loopTarget/startPosition in the existing RAF tick and onEnd.
4. Download: render whole mix, sliceRange only when range set, rangeSuffix in file name, same save-before-await order.
5. Folder panel: new MixerBrowser.jsx (read-only handle tree, custom drag type), a 260px column wrapping only .mixer-timeline, drops check custom type before dataTransfer.files and reuse applyMusicFile/applyEffectFiles.
6. No new dependency, no speech request, no forbidden file edited; with no range and panel closed behaviour identical.

## Stop conditions
Halt if: mixTimeline/mixEdgeCrop missing; mixSamples/pan refs absent; any baseline test fails that passed here; a task needs edits in a forbidden file; Task 3 exceeds 40 JSX / 25 CSS added lines; Task 4 exceeds 300 added JSX lines; Task 5 exceeds 120 added MixerPanel lines or needs a ResizeObserver that does not exist (it does, :896-902); any new test failure beyond retargeted ones; any .jsx/.css brace imbalance found in the 6-context-line re-read.
