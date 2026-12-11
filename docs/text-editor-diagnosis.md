# Text editor and mode transition: read-only diagnosis

Date: 2026-12-11. Version 0.2.270-beta (package.json:4). CHANGELOG.md first "## " line: "## 0.2.270-beta - 2026-12-11" (CHANGELOG.md:3). Read-only: no src/, tests/, package.json, CHANGELOG.md or docs/handoff.md file was changed.

## Step 0: raw anchor greps

$ grep -n textZoom src/App.jsx src/ClipEditor.jsx
src/App.jsx:202:function TextReadView({ chunk, mode, engineRef, chunkIndex, mapRef, textZoom, onZoom, onSelectText, onSelectIcon, staticRange = null }) {
src/App.jsx:272:      style={{ fontSize: `${textZoom}%` }}
src/App.jsx:371:  const [textZoom, setTextZoom] = useState(100);
src/App.jsx:2569:          <textarea ref={textRef} value={text} spellCheck={settings.spellCheck} onChange={(e) => { setText(e.target.value); setSelectedChars(0); syncEditorSlash(e.target); }} onSelect={(e) => { const s = e.target.selectionStart; const t = e.target.selectionEnd; lastSelRef.current = { start: s, end: t }; setSelectedChars(t > s ? t - s : 0); syncEditorSlash(e.target); }} onMouseUp={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; const ex = e.clientX; const ey = e.clientY; setTimeout(() => { const ta = e.target; const s = ta.selectionStart; const t = ta.selectionEnd; const sel = t > s ? ta.value.slice(s, t) : ''; if (!sel) { setSelIcon(null); return; } const p = selectionTopRight(ta) || { x: ex, y: ey }; setSelIcon({ x: p.x, y: p.y, text: sel }); }, 0); }} style={{ fontSize: `${textZoom}%`, display: editorPanelShown ? 'none' : undefined }} onWheel={(e) => { if (e.ctrlKey) { e.preventDefault(); setTextZoom((z) => Math.min(200, Math.max(60, z + (e.deltaY < 0 ? 10 : -10)))); } }} onKeyDown={handleEditorKeyDown} onDragOver={(e) => { e.preventDefault(); setTextDropActive(true); }} onDragEnter={(e) => { e.preventDefault(); setTextDropActive(true); }} onDragLeave={() => setTextDropActive(false)} onDrop={handleDropFile} onKeyUp={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; syncEditorSlash(e.target); }} onBlur={(e) => { lastSelRef.current = { start: e.target.selectionStart, end: e.target.selectionEnd }; setEditorSlash(null); }} className={[textDropActive ? 'drop-active' : '', flashTag ? 'tag-flash' : ''].filter(Boolean).join(' ')} />
src/App.jsx:2571:            <TextReadView chunk={editorPanelText} mode={editorOpen && (clipView || editorTextIndex !== null) ? 'none' : settings.highlightMode} engineRef={playerEngineRef} chunkIndex={reading ? playerState.index : 0} mapRef={mapRef} textZoom={textZoom} onZoom={setTextZoom} onSelectText={setSelectedChars} onSelectIcon={setSelIcon} staticRange={editorOpen && clipView ? { start: clipView.start, end: clipView.end } : null} />
src/ClipEditor.jsx: (no matches)

$ grep -n 'className="grip"' src/App.jsx
src/App.jsx:2506:            <span className="grip" role="button" tabIndex={0} draggable="true" title="Drag to move this panel. Keyboard: Alt+Left or Alt+Right." aria-label="Move the Text panel" onDragStart={onGripDragStart('text')} onDragEnd={onGripDragEnd} onKeyDown={onGripKeyDown('text')} />
src/App.jsx:2600:                      <span className="grip" role="button" tabIndex={0} draggable="true" title="Drag to move this panel. Keyboard: Alt+Left or Alt+Right." aria-label="Move the Reader panel" onDragStart={onGripDragStart('reader')} onDragEnd={onGripDragEnd} onKeyDown={onGripKeyDown('reader')} />

$ grep -n studio-text-toggle src/App.jsx src/ClipEditor.jsx
src/App.jsx:2611:                      {editorOpen ? (<button type="button" className="studio-text-toggle" aria-pressed={studioTextOpen} aria-label="Text panel" title={studioTextOpen ? 'Hide the Text panel' : 'Show the Text panel'} onClick={() => setStudioTextOpen((v) => !v)}>Text</button>) : null}
src/ClipEditor.jsx: (no matches)

The Text-panel grip is unique when scoped by aria-label="Move the Text panel" (:2506); the second grip (:2600) is the Reader panel. studio-text-toggle exists only in App.jsx, not ClipEditor.jsx, but it is gated by editorOpen, so it exists only in the Clip editor mode.

## a) Ctrl+wheel zoom

a) `src/App.jsx:2569` textarea `onWheel={(e) => { if (e.ctrlKey) { e.preventDefault(); setTextZoom((z) => Math.min(200, Math.max(60, z + (e.deltaY < 0 ? 10 : -10)))); } }}` with `style={{ fontSize: `${textZoom}%`, ... }}`; state `src/App.jsx:371` `const [textZoom, setTextZoom] = useState(100);` (in-memory only, no storage); uses are the prop at :202, the TextReadView style at :272, the textarea style at :2569 and the TextReadView usage at :2571, while TextReadView:275 carries a second identical wheel handler and :276 its +/-/0 keys, and the textarea keyboard path is :1416-1418. The jump is a discrete 10% step per wheel event applied immediately by setState and re-render, so events stack within a frame and the inline fontSize remeasures line height and wrapping, shifting the caret and scroll; the smoothest small fix is to accumulate wheel deltas and interpolate the clamped 60-200 target with rAF over about 150-200 ms, capturing the caret anchor and scrollTop/scrollLeft before each frame and restoring them after, folding new wheel input into the target while the animation runs.

## b) Text toggle

b) `src/App.jsx:2611` renders `{editorOpen ? (<button type="button" className="studio-text-toggle" aria-pressed={studioTextOpen} aria-label="Text panel" title={studioTextOpen ? 'Hide the Text panel' : 'Show the Text panel'} onClick={() => setStudioTextOpen((v) => !v)}>Text</button>) : null}`; there is no named handler, the click is the inline setter, state `src/App.jsx:473` is `const [studioTextOpen, setStudioTextOpen] = useState(true);`, the root class is `text-drawer-open` at :2476, and `grep -n studio-text-toggle src/App.jsx src/ClipEditor.jsx` returns only :2611 (ClipEditor.jsx has no hit), so the control exists only in the Clip editor mode, not in ClipEditor.jsx. It toggles `studioTextOpen`, and the class is consumed by `src/App.css:325-328` (`33.33fr/66.67fr` when open, `25fr/75fr` from :317-318 when closed), so in the Clip editor it changes the Text panel width from 25% to 33.33% but never hides the textarea; the label/title "Hide/Show the Text panel" overpromises, and the tab handlers at :2623/:2634 also set the state. Propose deleting the button but keeping `studioTextOpen` for now (the tabs still set it and :2476/:325-328 read it); the chevron collapse should reuse `studioTextOpen` and the `text-drawer-open` class rather than add a new state.

## c) Grip

c) `src/App.jsx:2506` is the Text panel grip `<span className="grip" ... aria-label="Move the Text panel" onDragStart={onGripDragStart('text')} onDragEnd={onGripDragEnd} onKeyDown={onGripKeyDown('text')} />` (the Reader grip is :2600), with helpers `onGripDragStart` :1566-1573 (setData, setDragImage, setTimeout setDragId), `onGripDragEnd` :1575-1578 (clear dragId/drop), `onPanelDragOver/Leave/Drop` :1580-1602 (movePanel), and `onGripKeyDown` :1604-1610 (Alt+ArrowLeft/Right via stepPanel); it is an HTML5 drag reorder, not a pointer resize or collapse, and order is persisted at `src/App.jsx:432` with `DEFAULT_ORDER`/`movePanel`/`stepPanel`/`loadOrder`/`saveOrder` in src/panelLayout.js:1-60 under key `voice.panelOrder`, while widths are `src/App.jsx:445` plus src/panelWidths.js:5-72 under key `voice.panelWidths` as `{left,right}` percentages (default 33.33/66.67, side min 280 px, max 80%, 12 px gutter, `columnsTemplate` `minmax(0, Xfr) 12px minmax(0, Yfr)`). The current CSS has no collapse: with the Text drawer closed in Clip editor mode the :317-318 rule still gives 25/75 (or 75/25 when the reader panel is first), so the clip editor is 75% wide, not 100%; a chevron should toggle `studioTextOpen` and add a `:has(.app:not(.text-drawer-open) .reader-panel.editor-open)` rule making the reader `grid-column: 1 / -1` and hiding the text panel/col-handle. What must not change: the width/order keys, formats, defaults, clamps, 12 px gutter, the 25/75 and single-column Mix rules, the mobile :768 hiding of `.grip`/`.col-handle`, and the fact that the grip reorders; collapse persistence is not shown anywhere (`studioTextOpen` is in-memory), so do not add a storage key without owner approval.

## d) Mode transition

d) The shell renders one reader content at a time: `src/App.jsx:2653` `{mixerOpen ? (<MixerPanel ... />) : !(libraryOpen && !editorOpen) ? (<> ... {editorOpen ? (<ClipEditor ... />) : null} </>) : (<LibraryPanel ... />)}`, so MixerPanel (:2654) and ClipEditor (:2692) are conditionally mounted exclusively, never both; the root gets `editor-mode`/`mixer-mode` at :2476 and the reader panel `editor-open`/`mixer-open` at :2597, and `src/App.css:315-328` swaps `grid-template-columns` (25/75 or 75/25 in Clip editor, 1fr and full width in Mixer, 33.33/66.67 with the drawer) with no transition on `grid-template-columns`; only the playerbar and Text-panel chrome have 0.3 s transitions (:607-632). The 0.2.270 entry (CHANGELOG.md:3-5) fixed the fixed switcher strip, not the panel swap, so the swap is still an instant conditional remount. Propose a keyed 180 ms opacity/transform fade-slide on the reader content (`key={mixerOpen ? 'mixer' : 'clip'}`) with `@media (prefers-reduced-motion: reduce) { animation: none }`; a fade-in needs only the single mounted panel, while a true crossfade needs both mounted, which the code does not support because closeClipEditor (:2023-2031) resets editorAudio/audioKey and MixerPanel owns its session.

## Root cause, layer, smallest fix

Root cause: discrete per-event React state (setTextZoom per wheel, conditional mode render, reorder/width state) drives the UI with no interpolation or transition, and the controls' handlers do not match their labels (zoom steps, width split vs hide, reorder vs collapse, instant remount).

Failure layer: a) (b) UI state; b) (b) UI state (wiring works, label/behavior mismatch); c) (b) UI state with a missing (a) handler for collapse; d) (b) UI state (conditional mount and CSS layout, no transition). Layers c, d, e and f are not the cause of a/b/d.

Smallest fix: interpolate the zoom target through rAF (or a CSS font-size transition) over about 150-200 ms with the caret and scroll preserved, and have the chevron reuse `studioTextOpen`/`text-drawer-open` with a full-width Clip-editor CSS rule; delete the redundant toggle button. Keep the single-mount mode switch and add a keyed 180 ms entrance fade/slide with reduced-motion, rather than dual-mounting MixerPanel and ClipEditor.

## Not tested (owner live)

- Ctrl+wheel zoom smoothness in the textarea (and the TextReadView twin).
- The text toggle show/hide and the 25%/33.33% width change.
- The grip drag and a chevron collapse; the 100% Clip editor width result.
- The Mixer/Clip editor switch transition.
