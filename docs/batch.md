Batch ID: 20261214-1
Status: DONE 0.2.309-beta 2026-12-14

Refactoring, part 6: rebuild the codebase map, map the reader panel for the E4 extraction, then move TextReadView out of App.jsx as the first small E4 step. Four tasks in order. Dependencies: task 3 needs 2. Halt on the first failure. Every design decision is made below. Do not ask.
Read docs/refactor-handoff.md, docs/handoff.md, docs/hygiene-audit.md and docs/codebase-map.md first and trust the code where docs differ. Read package.json first; expected version 0.2.308-beta, if it differs say so and use the real one. One PATCH bump at the end if task 3 finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and looks and behaviour cannot be proven here: say so in the report. No new dependency. Zero speech requests.
Do not edit src/MixerPanel.jsx, src/ClipEditor.jsx, src/mixerGestures.js, src/mixerDraw.js, src/clipDraw.js, src/progressStore.js, src/playerEngine.js, src/scheduler.js or any CSS. Task 1 alone may edit docs/codebase-map.md. Task 3 alone may edit src/App.jsx and create the new component file.
The owner's live check of the block drag, the trim and fade drags and the progress store (docs/handoff.md live list) is expected to be done before this batch is sent. Say in the report that you could not verify it.

RULES
- One reason per task. Task 3 is a pure move of identical code: same props, same order, same strings, same handlers, no behaviour, look, speed or naming change, no fixes, no tidy-ups. Report anything you notice instead, including quirks the move preserves.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one. Name every retargeted test in the report.

## Task 1: rebuild docs/codebase-map.md (docs only)
Only file changed: docs/codebase-map.md (max 150 lines). Follow the rules in the voice skill for building the map from the code, never from memory.
1. One line per src module: path, purpose, exports from `grep -n "^export" <file>`, importers from `grep -rln "from './<name>.js'" src` (match the import form, not the bare name), and the test file from ls tests. Mark modules no src file imports as "tests only".
2. Include the modules added since 0.2.218: mixerGestures, mixerDraw, clipDraw, progressStore, videoSizing, mixSfx, mixSfxPlan, mixRange, mixArrange, mixEdgeCrop, mixDrag, mixSnap, mixTrim, mixView, mixLayout, mixHistory and every other src file the coverage loop finds missing.
3. Prove coverage with a loop that prints MISSING for any src file without a line. Paste the raw output (expect no MISSING).
4. Label the App.jsx, MixerPanel.jsx and ClipEditor.jsx block ranges "as of version <package.json version>" from real grep -n hits (imports, module-level components, state declarations, handlers, effects, JSX regions). Print wc -l for the three files.
5. Prove the limit with wc -l. Do not run npm test. No version bump.

## Task 2: map the reader panel for E4 (read-only)
Create only docs/reader-panel-map.md (max 100 lines). Change nothing else. Do not run tests. Follow the layout of docs/mixer-block-map.md.
1. grep src/App.jsx for TextReadView, ShortcutsPanel, FontWeightControl, LeadingControl, TextToggle, renderHighlighted, ChunkRow, ActiveChunkRow, PlayerSeekBar, find, jumpToMatch, handleFind. Paste the raw hits.
2. List every module-level component and helper in App.jsx (declaration line, size in lines, props it takes, what it imports or reads from outside itself). Say for each whether it closes over anything declared inside App().
3. List the reader-panel handlers and state that stay inside App() (find, chunk list, download, selection) with declaration lines and which of them other App code also uses.
4. For each module-level component, list every test that reads App.jsx and names it or slices its body.
5. Rank the possible extractions by risk, smallest first (expect: TextReadView, ShortcutsPanel, the three small controls, the chunk list rows, find, the reader panel JSX). For each: files touched, props needed, tests at risk, and whether it can move with no change to its body.
6. End with "## Move list for the first step": the one component that is already module-level, closes over nothing from App(), and has the fewest tests at risk, with a recommended file name (src/<Name>.jsx), its exact import list and its exact props. Report anything that makes it unsafe to move.

## Task 3: move the first reader component out of App.jsx
Depends on: 2
Files: src/App.jsx, the new src/<Name>.jsx named in the Move list, existing tests only where the move breaks them.
Step 0: print the Move list from docs/reader-panel-map.md. Halt if it is empty, if the component closes over anything declared inside App(), if it is used above its own declaration, if more than 12 lines would be added to src/App.jsx, or if more than 25 test files would need a retarget (report the count and stop).
1. Before the first edit, copy src/App.jsx and every test you may retarget to /tmp and paste ls -l of the copies. No copies, no edit.
2. Run npm test and record the baseline.
3. Create the new .jsx file containing the component body byte for byte, with exactly the imports the Move list names and one named or default export as the Move list says. No new logic, no hooks added, no module-level mutable state.
4. In App.jsx delete the component and import it from the new file. Remove any import in App.jsx that is now unused (grep every read first). Do not touch any other line.
5. Prove the body is identical: slice the old body from the /tmp copy and the new body from the new file and paste the diff; expected: only the export keyword and nothing else.
6. Retarget only the source scans the move breaks: point the assertion at the new file with the same strictness, keep App.jsx assertions that still hold, and name each changed test.
7. Add one source-scan test: the component is defined only in the new file, App.jsx imports and renders it, and App.jsx no longer declares it.
8. Run the App.jsx duplicate check (expect only chunks and commit), print 6 context lines around each edit in App.jsx, grep proof of definition, import and every use, node --check on changed .js and .mjs files, npm test, and wc -l before and after for App.jsx and the new file.

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines, edit in place): add this batch to the done list; the E4 status (first step done or what stopped it) with a pointer to docs/reader-panel-map.md and the ranked extraction list in two lines; the "Line gain per file" table (MixerPanel.jsx, ClipEditor.jsx, App.jsx: first measured value, now, change) with fresh wc -l numbers; the new test counts; the source-text test counts re-grepped by file name; the codebase-map leftover closed; next step "owner live check, then the next E4 step from docs/reader-panel-map.md, then a speed measurement task for the SFX canvases and lazy loading".
2. docs/handoff.md (max 80 lines, edit in place): version line, the Verified count from the real npm test, this batch's status per task (DONE, SKIPPED, HALTED or NOT RUN), pointers to docs/codebase-map.md and docs/reader-panel-map.md, and the live list: the moved component renders and behaves exactly as before (name it and what to look at: for TextReadView the read-along highlight while playing, selection and the speaker icon, Ctrl+wheel zoom, file drop); the shortcuts panel and settings controls still work; console open with no errors. Keep the carried-over live items from batches 20261213-11 to 20261213-14.
3. Prove the limits with wc -l.

Bookkeeping once at the end: one PATCH bump if task 3 finished (tasks 1, 2 and 4 add none); one CHANGELOG line; backup counter +1 (re-read docs/backup-log.md first); set the Status line. BACKUP DUE goes at the top of the report if the counter is 3 or more.
The report ends with the vship line "Refactor: first reader component moved out of App.jsx" and the vdocs line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md, docs/codebase-map.md and docs/reader-panel-map.md.
