Batch ID: 20261214-2
Status: DONE 0.2.310-beta 2026-12-14

Refactoring, part 7: E4 step 2, map the next reader component, move it out of App.jsx, then refresh the codebase map. Four tasks in order. Dependencies: task 2 needs 1. Halt on the first failure. Every design decision is made below. Do not ask.
Read docs/refactor-handoff.md, docs/handoff.md, docs/reader-panel-map.md and docs/codebase-map.md first and trust the code where docs differ. Read package.json first; expected version 0.2.309-beta, if it differs say so and use the real one. One PATCH bump at the end if task 2 finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and looks and behaviour cannot be proven here: say so in the report. No new dependency. Zero speech requests.
Do not edit src/MixerPanel.jsx, src/ClipEditor.jsx, src/mixerGestures.js, src/mixerDraw.js, src/clipDraw.js, src/progressStore.js, src/TextReadView.jsx, src/playerEngine.js, src/scheduler.js or any CSS. Task 2 alone may edit src/App.jsx and create the new component file. Task 3 alone may edit docs/codebase-map.md.
The owner's live check of the moved TextReadView and the block drag (docs/handoff.md live list) is expected to be done before this batch is sent. Say in the report that you could not verify it.

RULES
- One reason per task. Task 2 is a pure move of identical code: same props, same order, same strings, same handlers, no behaviour, look, speed or naming change, no fixes, no tidy-ups. Report anything you notice instead, including quirks the move preserves.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one. Name every retargeted test in the report.

## Task 1: choose and map the next E4 move (read-only)
Create only docs/reader-step2-map.md (max 90 lines). Change nothing else. Do not run tests. Follow the layout of docs/reader-panel-map.md.
1. Re-read the ranked extraction list in docs/reader-panel-map.md. Then grep src/App.jsx for the module-level components that are still declared there (ShortcutsPanel, FontWeightControl, LeadingControl, TextToggle, ChunkRow, ActiveChunkRow, PlayerSeekBar and any other). Paste the raw hits with declaration lines.
2. For each: size in lines, props, what it imports or reads from outside itself, whether it closes over anything declared inside App(), whether it uses a hook, and the exact imports its body needs.
3. For each: every test that reads src/App.jsx and names it or slices its body, and the count.
4. Pick ONE group to move: the component, or the components that call each other and must move together (for example ChunkRow with its helper, or the three small controls only if one test family pins all three). The pick is the group with no closure over App(), the fewest tests at risk, and a size under 150 lines. Say why the others lose.
5. End with "## Move list": the picked group, the recommended file name (src/<Name>.jsx), its exact import list, exact exports, exact props, and every constant or helper in App.jsx that only this group uses and must move with it. Then "## Unsafe": anything that makes the move unsafe, including a hook order or memo identity that the move could change.

## Task 2: move the picked group out of App.jsx
Depends on: 1
Files: src/App.jsx, the new src/<Name>.jsx named in the Move list, existing tests only where the move breaks them.
Step 0: print the Move list and Unsafe sections from docs/reader-step2-map.md. Halt if the Move list is empty, if the group closes over anything declared inside App(), if it is used above its own declaration, if the Unsafe section names a real risk, if more than 12 lines would be added to src/App.jsx, or if more than 25 test files would need a retarget (report the count and stop).
1. Before the first edit, copy src/App.jsx and every test you may retarget to /tmp and paste ls -l of the copies. No copies, no edit.
2. Run npm test and record the baseline.
3. Create the new .jsx file with the group body byte for byte, with exactly the imports the Move list names and the exports it names. No new logic, no hooks added, no module-level mutable state. memo wrappers and display names move unchanged.
4. In App.jsx delete the group and import it from the new file. Remove any import in App.jsx that is now unused (grep every read first). Do not touch any other line.
5. Prove the body is identical: slice the old body from the /tmp copy and the new body from the new file and paste the diff; expected: only the export keyword.
6. Retarget only the source scans the move breaks: point the assertion at the new file with the same strictness, keep App.jsx assertions that still hold, and name each changed test.
7. Add one source-scan test: the group is defined only in the new file, App.jsx imports and renders it, and App.jsx no longer declares it.
8. Run the App.jsx duplicate check (expect only chunks and commit), print 6 context lines around each edit in App.jsx, grep proof of definition, import and every use, node --check on changed .js and .mjs files, npm test, and wc -l before and after for App.jsx and the new file.

## Task 3: refresh docs/codebase-map.md (docs only)
Only file changed: docs/codebase-map.md (max 150 lines). Build from the code, never from memory.
1. Add the line for src/TextReadView.jsx and, if task 2 finished, for the new file; keep every other line, fixing only what the code now shows differently (exports, importers).
2. Re-run the coverage loop that prints MISSING for any src file without a line. Paste the raw output (expect no MISSING).
3. Update the App.jsx, MixerPanel.jsx and ClipEditor.jsx block ranges from real grep -n hits and relabel them "as of version <package.json version>". Print wc -l for the three files.
4. Prove the limit with wc -l. Do not run npm test. No version bump.

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines, edit in place): add this batch to the done list; the E4 status (step 2 done or what stopped it) and the next candidate from docs/reader-step2-map.md in two lines; FIX the "Line gain per file" table to use the original starting points: MixerPanel.jsx 4359 (before E1), ClipEditor.jsx 1753 (before E2), App.jsx 3098 (before 20261213-12) as "first measured", then fresh wc -l as "now" and the change in lines and percent; also add a column "moved into" naming the new modules; update the new test counts and the source-text test counts re-grepped by file name; mark the codebase-map refresh in the leftovers as done; next step "owner live check, then the next E4 step, then a speed measurement task for the SFX canvases and lazy loading".
2. docs/handoff.md (max 80 lines, edit in place): version line, the Verified count from the real npm test, this batch's status per task (DONE, SKIPPED, HALTED or NOT RUN), pointers to docs/reader-step2-map.md and docs/codebase-map.md, and the live list: the moved group renders and behaves exactly as before (name it and what to look at: for chunk rows the status badges, the progress bar on the playing row, click to jump, retry, pause/resume/cancel icons and the download icon); console open with no errors. Keep the carried-over live items from batches 20261213-11 to 20261214-1.
3. Prove the limits with wc -l.

Bookkeeping once at the end: one PATCH bump if task 2 finished (tasks 1, 3 and 4 add none); one CHANGELOG line; backup counter +1 (re-read docs/backup-log.md first); set the Status line. BACKUP DUE goes at the top of the report if the counter is 3 or more.
The report ends with the vship line "Refactor: next reader component moved out of App.jsx" and the vdocs line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md, docs/codebase-map.md and docs/reader-step2-map.md.
