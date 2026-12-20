# Editor structure diagnosis — batch 20261220-1, task 1

Read-only. Created before any edit. No npm test run. Current version 0.2.353-beta.

## a) Mixer timeline structure

- Column stack: `src/App.css:416` `.mixer-lanes-block` (flex column, flex 1 1 0, min-height/width 0) > `.mixer-rows-area` > `.mixer-timeline-rows` (`:418`, flex column, gap 16) > `.mixer-chip-row` (`:417`, grid 1fr, margin-bottom 20) > `.clip-time-row` (`:572`, grid `1fr auto 1fr`, align center) holding `<span className="edit-timecode" ref={readoutRef}>` at `src/MixerPanel.jsx:3661`.
- Ruler row: `.mixer-ruler-row` (`:421`, grid `208px minmax(0,1fr)`, gap 0, align start) holds `.mixer-ruler-spacer` (`:422`, width 208px, height `var(--mixer-ruler-height)`) and `.mixer-ruler` (`:432`, height `var(--mixer-ruler-height)`, canvas). `--mixer-ruler-height: 20px` is declared on `.mixer-panel` at `:373`. The header column leaves room with the literal 208px in both the grid and the spacer; there is no variable today.
- Lane rows: `.mixer-track-row` (`:423`, grid `208px minmax(0,1fr)`) > `.mixer-track-head` (`:424`, padding 6, flex column gap 6, overflow hidden, align-self stretch) and `.mixer-lane` (`:451`, position relative, overflow hidden, 1px line, radius 8). The lane canvas is absolute inset 0 (`:485`, `:not(.mixer-lane-video)`). The playhead layer is `.mixer-playhead-layer` (`:426`, left 208px, right 0) and the range area `.mixer-range-area` (`:439`, left 208px, width calc(100% - 208px)).
- VOICE lane head markup: `src/MixerPanel.jsx:3693-3715` — `.mixer-track-row` > `.mixer-track-head` > `span.mixer-track-head-name` "VOICE" (`:3695`), `.mixer-head-row` (`:3696`) with `button.icon-btn.edit-tool` mute (aria-label/title "Mute voice"/"Unmute voice", `:3697-3712`) and `div.pill-slider.mixer-volume` holding `input[type=range]` aria-label "Voice volume" plus `span.slider-bubble`, then `span.mixer-voice-length` title "Voice length" (`:3714`) with `voiceText`. The lane frame is the sibling `.mixer-lane` (`:3698`) with `canvas.mixer-lane-canvas` (`:3699`).
- CSS for the head: `.mixer-track-head-name` (`:427`, 11px/600/0.08em/uppercase/faint), `.mixer-head-row` (`:428`, flex gap 8), `.mixer-head-row .mixer-volume` (`:429`, 140px), `.mixer-voice-length` (`:664`, 12px mono, text-dim, margin-left auto), `.mixer-lane-buttons` (`:430`).
- Video strip: `src/MixerPanel.jsx:3988-4006` — a `.mixer-track-row` for the video with its own head (name/length/loop/replace) and `<VideoAudioLane>` (`:3974-4006`) whose footer is `div.mixer-lane-caption` (name + `formatTime(videoDuration,1)`). The video lane frame is `.mixer-lane-video` (`:549`, flex column) with `.mixer-video-frame` inside the lane component.

## b) Clip editor timeline area

From the timecode down to the tool row, siblings: `.clip-time-row` (`:572`, grid `1fr auto 1fr`, margin 0) > `span.edit-timecode` (painted by ref, not React text); `.edit-ruler` (`:677`, position relative, height 20px, overflow hidden, pointer-events none) with `.edit-tick`/`.edit-tick-line` spans; `.clip-wave` (`:574`, position relative, width 100%, height 140px, 1px line, radius 8, overflow hidden, cursor grab, touch-action none) with `ref={wrapRef}`; inside it `.clip-ruler` (`:669`, absolute left 0 right 0 top 0, height 20px, z-index 2, background rgba(0,0,0,.35)) containing `.clip-playhead-handle`, then `.clip-fadelane` (`:673`, absolute top 20px, height 40px, z-index 2, pointer-events none), `canvas.ref={canvasRef}`, and `.clip-playhead-line` (`:670`, absolute, 2px, `--signal`, z-index 1). Below: `.clip-transport` (`:578`, flex, gap 8, padding 4px 0) with `.transport-side` (`:568`).
- ResizeObserver: `src/ClipEditor.jsx:487-500` observes `wrapRef.current` (the `.clip-wave` element) and sets state `width` from `contentRect.width`.
- Pointer maths: the wheel handler (`:816-830`) and the marker/fade drags (`:867-1045`) call `wrap.getBoundingClientRect()` (the `.clip-wave` box) and pass `box.width` to `xAtSample`; the canvas draw (`:510`) reads the canvas rect only for device pixel size. The origin is the `.clip-wave` left edge; the width is the `.clip-wave` content width.
- A header column beside the ruler and frame leaves the frame's left edge unchanged (it is the second grid column) and shrinks its width by `--lane-head-w`; the ResizeObserver and every `xAtSample` read that width, so the coordinate space adapts and the origin does not move. The `.clip-ruler` inside the frame stays at frame top 0.

## c) Cut markers

- Store: `src/clipMarkerStore.js` — `STORE_KEY = 'voice.clipMarkers.v1'`; `createMarkerStore(storage)` with `load(audioKey, total)` -> `{markers, names, fades}` or null, `save(audioKey, total, rate, markers, names, fades)` writing `{k, total, rate, markers, names, fades}` (markers integer sample positions, rate the audio rate), `remove`, `clear`. `audioKeyFrom(keys)` (`:13`) FNV-1a hashes `keys.join('|') + '-' + keys.length` into `'a' + 8 hex`.
- Clip editor key: `src/App.jsx:1942-1952` (`loadEditor`) builds `keysUsed` from `services.makeKey({text: chunks[i], voice: settings.voice, provider})` for each cached chunk and passes `audioKey={editorAudioKey}` (`:2680`); the ClipEditor loads with `store.load(audioKey, audio.samples.length)` (`:319-336`) and saves on cuts (`:342-366`).
- Mixer scope: `src/MixerPanel.jsx:84` `scope` state (voice source id; 'all'/'ready'/chunk-N or `clip:<id>`), set from `selectedVoice`/`pushedClipsScope`; the voice audio reaches it through the `loadVoice` prop (`loadMixerVoiceEntry`, `App.jsx:2341-2345`) -> `loadMixerVoice` (`:1978-2001`), which returns samples/rate/offsets/indexes, not a key. The Mixer computes its view in the ref `mixView`/mirror `mixViewRef`; `viewSec()` (`:2564-2570`) returns `{startSec, spanSec}` from `mixViewRef.current || fullView(mixSamples)` divided by `voiceInfo.rate`.
- Can App compute the key without ClipEditor internals? Yes: `loadMixerVoice` (:1978-2001) already builds the same `keysUsed` in the same order for the same scope; a read-only copy that only calls `services.makeKey`/`services.cache.get` and returns `audioKeyFrom(keysUsed)` is about 20 lines, no save, no ClipEditor import. Pushed voices (`clip:<id>`) are rendered clips, not chunk audio, so they have no chunk-marker key; the overlay is empty for them.

## d) Switcher and guards

- Segments (`src/App.jsx:2471-2496`): Mixer `onClick` (when closed) closes Studio text, calls `closeClipEditor()` if editorOpen, closes library, `openMixer(true)`, sets text layout closed. Clip editor `onClick` (when closed) opens Studio text, calls `closeMixer()` if mixerOpen, `openClipEditor()`, sets text layout open. Script closes both and opens Studio text.
- Handlers: `closeClipEditor` `App.jsx:1920-1930` (bumps editorLoadId, sets editorOpen false, clipView null, editorAudio null, editorError '', editorLoading false, editorAudioKey null); `openClipEditor` `:1966-1973` (remembers opener, picks the first scope, pauses the player, closes library, sets editorScope/clipView/editorOpen, calls loadEditor(scope)); `openMixer` `:2025-2032` (returns unless force when library/editor open, pauses the player, sets mixerOpen true); `closeMixer` `:2033-2038` (sets mixerOpen false, focuses the opener).
- Guards on the OTHER mode: `startReason` `:502-512` (`editorOpen ? 'Close the clip editor before starting to read.' : mixerOpen ? 'Close the Mixer first.' : ...`) and `canStart` `:499` (`!editorOpen && !mixerOpen`); Tag library button `:2572` disabled with title 'Close the Mixer first.' when mixerOpen; recall `:2078-2080` blocked while editorOpen. The two segment titles themselves have no other-mode guard (the Mixer title only reports playback/no ready, the Clip editor title only mobile/download/no ready).
- Stale state: none found. The openers only setState and call async loaders; the Mixer mounts fresh when opened, and the clip editor's audio/key are cleared by closeClipEditor in the same event before the other opener runs. Escape: the app root `onKeyDown` `:2458` closes shortcuts/library/Mixer (blurring inputs first) but does not close the clip editor; MixerPanel `:1388` only stops Escape propagation in video fullscreen. Effects: ClipEditor marker load `:317-336`, MixerPanel first-scope load `:2090-2100`, and the app's `editorOpen` effect `:1931-1934` closing the editor on provider/voice/text change.

## e) Clip list at narrow widths

Current grid `src/App.css:590`: `auto auto minmax(180px, min(420px, 40%, calc(100% - 465.188px))) minmax(0,1fr) 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-actions-w)` with gap 12, padding 0 8px. `--clip-delete-col: 64px`, `--clip-actions-w: var(--clip-delete-col)`, `--clip-list-pad: 12px` on `.clip-editor` (`:353`). `.clip-select-all` (`:617`) uses `padding-right: var(--clip-actions-w)`. `.clip-list` (`:589`) is flex column, overflow-y auto, padding-right 12, scrollbar-gutter stable.
Harness `tools/clip-list-measure.cjs` at 1024x768 with the Script panel open: list contentRight 976, row right 976 (rowRightDelta 0), row width 596.7, grid `0 28 180 0 28 28 145.188 76 16 64`, delete right 1024.5 (48.5 past the list content right), switch right 934 (switchRightDelta -90.5). At 1920: rowRightDelta 0, switchRightDelta 2. The name track's 180px min plus the fixed tracks overflow when the free track is 0; the times column (22ch, 145.188) is never hidden.

## f) Mixer audio popup

Not found in code. `grep -rn "popup" src/` returns only `src/DownloadMenu.jsx:18` (`aria-haspopup="menu"`). The Mixer uses hidden OS inputs (`fileRef`, `src/MixerPanel.jsx:3641`) and click/drop handlers on the empty lanes. The only popup is the App-head Download menu (`src/App.jsx:2630`, `src/DownloadMenu.jsx:18-30`, CSS `src/App.css:76-79`), which opens above its button (`bottom: 100%; right: 0`), is not audio-specific, and is not in the Mixer.

## g) src/shortcuts.js

Groups in order: general (`:7`), text (`:79`), editor (`:137`), mixer (`:281`), search-focus (`:450`). The Mixer group already exists with 33 items (I : O range in/out, Ctrl+I snap, Alt+X clear, Shift+drag range, drag select/duplicate/move, Delete, Ctrl+Z undo, Home, Space, wheel zoom, drag pan, double-click show all, click ruler, Shift+drag scrub, browser keys, Ctrl+F). `groupsFor(view)` (`:474-487`) picks the group with the same id first and marks it current; unknown views fall back to general. The test `tests/shortcuts.test.mjs:73-79` reads every item's named file and asserts the token exists; `GROUP_TITLES` at `:8` expects the mixer id. Mixer keys in code: MixerPanel `:132` Escape closes the folder, `:377` Ctrl+Shift+Space, `:1388` Escape in video fullscreen; App.jsx `:914-915` mixer undo, and the Mixer control ref exposes home/toggle/seek (used by the shortcuts items).

## h) Harness

`tools/clip-list-measure.cjs` builds to --outDir, serves with vite preview on --port, opens a fresh context per viewport, seeds only `voice.apiKey` (`:362`) and reads `voice.panelWidths`, generates one chunk through the mocked speech route, opens the Clip editor, cuts three clips and waits for the Script slide. Flags: --outDir, --port, --no-build, --samples, --build, --repo, --viewports. It does not seed `voice.clipMarkers.v1` or a cached marker audio, so a marker check needs a separate harness that writes the store key and the audio key before opening the Mixer.

## i) README.md outdated lines

- `:27` Clip editor bullet still says "undo/redo" as buttons (the buttons were removed; Ctrl+Z/Ctrl+Shift+Z/Ctrl+Y and wheel zoom remain).
- `:22` "Find in text with Previous/Next" is still true; the find row is the Text panel icon (`text-head-find`), not a separate row.
- `:30` Tag library bullet is still true; the button is hidden in the clip editor and the drawer is the Tag library panel.
- `:65` "### Clip editor" section and `:124-125` limits need a pass for "parts" and the direct switcher.
- The README has no "Start Reading" phrase (the primary button is Narrate) and no Reader column in the Script view.

## j) Tests that pin this

Clip row: clipEditorSource, clipRowPlaySource, clipListFollowSource, clipNameFieldSource, clipSrtSentencesSource. Select-all: clipListSlideSource, clipRowLookSource. Clip wave/time/transport: clipEditorSource, clipRowPlaySource, clipTimeSource (7), clipTransportSource (1). Mixer lanes/track heads: mixerLaneSource (36), mixerTrackHeadSource (18), mixerVideoDockSource (13), mixerHeadGroupSource (9), mixerLaneButtonsSource (2). Switcher: editorMixerSwitchSource, studioTabsSource, headerSwitchFrontPageSource. Popup: none (no popup exists).

## Risks

- The audio popup premise is false: nothing to reposition; Task 5 step 2 must be skipped, not invented.
- The Mixer shortcuts group already exists; Task 5 step 3 must verify, not duplicate.
- The clip list overflow is real at 1024 (delete 48.5px past the list) and the switch is 2px right of the delete at 1920.
- The lane header column changes the clip frame width; the pointer maths must stay on the frame rect.
- A source-scan slice on old markup may need retargeting; name every changed test.

## Proposal

- Task 2: declare `--lane-head-w: 208px` once on `.app` (App.css root) and use it in the Mixer's 208px rules (`:421`, `:422`, `:423`, `:426`, `:439`); add `edit-lane-head` to `.mixer-track-head` (`MixerPanel.jsx:3693`) and style it once; wrap the ClipEditor timeline (`ClipEditor.jsx:1310-1400`) in a two-column grid with a spacer + head left and ruler/frame right; new test tests/editorLaneHeadSource.test.mjs.
- Task 3: new `src/markerOverlay.js` + test; App.jsx read-only key helper from `loadMixerVoice`'s keysUsed (:1978-2001) passed as `cutMarkers`; MixerPanel voice lane (`:3698-3715`) renders `.edit-cutmarks`/`.edit-cutmark` from `markerOverlay`; App.css rules once; new test tests/mixerCutMarksSource.test.mjs.
- Task 4: `switchStudio` next to the open/close handlers (`App.jsx:1920-2038`); the two segment onClick handlers (`:2474`, `:2485`) call it; remove the other-mode reason from those two titles only; new test tests/studioSwitchSource.test.mjs.
- Task 5: `@container` on `.clip-list` (App.css:589) for <700px: name min 120, hide the times column (`ClipEditor.jsx` span gets a class), shared action width for `.clip-select-all` (`:617`); popup step skipped (no popup); Mixer group already exists (shortcuts.js:281) — verify and append a group/order test; new test tests/narrowClipListSource.test.mjs.