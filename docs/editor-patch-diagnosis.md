# Editor patch diagnosis — batch 20261219-2 (read-only)

Source of truth: current tree (grep line numbers verified on disk). No file changed; npm test not run for this task.

a) Send to Mixer (clip editor head button)
- Anchor: src/ClipEditor.jsx:1341 `<button ... onClick={sendToMixer}>Send to Mixer</button>`; disabled and title expressions on the same line.
- Handler: src/ClipEditor.jsx:1224-1242 sendToMixer() guards cuts.markers, builds clips from segments() (selected or all), calls onSendToMixer({ scopeValue, rate, clips }).
- Receiver: src/App.jsx:2651 onSendToMixer={setPushedClips}; state src/App.jsx:289; Mixer consumes pushedClips at src/MixerPanel.jsx:3362-3365 (defaultLayout) and :3601 (arrangeClips into the voice lane).
- Root cause: none found in source. Both paths are wired. Head button pushes all/selected clips as one block list and stays in the editor; per-row push (next item) closes the editor and opens the Mixer. No break found by code inspection.
- Who else uses the head handler: only the :1341 button (`grep -c sendToMixer src/ClipEditor.jsx` = 2: definition + use).
- Per-row "Push voice to Mixer lane" icon: src/ClipEditor.jsx:1558 aria-label, handler pushClip :1255-1271 → onPushClip → src/App.jsx:1992 pushClipToMixer (appends/replaces the pushed voice, setPushedVoiceId, closeClipEditor, openMixer). Same destination (Mixer voice lane via pushedClips), different path. It works; the head button works too.

b) Script panel collapse in clip editor mode
- Chevron handler + state: src/App.jsx:2514 `<button className="text-panel-collapse" ... onClick={() => setStudioTextOpen((open) => !open)}>`; state src/App.jsx:281 `const [studioTextOpen, setStudioTextOpen] = useState(true)`.
- Width production: src/App.jsx:2511 `style={{ gridTemplateColumns: columnsTemplate(shown) }}` on `.columns`; columnsTemplate src/panelWidths.js:48 returns `minmax(0, <left>fr) 12px minmax(0, <right>fr)`.
- Transitions/animations/keyframes that can touch it: src/App.css:759 `.columns { transition: grid-template-columns 0.24s var(--ease); }`; :760 `.columns > .panel { transition: opacity 0.18s var(--ease), transform 0.24s var(--ease); }`; :761-762 editor-mode `transform: translateX(-4px)` on .text-panel / `translateX(0)` on .reader-panel; :765 editor-mode `grid-template-columns: 36px 12px minmax(0, 1fr) !important`. No keyframe touches the columns (@keyframes chunk-sweep :73 is chunk-bar only).
- Jump/overshoot source: the inline width (App.jsx:2511) fights the editor-mode !important grid rule (:765), and :761-762 nudges the text panel 4px on mode change. var(--ease) src/theme.css:44 = cubic-bezier(0.2, 0.8, 0.2, 1) — no overshoot points.
- Reflow during animation: text panel content is hidden in editor mode (:767 `> :not(.panel-head) { display: none; }`) and the textarea is display:none while editorPanelShown (App.jsx:2588) — no reflow. The waveform canvas is in the other panel; its width follows the grid change and redraws through the existing ResizeObserver.

c) Ruler and playhead
- Clip editor: ruler strip = DOM div clip-ruler (ClipEditor.jsx:1366) inside clip-wave (height 140px, App.css:585); CSS .clip-ruler height 20px, background rgba(0,0,0,0.35) (App.css:660). Playhead = DOM: clip-playhead-handle :1372 + clip-playhead-line :1385, painted every frame via refs (:56-57). CSS :661 line 2px background var(--accent); :662 handle 8px triangle border-top var(--accent). Cut markers + flag numbers: canvas, clipDraw.js (:86-87 marker, :115-116 / :137-138 playhead), colours from EDITOR_COLORS.
- Mixer: ruler row = canvas mixer-ruler-canvas (MixerPanel.jsx:3668), ticks from src/mixView.js:23 rulerTicks({ viewStartSec, viewSpanSec, widthPx, minGapPx = 70 }) → { sec, x, label } — a pure exported function, not inline. Playhead = DOM playheadRef/playheadHandleRef painted by paintPlayhead :2929-2932 (style.left).
- Clip editor view start/end: React state `view` (useState :60) mirrored by viewRef (:34); viewStart/viewEnd derived per render from clipRangeRef (:45, :162-163, samples) — available to the React render.
- Mixer tick computation: pure exported function rulerTicks in src/mixView.js:23 (signature { viewStartSec, viewSpanSec, widthPx, minGapPx }).

d) Clip editor tool row (left to right)
- loop :1389-1397 (setLoopOn); blade :1398-1407; sentence cuts :1416-1415; undo :1420-1423 (applyCuts(undo)); redo :1424-1431 (applyCuts(redo)); trash/delete :1432-1439 (deleteNearestMarker); zoom-out :1440 (zoomBy(1/1.5)); zoom-in :1441 (zoomBy(1.5)).
- Other callers of undo/redo: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y in ClipEditor.jsx:793-800 (keyboard; stays). Mixer undo/redo is separate (App.jsx:897-905, mixerCtlRef). Zoom-out/in: wheel only (wheelFactor, ClipEditor.jsx:835); no editor keyboard zoom keys.

e) Text panel head in clip editor mode
- Tag library button: src/App.jsx:2543, `disabled={editorOpen || mixerOpen}` — rendered but disabled in clip editor; Close tag library :2636 renders when editorOpen && libraryOpen.
- Search icon button: src/App.jsx:2542 find-icon-btn; hidden in clip editor by src/App.css:686-687 `.app.editor-mode .text-panel .find-icon-btn { display: none; }` (stats :688 and strip :689 hidden too).

f) Clip row
- Grid: src/App.css:584 `clip-row { display: grid; grid-template-columns: auto auto minmax(0, 1fr) 28px 28px 22ch 9ch var(--clip-dot-col) var(--clip-delete-col); ... height: 44px }` — name column is `auto` (not 40%); duration column is `9ch` so "260.422 s" wraps.
- Name input: ClipEditor.jsx:1526-1546 (clip-name, maxLength 60, select-on-focus). Duration cell: :1564 `<span>{...} s</span>` — no white-space: nowrap.
- Drag classes: `reordering` / `drop-target` on :1486; CSS App.css:597.
- Row click handler: handleRowClick :1470-1473; ignored for .clip-grip, [aria-label="Clip name"], .clip-select, .clip-delete, .clip-delete-confirm, .icon-btn (:1471).

g) Mixer top-left empty box and lane bands
- Small empty box: src/MixerPanel.jsx:3659 `<span className="mixer-chip-spacer" aria-hidden="true" />` in mixer-chip-row :3658; CSS :413 `width: 208px` — spacer matching the 208px track-head column; no handler, opens nothing.
- Lighter band: mixer-lane-empty { background: var(--bg-panel) #15181c } App.css:481 vs lane background var(--bg-app) #0e1013 (:446). Voice lane :3698, music lane :3840-ish, SFX lane :3786 all render the same band when empty — the premise that SFX has none does not hold.

h) Small square icon button at the left of the clip editor head and of the Mixer head
- Not found in code. Clip editor head :1333-1341 holds scope select + Download + SRT + Send to Mixer. Mixer head :3631-3638 holds scope select + Download + SRT. Leftmost control in both is the select. The only small square icon button at a left edge is Mixer's mixer-folder-rail-btn :3645-3652 (folder SVG, opens the folder panel) — it is the body rail, not a head button, and the clip editor has no equivalent.

i) Scope dropdowns and visible "chunk"/"chunks" strings
- Options: src/editorScopes.js:14-16 'Whole text (joined)', 'Joined chunks', per-chunk labels via labelOf (tests use 'Chunk N').
- Visible strings: clip editor footer 'Clip N of M - chunk K' (:1609) and 'Chunk N of M' (:1618); Script stats 'N chunks' via plural(stats.chunks, 'chunk') App.jsx:2519; dropdowns 'Chunk N' through scopeOptions. logEvent strings, ids and class names stay.

j) Vertical spacing head → timecode
- Clip editor: .clip-editor gap: 4px (App.css:346) between the head row and clip-time-row; clip-time-row margin: 0 (:566).
- Mixer: head → mixer-folder-rail (40px wide, no vertical margin :372) → mixer-stage-row gap: 12px (:376) → mixer-timeline-rows → clip-time-row; mixer-chip-row margin-bottom: 20px (:412).

k) Test files pinning the above: editorColors.test.mjs (:21 marker #ff6f6f), editorFrameSource.test.mjs, editorHeadSource.test.mjs (:51-53 Send to Mixer), editorScopes.test.mjs (:17-19 'Chunk N'), editorModeSource.test.mjs (:21-28 transitions), clipEditorSource.test.mjs (:376-382 drag rule, :485 row grid), clipRowLookSource.test.mjs (:18 row grid), clipRowPlaySource.test.mjs (:80 drag rule), mixerBlocksSource.test.mjs (:49-52 Send to Mixer), mixerPushSource.test.mjs (:9-14 push title), studioTabsSource.test.mjs (:120-122 Send to Mixer order).

## Risks (max 8 lines)
- Mixer already exports its own rulerTicks from src/mixView.js:23 (shape { sec, x, label }); the new src/editorTicks.js (shape { sec, label, major }) is separate and must not replace it.
- headSlot is one shared slot rendered by both editors; head markup changes appear in both modes.
- Playhead/marker colours are shared with clipDraw.js canvas drawing; changing EDITOR_COLORS.marker affects both editors' canvas markers.
- Removing undo/redo/zoom buttons must keep Ctrl+Z/Ctrl+Y/Shift+Z, wheel zoom and the Mixer's own undo/redo intact.
- .columns grid-template-columns is set both by inline style (App.jsx:2511) and by !important mode rules (App.css:765); edit in place, no duplicated rules.
- Colours, layout, hover and canvas redraw cannot be proven in this sandbox (no build, no real browser here).

## Proposal (tasks 2 to 5; exact anchors and mechanisms)
- Task 2: new src/editorTicks.js exporting rulerTicks({ startSec, endSec, widthPx }) per the step table (labels m:ss / m:ss.d, 6-decimal sec, major everywhere); ClipEditor.jsx renders an edit-ruler row (height 20px, position relative, overflow hidden, pointer-events none) directly above clip-wave, labels absolutely positioned at left = (sec - startSec)/(endSec - startSec)*100%, 10px mono var(--text-dim, #a0a5ac), 1px tick line var(--line-strong, #363c45); startSec = view.start/rate, endSec = (view.start+view.span)/rate, widthPx = width. editorColors.js: marker #e9b25f, playhead stays #ff6f6f. Clip editor playhead/marker CSS colours become var(--signal, #ff6f6f) / EDITOR_COLORS.marker; Mixer playhead is DOM → add an 8px downward-triangle handle via CSS only (no canvas change; report it). New tests editorTicks.test.mjs and editorRulerSource.test.mjs; retarget editorColors.test.mjs:21.
- Task 3: remove ClipEditor.jsx :1420-1431 (undo/redo) and :1440-1441 (zoom buttons); keep handlers, keyboard (ClipEditor.jsx:793-800) and wheel. Hide the Tag library button when editorOpen (conditional render on App.jsx:2543, plain Script view untouched). Head square button: not found → nothing to remove. mixer-chip-spacer :3659 is dead/empty → remove it; the extra space above the Mixer timecode goes away. Equalise head→timecode spacing; selects in both heads: var(--font-ui), 13px, height 32px. Wording: "Chunk N"→"Part N", "chunk K"→"part K", "N chunks"→"N parts"/"1 part"; logEvent/ids/classes unchanged. Music/SFX empty lanes already share mixer-lane-empty → no band change, report it.
- Task 4: clip-row name column 40% (min 180px, max 420px) left-aligned after play button; right group unchanged; duration cell white-space nowrap, min-width 76px, text-align right, column 76px, Select all row reserves same width. Drag highlight: dragged row background color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent) + 3px left bar var(--accent, #4fa9a2); drop target color-mix(... 20% ...); both keep 10px corners. Collapse: one transition `grid-template-columns 220ms var(--ease, cubic-bezier(0.2, 0.8, 0.2, 1))` on `.columns` in editor mode, no overshoot points; no transition while a resize drag is active (.columns.resizing); content clipped by overflow hidden, no text reflow; waveform follows its observer.
- Task 5: remove the Send to Mixer head button :1341, its handler sendToMixer :1224-1242, props and CSS only if grep -c shows zero uses afterwards. Per-row "Push voice to Mixer lane" stays untouched (proven to work). New test asserts head code has no "Send to Mixer", per-row title and handler remain, removed handler has zero uses.

Existing tests to retarget (name + one-line reason): editorColors.test.mjs (marker value changes #ff6f6f→#e9b25f; subject unchanged), editorHeadSource.test.mjs (pins removed head button; subject replaced), studioTabsSource.test.mjs (pins Send to Mixer order; subject replaced), mixerBlocksSource.test.mjs (pins button label; subject replaced). Tests left unchanged: editorScopes.test.mjs (pins dropdown option mechanism; 'Chunk N' text becomes 'Part N' — subject changed, retarget), clipEditorSource.test.mjs (pins retained drag rule and row grid; subject unchanged), clipRowLookSource.test.mjs (pins row grid; subject changes → retarget), clipRowPlaySource.test.mjs (pins retained drag rule; subject unchanged), editorModeSource.test.mjs (pins transition mechanism; subject changes → retarget), mixerPushSource.test.mjs (pins retained per-row push; subject unchanged).
