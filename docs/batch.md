Batch ID: 20261206-3
Status: DONE 0.2.184-beta 2026-12-06

Start version: read package.json first; the bump at the end is that version plus one PATCH.
Tasks 1 and 2 touch different files and do not depend on each other. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode rule 5).
Line numbers are stale: always find code with grep. App.jsx and ClipEditor.jsx cannot be compiled here: the owner's vship build is the real check.

## Task 1: arrow-key nudge for the selected cut (clip editor)
Files: src/ClipEditor.jsx, src/shortcuts.js, tests/clipNudgeKeysSource.test.mjs (new).
Step 0 (read-only, paste raw):
  a) grep -n "nudgeMarker" src/clipCuts.js src/ClipEditor.jsx ; print the nudgeMarker function and its tests in tests/clipCuts.test.mjs. If it is not exported from clipCuts.js, halt.
  b) grep -n "ArrowLeft\|ArrowRight" src/ClipEditor.jsx src/App.jsx src/shortcuts.js. If ClipEditor.jsx already nudges a cut with the arrow keys, mark the whole task SKIPPED with the raw grep.
  c) print the ClipEditor key handler that deletes the selected cut (Delete/Backspace) with 8 lines of context: its typing guard and its selected-cut state are the pattern to copy.
  d) print the App.jsx Left/Right seek handler (grep nudgeTarget) and its guards. It must be inactive while the clip editor is open; if it is not, halt.
  e) print the editor group of src/shortcuts.js and tests/shortcuts.test.mjs completely.
Step 1: in the same handler as Delete, add ArrowLeft and ArrowRight, only when a cut is selected, with exactly the same typing guards as Delete (no input, textarea, select or range input) and no ctrl/alt/meta. Left moves the cut earlier, Right later. 1 ms per press, 10 ms with Shift, converted to samples with msToSamples and the editor's sample rate. Apply the move through the same function the marker-drag commit uses, so undo, redo, autosave and fade alignment still work. Call preventDefault only when the key was handled. Change no other handler.
Step 2: add two entries to the editor group of src/shortcuts.js, copied in shape from its neighbours: Left / Right nudges the selected cut 1 ms; Shift + Left / Right nudges 10 ms. Change nothing else there.
Step 3: create tests/clipNudgeKeysSource.test.mjs. Read ClipEditor.jsx and shortcuts.js as text. Assert: ArrowLeft and ArrowRight are handled in the same function as the Delete/Backspace handling; nudgeMarker is imported from clipCuts.js and called; shiftKey selects the larger step; shortcuts.js contains both new entries. Each assertion must be able to fail.
Step 4: node --check on changed .js/.mjs; npm test (tests/shortcuts.test.mjs must still pass); wiring proof (definition and use lines); 6 context lines around each edit. Any failure halts the batch.

## Task 2: Tag library Save with an empty field removes the override
Files: src/App.jsx, tests/libraryRootSaveSource.test.mjs (new).
Known gap: Save with an empty input stores the default root as an explicit override instead of removing it.
Step 0 (read-only, paste raw):
  a) grep -n "withLibraryRoot" src/App.jsx src/libraryModel.js
  b) print the Save handler and the Reset handler of the Tag library Settings card with 8 lines of context each.
  c) If Save already handles an empty input by removing the override (withLibraryRoot with a null root), mark the task SKIPPED with the raw grep.
  d) If Reset is not a named const handler, halt.
Step 1: at the start of the Save handler, when the trimmed input is empty, call the Reset handler and return. Anything else in Save stays as it is. No new state, no new message.
Step 2: create tests/libraryRootSaveSource.test.mjs. Read App.jsx as text, extract the Save handler body (from "const <name> =" to the first line that is exactly "  };"), assert it contains a trim() check and a call to the Reset handler by its real name. Must be able to fail.
Step 3: node --check; npm test; the App.jsx duplicate check; 6 context lines around the edit; wiring proof. Any failure halts the batch.

## Task 3: handoff [ALWAYS] (docs only)
File: docs/handoff.md, rewritten whole, max 80 lines, every AGENTS.md heading. Prove the limit with wc -l.
Include: the real npm test count; this batch's tasks marked DONE, SKIPPED or NOT RUN; the CHANGELOG version-range check from 0.2.176 to package.json (a gap in the middle counts as a finding, report it, do not fix it); pointers to docs/provider-groundwork.md, docs/mixer-plan.md and docs/ui-pitfalls.md; known gaps; the owner's live-test list.
Carry over from the previous handoff every live-test item that is still unverified; do not drop any.
Live-test list for this batch: select a cut in the clip editor and press Left/Right (1 ms) and Shift+Left/Right (10 ms), then undo; Settings > Tag library: Save with an empty field returns to the default location and Reset stays disabled.
Open decisions to list: (1) HeyGen free was announced to end on 2026-11-30; the owner tests it live and decides whether to keep or remove it. (2) Another API needs more than a base URL: the API key has one slot (settingsStore) and AGENTS.md allows only :free models; the owner decides before any provider work. (3) The mixer: its modules are pure but unwired; MAX_MIX_VOICE_SECONDS is 600 while MAX_EDIT_SECONDS is 900; the owner decides the cap and whether to start.
READY TO COMMIT must give a separate git add line for docs/batch-20261206-3.md, docs/handoff.md, docs/provider-groundwork.md, docs/mixer-plan.md and docs/ui-pitfalls.md if not yet committed, because vship does not stage them.
