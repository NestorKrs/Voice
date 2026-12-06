Batch ID: 20261206-5
Status: DONE 0.2.186-beta 2026-12-06

Start version: read package.json first; the bump at the end is that version plus one PATCH.
Seven tasks, in order, all independent of each other. Tasks 1 to 6 are small visible changes in the clip editor, each mostly in src/ClipEditor.jsx. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode rule 5).
Line numbers are stale: always find code with grep. ClipEditor.jsx and App.jsx cannot be compiled here: the owner's vship build is the real check. For every ClipEditor.jsx edit print 6 context lines before and after and re-read them for unbalanced braces.
Each task marks itself SKIPPED, with the raw grep, when its end state already holds.
Do not re-add anything the owner removed earlier: the standalone clip count above the waveform, the Refresh button, typed cut times, the fade toggles, the speed slider in the editor. Do not change any column width or alignment in the clip rows: new content goes inside an existing cell.
Bookkeeping once at the end: one PATCH bump, one CHANGELOG entry with one "- " line per finished task 1 to 6, backup counter +1 (re-read docs/backup-log.md first). Update docs/clip-editor-handoff.md once (rule 15): one task-log line per finished task, Known gaps and Verified refreshed, and keep it under 100 lines by merging two adjacent older DONE lines (the file was 101 lines last time). Do not touch docs/handoff.md except in task 7.

## Task 1: clip name field: select on focus, Enter leaves the field
Files: src/ClipEditor.jsx, tests/clipNameFieldSource.test.mjs (new).
Step 0 (read-only, paste raw): grep -n "clip-name\|placeholder=" src/ClipEditor.jsx; print the clip name input with 10 lines of context and the row's onKeyDown handler with its guard. Grep tests for the input's class. If the input already has an onFocus that selects and an Enter handler that blurs, mark SKIPPED.
Step 1: on the name input add onFocus={(e) => e.target.select()} and an onKeyDown that, for Enter without modifiers, calls e.target.blur() and stopPropagation(). Escape and every other key behave as before. Change nothing else in the row.
Step 2: create tests/clipNameFieldSource.test.mjs: read ClipEditor.jsx as text, assert the name input contains the select-on-focus handler and the Enter-to-blur handler. Must be able to fail.
Step 3: node --check; npm test; context lines; wiring proof.

## Task 2: Download button shows how many clips it will export
Files: src/ClipEditor.jsx, tests/clipDownloadCountSource.test.mjs (new).
Step 0 (read-only, paste raw): print the Download clips button (grep -n "Download clip" src/ClipEditor.jsx, with context), its disabled condition and its title, and the state that holds the selected clips. grep -rn "Download clip" tests and list every test that pins the label.
Step 1: when at least one clip is selected, the label reads "Download clips (n)" with n the selected count; with none selected it reads exactly as today. The disabled condition, the title and the click handler stay untouched.
Step 2: only the expected label value in an existing test may change, and only if it breaks; name every changed test in the report (rule 6). Create tests/clipDownloadCountSource.test.mjs: assert the label expression uses the selected count and keeps the plain label as the fallback.
Step 3: node --check; npm test; context lines; wiring proof.

## Task 3: total duration of the selected clips
Files: src/ClipEditor.jsx, tests/clipSelectedDurationSource.test.mjs (new).
Step 0 (read-only, paste raw): print the "Selected: n/N" row and where its n and N come from; print formatTime from src/clipCuts.js with its signature; print how a clip's length in samples and the sample rate are available in the component. If a selected duration is already shown, mark SKIPPED.
Step 1: after the "Selected: n/N" text, when n is at least 1, append a middle dot and the summed length of the selected clips formatted with the same formatTime the row times use. Same line, no wrap, no new element that changes the row's alignment. With n equal to 0 nothing is added.
Step 2: create the source test: assert formatTime is used for the summed length and the text is guarded by n greater than 0. Must be able to fail.
Step 3: node --check; npm test; context lines; wiring proof.

## Task 4: mark very short clips
Files: src/ClipEditor.jsx, src/App.css, tests/clipShortMarkSource.test.mjs (new).
Step 0 (read-only, paste raw): print the clip row's duration cell and the CSS rule for it (grep -n for its class in src/App.css); grep for an existing dim/muted text class and for var(--muted). If a short-clip marker already exists, mark SKIPPED.
Step 1: add a module-level constant SHORT_CLIP_MS = 100. Inside the existing duration cell, when a clip is shorter than that many milliseconds (use the sample rate, not a time guess), add a small dim "short" text with title "Shorter than 100 ms: probably a double key press." Use the existing muted colour variable; no new colour. No new grid column and no change to widths.
Step 2: create the source test: assert the constant, the comparison against the sample rate and the title text. Must be able to fail.
Step 3: node --check; npm test; context lines around every edit including the CSS rule; wiring proof.

## Task 5: the clip list follows the playing clip
Files: src/ClipEditor.jsx, tests/clipListFollowSource.test.mjs (new).
Step 0 (read-only, paste raw): print how the playing row is detected (the class or state that gives the row its teal outline), the clip list container and its ref if any, and the effects that sit near it with their dependency arrays. If an effect already scrolls the list to the playing row, mark SKIPPED.
Step 1: add one effect. When the index of the playing clip changes and the row is partly outside the visible part of the list, set the list container's scrollTop by hand so the row is fully visible. Never call scrollIntoView (it scrolls ancestors and can move the whole Reader). Do nothing when no clip is playing and on the first mount. Every dependency must be declared above the effect; compute any derived value inside the body.
Step 2: add data-clip-row={segment.index} to the row element if it has no such attribute; the effect finds the row with it inside the list container.
Step 3: create the source test: assert the effect writes scrollTop, contains no scrollIntoView, and the attribute exists. Must be able to fail.
Step 4: node --check; npm test; context lines; wiring proof.

## Task 6: previous and next cut keys
Files: src/clipCuts.js, tests/clipCuts.test.mjs (append only), src/ClipEditor.jsx, src/shortcuts.js, tests/clipCutNavSource.test.mjs (new).
Step 0 (read-only, paste raw): print the shape of the cut state and the sorted marker list from createCuts and segments in src/clipCuts.js; grep -n '"\["\|"\]"\|BracketLeft\|BracketRight' src/ClipEditor.jsx src/shortcuts.js src/App.jsx (if either key is already used, halt); print the editor key handler (Delete/Backspace, arrows) with its guards; print how the ruler click or Home key moves the playhead (the exact function called). Print the editor group of src/shortcuts.js.
Step 1: in src/clipCuts.js add and export a pure function neighborMarker(cutsOrMarkers, position, direction). Use the marker list exactly as the state shape shows. direction "next" returns the smallest marker greater than position + 1, or null when there is none. direction "prev" returns the largest marker smaller than position - 1, or 0 when there is none. It never throws and never mutates.
Step 2: append tests to tests/clipCuts.test.mjs (append only): next, prev, no marker before, no marker after, a position exactly on a marker, an empty list. Compute every expected value by hand from the fixture.
Step 3: in the editor key handler, with the same typing guards as Delete and no ctrl/alt/meta, "]" moves the playhead to the next cut and "[" to the previous cut or the start, through the same function Home uses. When next returns null, do nothing. preventDefault only when handled.
Step 4: add two entries to the editor group of src/shortcuts.js in the shape of their neighbours: "[" previous cut or start, "]" next cut.
Step 5: create tests/clipCutNavSource.test.mjs: assert neighborMarker is imported from clipCuts.js and called for both directions in the handler, and shortcuts.js has both entries. Must be able to fail.
Step 6: node --check on every changed .js/.mjs; npm test (tests/shortcuts.test.mjs must still pass); context lines; wiring proof.

## Task 7: handoff [ALWAYS] (docs only)
File: docs/handoff.md, rewritten whole, max 80 lines, every AGENTS.md heading. Prove the limit with wc -l.
Include: the real npm test count; this batch's tasks marked DONE, SKIPPED, HALTED or NOT RUN; the CHANGELOG version-range check from 0.2.176 to package.json (a gap in the middle counts as a finding, report it, do not fix it); pointers to docs/provider-groundwork.md, docs/mixer-plan.md, docs/ui-pitfalls.md, docs/tests-audit.md and docs/chunk-rows-plan.md; known gaps; the owner's live-test list, carrying over every unverified item from the previous handoff.
Live-test list for this batch: click a clip name field: its text is selected, Enter leaves the field and Space plays again; Download clips shows the selected count and exports exactly those clips; Selected shows the summed duration and updates when selecting; a clip under 100 ms shows "short" and the row columns do not move; while playing, the clip list scrolls so the playing row stays visible and does not move the page; "]" and "[" move the playhead between cuts and "[" at the first cut goes to the start.
Open decisions to list: the mixer voice cap (600 s versus 900 s), the provider work, whether to delete the dead modules, whether the chunk-row memoization (docs/chunk-rows-plan.md) is worth doing after a live lag measurement.
READY TO COMMIT must give a separate git add line for docs/batch.md and docs/handoff.md, plus any other doc that vship does not stage.
