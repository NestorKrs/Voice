Batch ID: 20261214-4
Status: DONE 0.2.313-beta 2026-12-14

Refactoring: three pure moves out of App.jsx. Four tasks in order. Halt on the first failure. Read docs/refactor-handoff.md and docs/refactor-step4-map.md first, and trust the code where docs differ. Read package.json first; expected version 0.2.311-beta, if it differs say so and use the real one. One PATCH bump at the end if any code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and live behaviour cannot be proven here: say so in the report. No new dependency. Zero speech requests. Do not edit any CSS, src/MixerPanel.jsx, src/ClipEditor.jsx, src/chunkRow.jsx, src/PlayerSeekBar.jsx, src/DisplayControls.jsx, src/progressStore.js or .oxlintrc.json. Every design decision is made below. Do not ask.

RULES
- Pure moves only. No behaviour, look, speed or naming changes, no fixes, no tidy-ups. Report anything you notice instead.
- State, refs, effects, memos, callbacks and handlers stay in App.jsx. Only the JSX block and helpers used by nothing else move.
- The new component is declared at module level in its own file. Same DOM elements, classes and strings (a fragment is allowed). No new memo. The condition that decides whether the block renders stays in App.jsx.
- Pass handlers and refs through as they are. Never wrap one in a new function.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one.

STEPS FOR EVERY MOVE
a. grep that the new file and component name do not exist yet. Paste the exact start and end text of the block.
b. Before the first edit, copy every file you may change to /tmp, including tests you may retarget, and paste ls -l of the copies. No copies, no edit.
c. Run npm test and record the baseline.
d. Move the block unchanged. Props have the same names as the values the block used. Pure imports are imported in the new file. Anything declared in App.jsx is passed in, never imported from it.
e. Paste a diff of the old block (from the /tmp copy) against the new one and explain every changed line.
f. Add one source test to tests/refactorMoves.test.mjs: the new file exports the component, App.jsx imports and renders it, and the moved JSX is gone from App.jsx.
g. List every identifier in the new file with its source (import, prop or local); none may be left over. For every name removed from App.jsx, grep for dangling reads.
h. node --check on changed .js and .mjs files, npm test, the App.jsx duplicate-declaration check, 6 context lines before and after each edit.
Halt if a move adds more than 60 lines to App.jsx or makes a new file longer than 300 lines.

## Task 1: chunk list
Files: src/App.jsx, src/ChunkList.jsx (new), tests/refactorMoves.test.mjs (new), existing tests only where the move breaks them.
1. Move the chunk list block (the element with class chunk-list and the loop that renders ChunkRow and ActiveChunkRow) into ChunkList. Follow steps a to h.
2. The row keys and every prop given to ChunkRow and ActiveChunkRow stay identical, so the memo keeps working.

## Task 2: player bar
Depends on: 1
Files: src/App.jsx, src/PlayerBar.jsx (new), tests/refactorMoves.test.mjs, existing tests only where the move breaks them.
1. Move the footer with class playerbar into PlayerBar. Follow steps a to h.
2. The fullscreen Play button outside that footer stays in App.jsx.
3. A control element that is also portalled elsewhere (the volume control goes into the clip editor) stays declared in App.jsx and is passed in as a prop. Portal targets are unchanged.

## Task 3: settings drawer
Depends on: 2
Files: src/App.jsx, src/SettingsDrawer.jsx or src/ProjectsCard.jsx (new), tests/refactorMoves.test.mjs, existing tests only where the move breaks them.
1. First count the drawer block's lines and every value it takes from App.jsx, and paste the list.
2. If it needs 30 values or fewer and is 250 lines or fewer, move the whole drawer into SettingsDrawer. It stays always mounted, as now.
3. Otherwise move only the Projects card into ProjectsCard. If that card also needs more than 30 values, mark this task SKIPPED and change nothing.
4. Follow steps a to h for whichever moves.

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines; merge older entries if needed, drop no facts): what moved where, App.jsx line counts before and after, new source-test counts, which drawer option Task 3 took with its real value count, next step.
2. docs/handoff.md (max 80 lines): this batch's status and the live list:
- Chunk list: highlight and progress bar while playing, click a row to jump, Retry, Pause/Resume, chunk download.
- Player bar: Start Reading, play/pause, stop, previous, next, seek, speed, volume, the volume slider inside the clip editor, the bar driving the Mixer.
- Drawer or Projects card: open and close, click outside to save, New project, Recall, Forget, Clear cache, plus every setting if the whole drawer moved.
- Console open with no errors; vship lint output shows no new warnings.

Bookkeeping once: one PATCH bump, CHANGELOG line, backup counter +1, set the Status line.
End with the vship line "Refactor: chunk list, player bar and settings moved out of App", and also give the vdocs line for the changed docs.
