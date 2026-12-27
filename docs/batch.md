Batch ID: 20261227-7
Status: READY

Make the test suite green again without undoing the new Mixer work. Four tasks in order. Halt on the first failed step (Batch mode halt rule), with ONE exception: the tests that already fail when this batch starts are the expected baseline and are NOT a reason to halt. A test NAME that newly fails because of your edit is.
Last known: 0.2.378-beta, 2686 tests, 2563 pass, 123 fail. Read package.json first; if the version is higher, use it and say so. Uncommitted work is in the tree: keep all of it.
The six-track Mixer and its one-line headers (mute, Duck, Loop, volume) are intended. Never restore an old layout or an old control to satisfy an old test.
Line numbers are stale: find code with grep. .jsx and .css cannot be compiled here. Sound, layout and drag cannot be proven here. No new dependency. Zero speech requests. Never delete a test or a test file, never skip or todo a test, never loosen an assertion so that it cannot fail. Leave m3.tmp.mjs, .syncthing*.tmp, docs/evidence/ and docs/reference/ alone.
Every design decision is made below. Do not ask.

## Task 1: baseline and triage (docs only)
Files: docs/test-triage.md (new). Change no code and no test.
1. Run: npm test > /tmp/voice-test-before.txt 2>&1
2. Paste the tests / pass / fail summary lines, then every unique failing test name with its test file. Keep the /tmp file until Task 3 ends.
3. A test file that fails to load (for example a missing export such as drawMusicLane in src/mixerDraw.js) hides its tests. List it as one row and mark it LOAD.
4. Give every failure exactly one class, with proof:
 STALE: the thing it checks was deliberately replaced. Proof is a written line (CHANGELOG, docs/mixer-repair.md, the six-track plan, docs/batch history, docs/handoff.md) AND the grep of the replacement in src.
 REGRESSION: the behaviour should still exist and is missing or broken. Proof is the failing assertion and the src code.
 UNCLEAR: no written proof either way, including any feature that simply disappeared (check at least: box select, the 4 pixel drag threshold, double-click offset reset, grab cursors, row button titles, combined voice+video duck).
"The code no longer does it" is not proof of STALE.
5. In docs/test-triage.md: one line per failure (name, file, class, proof), then totals per class. Group identical causes under one heading.

## Task 2: retarget STALE tests
Depends on: 1
Files: only the tests/*.test.mjs files that hold a STALE row.
1. You ARE allowed to edit existing tests here, for STALE rows only.
2. Rewrite each broken assertion to check the NEW behaviour, and where an old element was removed also assert its absence. Each assertion must be able to fail.
3. If the new behaviour cannot be found in src, the row is not STALE: move it to UNCLEAR and leave the test as it is.
4. For a LOAD row that is STALE, keep every test in the file that still has a live target and retarget it; a test with no live target moves to UNCLEAR.
5. Run npm test. Name every changed test. No newly failing test name is allowed; tests that become visible because a file now loads are listed separately and classed by the Task 1 rules.

## Task 3: fix REGRESSION rows
Depends on: 1
Files: only the files a REGRESSION row proves, from this list: src/MixerPanel.jsx, src/mixClips.js, src/mixEngine.js, src/mixSession.js, src/mixStore.js, src/mixSaveV2.js, src/mixerDraw.js, src/mixerGestures.js, src/AudioLibrary.jsx, src/App.css.
1. Make the smallest fix per cause. Do not edit the test to fit the code.
2. Halt if a fix needs more than 80 added lines in one file. A fix that needs a file outside the list is not done: move the row to UNCLEAR.
3. Run node --check on changed .js files and npm test. No newly failing test name is allowed.
4. Print 6 context lines before and after each .jsx and .css edit, and the grep wiring proof for every helper you add or reconnect.

## Task 4: handoff [ALWAYS] (docs only)
Files: docs/test-triage.md, docs/handoff.md (max 80 lines), docs/clip-editor-handoff.md only if clip editor code changed.
1. Update docs/test-triage.md: what was fixed, what still fails.
2. End it with "## Questions for the owner": one plain-language question per UNCLEAR cause, saying what the user would see in the app and the choice "restore it" or "drop it". No test names in the question itself.
3. In docs/handoff.md record the real test totals before and after. If anything still fails, write that vship will stop.
4. Bookkeeping: one PATCH bump, CHANGELOG line and counter +1 only if Task 3 changed code; otherwise none.
5. In the report, list the owner's live checks for every Task 3 fix, step by step, and repeat the owner questions in full.
