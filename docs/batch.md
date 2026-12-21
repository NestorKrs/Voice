Batch ID: 20261221-4
Status: DONE 0.2.362-beta 2026-12-22

Clip editor and panel fixes: diagnose five bugs, fix the panels and the mode order, move the clip editor tools into the Voice lane header, replace the scope dropdowns with Part buttons, fix the sentence cuts, shorten every hover hint. Six tasks in order. Task 2 needs 1; task 4 needs 1. Every design decision is made below. Do not ask. Halt on the first failure.
Start version: read package.json first (expected 0.2.361-beta; if different, report it and use the file). One PATCH bump at the end if any code task finished.
Line numbers are stale and components may have moved: find code with grep. The greps in Step 0 locate code; more than one hit is normal there. An edit anchor must still match exactly once.
.jsx and .css cannot be compiled here: print 6 context lines before and after each edit and re-read them. Layout, hover, drag and sound cannot be proven here: say so in the report. No new dependency. Zero speech requests.
Do not edit: speechClient, scheduler, audioCache, playerEngine, mix engine and mix render modules.
Code hygiene, all code tasks: reuse existing components, handlers and CSS classes, never build a second copy; delete the code, CSS rules and imports your change makes dead; no unused names; no new !important; no inline styles for layout; pure logic goes in a src/*.js module with its own test. Existing tests may be retargeted only where they check something this batch changes; rewrite each to check the new state and name it in the report.

## Task 1: read-only diagnosis
Only file created: docs/panel-clip-diagnosis.md (max 100 lines). Change nothing else. Do not run tests.
For each question: raw grep output, the code, one answer line with file:line. Write UNPROVEN where the code does not prove it. Under each, propose the smallest fix in max 3 lines and name the files it needs.
a) In the three-way switch (Mixer, Clip editor, Script): choosing Script after Clip editor leaves the page blank with the Script panel pushed off the right edge. Which class, column template or saved width causes it? Also check the case with the panels swapped.
b) The collapse button beside the SCRIPT title hides the whole panel including the button, so it cannot be opened again. Which rule or condition hides the button?
c) Dragging the Clip editor panel onto the Script panel's text leaves a large highlight that clicking does not clear. Is it a drop-target state not reset (dragleave, drop, dragend), a native text selection, or a dropped text insert? 
d) With the panels swapped, the clip editor gets the narrow column and is unusable. Which widths and minimums apply to each column in both orders?
e) The clip editor icon that cuts at sentence boundaries places wrong cuts. How does it compute each cut (sentence list, time source: real pauses or character estimate, offsets across parts, tags and pause markers)? Name what makes a cut land inside speech.

## Task 2: panels and mode order (Depends on: 1)
Step 0: print the answers a to d. Touch only the files their proposals name, plus the file that renders the three-way switch and new or existing tests. Halt if more than 80 added lines in any one file. A cause that is UNPROVEN: skip that step, mark it SKIPPED, do the others.
1. Switching between Script, Clip editor and Mixer, in any sequence and either panel order, always shows the chosen view with every visible panel inside the window.
2. Collapsing the Script panel leaves a narrow strip with the same button (arrow reversed) that opens it again. The collapsed state never hides that button.
3. After a panel drag ends for any reason (drop, cancel, Escape, leaving the window) no highlight remains. Dropping a panel on text inserts nothing and selects nothing.
4. Clip editor column: minimum width 960px in both panel orders while it is shown. The Script panel takes the rest, minimum 280px. If the window is narrower than both, the Script panel stays at 280px and the editor takes what is left, with no sideways page scroll. Mixer and Script view widths stay as they are.
5. Switch order, left to right: Script, Clip editor, Mixer. Only the order changes. Also match this order anywhere the same three are listed (shortcuts panel).
Tests: width rules as pure tests if the math lives in a module; otherwise source-scan tests. Source-scan test for the switch order and for the collapse button staying rendered. Then npm test.

## Task 3: Voice lane header and Part buttons
Step 0: grep for "Whole text (joined)", "editorScopeOptions", the Mixer lane header markup and class names, and the Part buttons under the Script panel. Halt if more than 150 added lines in any one file.
Files: src/ClipEditor.jsx, the Mixer panel component files, src/App.jsx, src/App.css, one shared Part buttons component, tests.
1. Move the clip editor's tool buttons (loop, the two buttons after it, delete) from the row under the waveform into the Voice lane header, using the Mixer lane header's classes and layout. Same handlers, titles, order and disabled rules. Remove the empty row. The waveform keeps its width and left edge aligned with the ruler.
2. Extract the Part buttons under the Script panel into one component (or reuse it if it already is one). Script keeps its look and behavior.
3. Clip editor: remove the scope dropdown beside Download. Show the Part buttons at the bottom left of the editor, same position and style as under Script. With two or more ready parts, the first button is "All" (the old "Whole text (joined)"), then "Part 1", "Part 2", and so on. With one part, only "Part 1". The selected one is highlighted. A part without audio is disabled, title "Not ready". Selecting does what the dropdown selection did (same state, same loader).
4. Mixer: the same, replacing its dropdown beside Download with the same component and the same rules.
5. Delete the dropdown markup, handlers and CSS that are now unused.
Tests: a pure test for the button list (one part, three parts, one not ready); source-scan tests that neither dropdown remains and that all three places use the component. Then npm test.

## Task 4: sentence cuts (Depends on: 1)
Step 0: print answer e. If UNPROVEN, change no code and mark SKIPPED. Touch only the files its proposal names, plus one pure module and its test. Halt if more than 120 added lines in any one file. No change to alignMap or silenceMap constants.
1. A sentence cut is placed only in the middle of a real pause found in the decoded audio and matched to that sentence boundary (reuse the existing silence and alignment modules), per part with the part's start offset in whole-text scope.
2. A boundary with no matching pause gets no cut. Never fall back to a character-count estimate.
3. Show one line in the editor's existing message strip: "Cut N of M sentences". One undo step removes all cuts added by the press.
Tests, hand-computed: all boundaries matched; one boundary without a pause (no cut); two parts (offset applied); tags and pause markers do not shift the boundaries. Each must be able to fail. Then npm test.

## Task 5: short hover hints everywhere
Step 0: grep -rn "title=" src and list each hover title with file and visible label. Component props named title that are not hover hints are excluded. Halt if more than 150 changed lines in any one file.
Files: src/*.jsx, any src/*.js that builds hover or disabled-reason strings, tests.
1. A button with a visible text label has no title while enabled.
2. An icon-only control keeps a title of 1 to 3 words naming the action ("Loop", "Delete cut", "Full screen"). A single key in brackets is allowed and not counted. Keep or add its aria-label.
3. A disabled control keeps its reason, in 3 words or fewer ("Close Mixer first", "Load music first", "Stop playback first", "Not ready").
4. Controls that explain themselves (close X, play, pause, stop, sliders with a value shown) lose the enabled title but keep the aria-label.
5. Clip rows and other content no longer show full sentences on hover.
6. Visible error messages, status log lines and help text are not hints: leave them.
Tests: new tests/hoverHints.test.mjs scans src and fails when a literal title, or a literal string in a title expression, has more than 3 words (bracketed key excluded). Keep a list of titles built from variables in the report. Then npm test.

## Task 6: handoff [ALWAYS] (docs only)
Files: docs/handoff.md (max 80 lines), docs/clip-editor-handoff.md (max 100 lines), docs/lessons.md (max 20 lines).
1. Record the finished, skipped and halted tasks, the real npm test counts, known gaps and the owner live-test list below.
2. In docs/lessons.md add: "Hover hints were full sentences -> max 3 words, none on labelled buttons."

Owner live-test list:
1. Script, Clip editor, Mixer, then back, in several orders, with panels swapped and not swapped: nothing goes blank.
2. Collapse the Script panel and open it again.
3. Swap panels in the clip editor: the editor stays wide; narrow the window and check nothing scrolls sideways.
4. Drag the editor onto the script text, drop, and also cancel with Escape: no highlight stays.
5. Switch order reads Script, Clip editor, Mixer.
6. Voice lane header holds the tools, lined up like the Mixer lanes.
7. Part buttons work in the clip editor and Mixer; "All" joins the parts; no dropdown.
8. Sentence cut: play across each cut; no word is split.
9. Hover around the app: hints are short or absent.
