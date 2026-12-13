Batch ID: 20261213-6
Status: DONE 0.2.294-beta 2026-12-13

Prepare for refactoring: a lint guard, the audit's real bugs, then a read-only speed and structure plan. Five tasks in order. Every decision is made below. Do not ask. No file splitting, moving or cleanup in this batch.

RULES: trust the code over the docs and over docs/audit-20261213.md; verify each audit claim with grep before acting on it. No new dependency. No speech requests.

## Task 1: undefined-name guard
Files: .oxlintrc.json (new, or extend the existing one without dropping settings).
Turn on browser and ES globals and set no-undef to error, for src. Change no source file. The sandbox cannot run lint: say so. The owner runs npm run lint and it may show real hits.

## Task 2: the two P1 fixes
Files: src/MixerPanel.jsx, src/main.jsx, one new ErrorBoundary component, tests.
a) Remove the two undefined setMixWarning calls. Keep showStatus and logEvent.
b) Wrap <App /> in a top-level error boundary that shows the error message and a Reload button, and logs the error to the console. It must not clear any storage.
Tests must fail on the current code.

## Task 3: the P2 bugs
Files: src/App.jsx, src/scheduler.js, src/settingsStore.js, tests.
a) A file drop also resets lastRunChunksRef and lastPlayheadRef.
b) A throwing pause report is logged with chunk number and error message only. The chunk stays ready.
c) clearKey returns true or false. On false show "Key could not be cleared." and keep the key shown as set. Never log the key.
Behaviour tests for b and c.

## Task 4: speed and refactor plan (read-only)
Only file created: docs/refactor-plan.md (max 200 lines). file:line and raw evidence; UNPROVEN where not proven.
S1) Every state update that happens per animation frame or per timer tick: playback, highlight, playhead, drag, zoom, video sync. For each: which component holds it and how much re-renders.
S2) Work done during render that could be cached (chunking, stats, peaks, sorting, cues), and every canvas redraw with its trigger.
S3) What could be lazy-loaded, and what it would save at startup.
S4) For App.jsx, MixerPanel.jsx and ClipEditor.jsx: a map of responsibilities, shared refs and state, and the clean cut lines.
S5) Every source-text test that would break on a move. Say which can become behaviour tests of a pure module.
PLAN: speed tasks first, ranked by expected gain, each with how the owner measures it. Then extractions, one per task, moves without behaviour change, safest first, each with its tests and risk. No big-bang rewrite.

## Task 5: handoff [ALWAYS] (docs only)
Update docs/handoff.md (max 80 lines); prove with wc -l.

Bookkeeping once: one PATCH bump, one CHANGELOG line per finished code task, backup counter +1, set this file's Status line.
End with the vship line "Undefined-name guard, audit P1 and P2 fixes, refactor plan".
