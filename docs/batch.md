Batch ID: 20261213-12
Status: DONE 0.2.306-beta 2026-12-13

Hygiene and speed, part 1: one shared idle-reset helper in App.jsx, then stop App re-rendering about 4 times a second while playing. Four tasks in order. Dependencies: task 2 needs 1; task 3 needs 1 and 2. Halt on the first failure. Every design decision is made below. Do not ask.
Read docs/refactor-handoff.md, docs/handoff.md and docs/chunk-rows-plan.md first and trust the code where docs differ. Read package.json first; expected version 0.2.305-beta, if it differs say so and use the real one. One PATCH bump at the end if a code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and speed cannot be measured here: say so in every report line that concerns them. No new dependency. Zero speech requests.
Do not edit src/ClipEditor.jsx, src/MixerPanel.jsx, src/mixerGestures.js, src/playerEngine.js, src/playerCore.js, src/scheduler.js or any CSS. Tasks 2 and 3 may edit src/App.jsx; no other task may.

RULES
- One reason per task. A speed change never ships with cleanup; Task 2 changes no behaviour, Task 3 changes no look.
- Task 2 is a pure move of identical code. If two copies differ by even one field, halt and list the difference.
- Every new helper is declared before first use and used at least once. No dead exports.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new name with the same assertions and strictness, and name it in the report. Never weaken or delete one.
- Behaviour, strings and looks stay identical.

## Task 1: map the idle resets and the progress consumers (read-only)
Create only docs/app-progress-map.md (max 90 lines). Change nothing else. Do not run tests.
A) Idle reset. grep src/App.jsx for "state: 'idle'", setSchedState, resetForNewText. For every inlined idle reset: handler name, declaration line, the full object literal pasted raw, and the statements right before and after it. Then say whether all copies are byte-identical. If they differ, list each difference.
B) Progress. grep src/App.jsx and src/playerEngine.js for playerState, setPlayerState, onChange, position, duration, activeRowIndex, timeupdate. List:
 1. Where the engine reports a state change to App and how App stores it (line, declaration kind).
 2. Every place in App.jsx that reads playerState.position or playerState.duration, with the enclosing component or handler.
 3. Every place that reads other playerState fields (index, status, total, rate, volume) and which of them change at a chunk boundary versus during a chunk.
 4. Every effect whose dependency list contains playerState or one of its fields, with the exact list.
 5. Which components are module-level (memo or not) and which are inline JSX in App.
 6. How often the engine reports a state change while a chunk is playing, with the proving code line.
C) Tests. List every test that names playerState, the seek bar, the time labels or ChunkRow in a slice.
D) End with "## Proposal" (max 12 lines): the idle-reset helper's name, placement and exact signature; and the set of progress consumers that can read the position without App re-rendering. Report any consumer that is NOT a display only (a handler, scheduler wire or highlight that needs the position inside App).

## Task 2: shared idle-reset helper (cleanup only)
Depends on: 1
Files: src/App.jsx, existing tests only where the move breaks them (expect resetPathsSource, staleNotesSource, dropResetAndClearKeySource and any other source scan that slices these handlers).
Step 0: print the Proposal from docs/app-progress-map.md. Halt if part A shows the copies differ, or if the helper would have to be declared below its first use.
1. Before the first edit copy src/App.jsx and every test you may retarget to /tmp and paste ls -l. No copies, no edit.
2. Run npm test and record the baseline.
3. Add the helper named in the Proposal as a component-level const, 2-space indent, directly above `const panelClass =` unless the Proposal names a better anchor above its first use. It contains exactly the copied statements. No hooks inside it unless a copy already calls only setters.
4. Replace each inlined copy with one call. Keep every neighbouring statement, order and string unchanged. resetForNewText keeps its own other work and calls the helper for the idle part.
5. Run the App.jsx duplicate check (expect only chunks and commit), print 6 context lines around each edit, and prove each handler's start and end line before and after.
6. Retarget only the source scans the move breaks, same assertions, and name each.
7. Add one source-scan test: the helper is defined once, called at every former site, and no inlined idle object literal remains outside it.
8. node --check changed .js/.mjs files, npm test, grep proof of definition and every use.

## Task 3: stop App re-rendering on every position tick (speed only)
Depends on: 1, 2
Files: src/progressStore.js (new), tests/progressStore.test.mjs (new), src/App.jsx, existing tests only where the change breaks them.
Step 0: print the Proposal and parts B.2 to B.6 of docs/app-progress-map.md. Halt and paste the evidence if any of these holds: a position reader other than a display (seek bar, time labels, active chunk row progress) exists inside a handler or effect that needs it as React state; the engine does not report position and boundary changes separately and the split cannot be done in App's own onChange handler without editing playerEngine.js; more than 90 lines would be added to src/App.jsx.
Design (final):
a) src/progressStore.js is pure, no React, no DOM, no module-level mutable state. Export createProgressStore() returning { get, set, subscribe }. get returns the current { position, duration } snapshot, the same object until set changes a value (useSyncExternalStore needs a stable snapshot). set(next) ignores non-finite values, does nothing when position and duration are unchanged, otherwise replaces the snapshot and calls every subscriber once. subscribe(fn) returns an unsubscribe and is idempotent.
b) App creates one store in a ref (created once). App's existing engine onChange handler writes position and duration into the store on every report, and calls setPlayerState only when a field other than position changed (index, status, total, rate, volume, error or whatever B.3 lists), or when duration changed. A position-only report never calls setPlayerState. The state kept in playerState stays the source for every handler and effect as today; the position there may be stale during a chunk, so every reader that B.2 marked as a handler or effect must read the store snapshot instead if it needs the live value. If B.2 shows none, say so.
c) The seek bar value, the elapsed and remaining time labels and the active chunk row's progress read the store through useSyncExternalStore in small module-level components (memoized, primitive props). The inactive chunk rows get no position at all. Markup, classes, titles and aria text stay identical.
d) Seeking, Stop, Previous, Next, jumpToChunk, Space and the arrow keys behave as today. The scheduler wires, the highlight loop and the clip editor and Mixer bars are not touched.
e) Never commit a stale position back: Stop resets the store to position 0 through the same path the engine report uses.
Tests, tests/progressStore.test.mjs, all values hand-computed: initial snapshot; set changes notify once; setting equal values notifies nobody and keeps the same snapshot object; non-finite values ignored; unsubscribe stops calls; subscribing twice with the same function and unsubscribing once leaves it subscribed exactly once per the idempotent rule; two subscribers both notified. Plus one source-scan test: the engine onChange handler contains the store write and a guard that skips setPlayerState on a position-only report; the seek bar, time labels and active row use the store hook; the inactive rows receive no position prop. Each assertion must be able to fail.
Then node --check, the duplicate check, 6 context lines per edit, npm test, wiring proof (definition, import, creation, write, every subscriber). Say plainly that the render count and smoothness are UNPROVEN here and name how the owner checks them (React DevTools Profiler, commits per second while playing, before and after).

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines, edit in place): add this batch to the done list with line counts before and after for src/App.jsx, the helper's name and call count, the new store and test counts; move the speed item "App progress subscription" and the "Duplicate reset block" leftover to done or to what remains; keep E3 as playhead and trim done, fade drag and music drag left; update the source-text test counts by re-running the grep by file name; set the next step to "owner live check, then fade drag as its own batch, then E4 last".
2. docs/handoff.md (max 80 lines, edit in place): version line, the Verified count from the real npm test, this batch's status per task (DONE, SKIPPED, HALTED or NOT RUN), pointer to docs/app-progress-map.md, and the live list: the seek bar, elapsed and remaining time and the active row progress move smoothly while playing; Stop, Previous, Next, click on a chunk row, Space and the arrow keys behave as before; seeking while paused shows the right time; the highlight, the Requests counter and the scheduler are unchanged; changing provider, voice or text resets the bar to 0; React DevTools Profiler shows far fewer App commits per second while playing; console open with no errors. Plus the carried-over live list for the trim drag from batch 20261213-11.
3. Prove the limits with wc -l.

Bookkeeping once at the end: one PATCH bump if a code task finished (task 1 and 4 add none); one CHANGELOG entry with one "- " line per finished code task; backup counter +1 (re-read docs/backup-log.md first); docs/mixer-plan.md untouched.
BACKUP DUE goes at the top of the report if the counter is 3 or more.
The report ends with the vship line "Refactor: shared idle reset and position store for the player progress" and the vdocs line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md and docs/app-progress-map.md.
