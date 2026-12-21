# Panel and clip editor diagnosis (2026-12-21, read-only)

Built to /tmp/dist-check, served on 127.0.0.1:4173, Chromium 1243 at 1600x900. No code changed, no tests run. ["reader","text"] = Script right of Clip editor.

## a) Script after Clip editor: blank, Script pushed off the right edge

$ grep -n "reader-idle .columns" src/App.css
50:.app.reader-idle .columns { grid-template-columns: minmax(0, 1fr) !important; }
$ grep -n "gridColumn: order.indexOf" src/App.jsx
2580: style={{ gridColumn: order.indexOf('text') * 2 + 1, gridRow: 1 }}
2696: style={{ gridColumn: mixerOpen ? '1 / -1' : order.indexOf('reader') * 2 + 1, gridRow: 1 }}
$ sed -n '2485,2507p' src/App.jsx
  const switchStudio = (target) => { ... if (editorOpen) closeClipEditor(); ... setTextLayout({ open: true }); };
Browser (swapped order, Clip editor open then Script): .columns computed grid-template-columns 1572px 0px 28px; .text-panel x=1572 w=28; .reader-panel display:none; scrollWidth 1600 = innerWidth (no page scroll). With ["text","reader"] the same sequence gives .text-panel 1600px wide.

Answer: the Script panel keeps its inline grid-column 3 from the saved order (App.jsx:2580). In Script mode the one-column rule (App.css:50) does not reset the item placement, so the text panel goes to implicit column 3 at the right edge. With the default order the text panel is column 1 and looks fine, so only the swapped order fails.

Smallest fix: force the Script panel to column 1 in the reader-idle branch (`grid-column: 1 !important` on `.app.reader-idle .columns > .text-panel`) and keep the 1fr template. Files: src/App.css. Task 2 owns the full fix.

## b) Collapse button hides itself

$ grep -n "text-panel-collapse" src/App.jsx src/App.css
src/App.jsx:2582: {editorOpen ? (<button ... className="text-panel-collapse" aria-label={studioTextOpen ? 'Collapse Text panel' : 'Expand Text panel'} ... onClick={() => { const open = !studioTextOpen; setStudioTextOpen(open); setTextLayout({ open }); ...}}
src/App.css:808:.text-panel-collapse { flex: none; width: 28px; height: 28px; ... }
$ grep -n "const scriptWidth" src/App.jsx
1399: const scriptWidth = textLayout && textLayout.open ? savedScriptWidth : 0;

Browser (swapped order, editor open): click .text-panel-collapse. .text-panel w=0 h=766; button x=0 w=28; .reader-panel x=12 w=1588. Playwright click is intercepted: "<section class="panel reader-panel editor-open"> intercepts pointer events". The button center x=14 is under the reader panel.

Answer: closing the drawer sets textLayout.open false, so scriptWidth is 0 (App.jsx:1399) and --script-w is 0px; the panel collapses to 0 width but its head (with the 28px button) stays in the first track, while the 12px middle track still starts the reader panel at x=12. The button is covered, not hidden.

Smallest fix: give the collapsed drawer a strip width instead of 0 (e.g. scriptWidth = textLayout.open ? savedScriptWidth : 32) so the button stays in its own strip and the reader panel starts after the middle track. Files: src/App.jsx (const and inline --script-w), possibly src/App.css.

## c) Highlight after dropping the editor on the Script text

$ grep -n "onPanelDragOver\|onPanelDragLeave\|onPanelDrop\|onGripDragEnd" src/App.jsx
1464: const onGripDragEnd = () => { setDragId(null); setDrop(null); };
1478: const onPanelDragLeave = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrop(null); };
1482: const onPanelDrop = (id) => (e) => { ... setDragId(null); setDrop(null); ... };
$ grep -n "const handleDropFile" src/App.jsx
1074: const handleDropFile = (e) => { const file = e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!file) return;

Browser: grip drag onto textarea shows drop-before/after while hovering; gone after drop (panels swap), after Escape, after release outside. Dropped text: length unchanged (0), no insertion. Text selection: fill the textarea, drag to select [1170,1800]; click on the panel title or the page background -> selectionStart/End stay [1170,1800]; no app handler clears a textarea selection.

Answer: not a drop-target state (dragleave, drop and dragend all reset it: verified) and not a dropped insert (verified: length unchanged, no text). It is a native text selection in the Script textarea; the app never clears it and a click outside the textarea leaves it highlighted. The exact starting gesture was not reproducible headlessly (dragging the grip or the title created no selection; dragging inside the textarea did).

Smallest fix: clear the Script textarea selection when a panel drag ends and when the Script view is shown (textRef.current?.setSelectionRange(0, 0) in onGripDragEnd, onPanelDrop and switchStudio('script')). Files: src/App.jsx.

## d) Swapped panels: the clip editor gets the narrow column

$ grep -n "editor-mode .columns" src/App.css
371:.app.editor-mode .columns { grid-template-columns: var(--script-w) 12px minmax(0, 1fr); }
372:.app.editor-mode .columns:has(.reader-panel[style*="grid-column: 1"]) { grid-template-columns: minmax(0, 1fr) 12px var(--script-w); }

Browser (swapped order, editor open): reader style "grid-area: 1 / 1;", text style "grid-area: 1 / 3;", .text-panel x=545 w=1055, .reader-panel x=0 w=533. The editor is 533px; the Script drawer is 1055px.

Answer: React serializes gridColumn: 1 as "grid-area: 1 / 1", so the :has() selector looking for [style*="grid-column: 1"] never matches. The base template puts the first panel in the narrow --script-w track; the swap rule is dead. With the default order the reader is column 3, so the base template is right.

Smallest fix: match the rendered placement (change the :has() argument to [style*="grid-area: 1 / 1"] or use :first-child) and keep the swapped template. Files: src/App.css. Task 4 replaces the fixed --script-w with a 960px editor floor and a 280px Script floor.

## e) Sentence cuts land inside speech

Raw code: src/ClipEditor.jsx:1172-1218 applySentenceCuts: per part alignTimeMap(text, findSilences(slice)), then cutsAtSentences({ sentenceEnds, indexToTime, total: end - start, rate, minGapMs: 200 }); line 1202 adds the part start. src/sentenceCuts.js:10-40 maps each sentence end through indexToTime and only enforces bounds, minGapMs and duplicates - never a silence. src/ClipEditor.jsx:121 spokenTexts = stripDirectives(chunkTexts); directives are removed before alignment, pause markers are not in the aligned text.

Synthetic check with the real modules (rate 100, 400 samples, text "One two. Three four. Five six.", silences 0-0.4, 1.2-1.6, 3.0-3.4): indexToTime(9)=1.7167, indexToTime(21)=3.46; cuts [1.72, 3.46] - both inside speech, not inside the pauses (1.2-1.6, 3.0-3.4).

Answer: a cut is placed at the aligned sentence-end time for every sentence end the alignment maps, with no check that the time is inside a real pause; the only guards are bounds, a 200 ms gap from the previous cut and duplicates. A boundary with no pause, or one the alignment places at a speech edge, still gets a cut inside speech. Offsets across parts are applied (start + sample); tags are stripped before alignment.

Smallest fix: pass the part's silences into the cut step and keep a cut only when the sentence-end time is inside a silence, at the middle of that silence; skip boundaries with no matching pause (no character fallback). Files: src/sentenceCuts.js (pure), src/ClipEditor.jsx (pass the silences), tests/sentenceCuts.test.mjs. Task 4 owns this.

## Not proven

The exact gesture that produces the (c) selection: dragging the grip or the panel title onto the textarea created no selection headlessly; dragging inside the textarea did. The selection-outlives-click behavior is proven. The mixer's own lane drag highlight is out of scope.