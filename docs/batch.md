Batch ID: 20261213-8
Status: DONE 0.2.297-beta 2026-12-13

Speed, part 2: clip editor and reader, then the refactoring handoff. Five tasks in order. Read docs/refactor-plan.md first and verify each claim in the code. Do not ask. No file splitting or cleanup. Behaviour and looks stay identical.

RULES: save the review before-copies before the first edit. Every identifier declared before use. Retarget tests only when they break, and name each. Speed is UNPROVEN in the sandbox. A part whose claim is not true in the code is skipped with evidence, not a halt.

## Task 1: clip editor playback
Files: src/ClipEditor.jsx, src/App.css, tests.
While a clip or the whole audio plays, the playhead moves every animation frame without redrawing the waveform canvas and without a React render (ref-driven layer or element). Timer text updates through a ref. React position state updates at most every 250 ms, and at once on play, pause, stop and seek. Loop, clip end, M-key cuts and follow-when-zoomed use the live player position, never the throttled state. The playhead looks the same.

## Task 2: clip editor drags (Depends on: 1)
Files: src/ClipEditor.jsx, tests.
Scrub, marker drag, fade drag, pan and wheel zoom apply at most one update per animation frame with the latest value. No wheel movement is lost. Pointer up commits the exact final value with one undo step as today. Pending frames are cancelled on unmount and audio change.

## Task 3: reader chunk rows
Files: src/App.jsx, one new row component, tests.
Make each chunk row a memoized component fed by primitive props and stable handlers, so a player tick re-renders only the active row (and the previous one when it changes). docs/chunk-rows-plan.md is old: use it as a hint only. Same markup, classes, titles, buttons and click behaviour.

## Task 4: refactoring handoff (docs only) [ALWAYS]
Create docs/refactor-handoff.md (max 100 lines), written for someone who has never seen this project:
- Goal and current version.
- Rules: speed or behaviour changes are never mixed with cleanup; extractions move code without changing it; one extraction per task; no big-bang rewrite; owner tests live between batches in the built app.
- Done so far, per batch, with what is only source-tested.
- Speed items left, ranked, including anything deferred (App progress subscription, lazy loading) and why.
- Extraction plan E1 to E4: what moves, to which new file, the tests at risk, the risk level, in order.
- Source-text tests: how many read App.jsx, MixerPanel.jsx and ClipEditor.jsx now, and how to retarget them without weakening them.
- Open audit leftovers (duplicate reset block, studioTabs.js, stale doc versions).
- How to run: the owner's voice script (start and restart serve the build, dev is the dev server).
- The exact next step.
State that every later refactor task updates this file.

## Task 5: handoff [ALWAYS] (docs only)
Update docs/handoff.md (max 80 lines), link docs/refactor-handoff.md. Live list: clip editor playhead, loop, M-key cut position, zoom, marker and fade drags, undo; reader highlight, progress bar, row click, Retry, Pause/Resume, download icon.

Bookkeeping once: one PATCH bump, CHANGELOG lines, backup counter +1, set the Status line.
End with the vship line "Clip editor and reader: fewer redraws; refactoring handoff".
