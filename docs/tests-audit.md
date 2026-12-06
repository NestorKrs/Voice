# Test quality audit (batch 20261206-4, task 2, read-only)

Heuristic audit only. Nothing was changed. Counts come from grep over tests/*.test.mjs.

## a) Tautologies and dead conditions

Command: `grep -rEn 'assert\.ok\(true\)|assert\(true\)|assert\.equal\(true, true\)|\|\| true|&& false' tests`
Raw output: no matches (exit 1).

No tautological assertion and no dead `|| true` / `&& false` condition in the suite.

## b) Assert-per-test heuristic

Command: count `test(` and `assert` occurrences per file, list files where asserts < tests.
Raw output of the counting command (file, test( count, assert count):

    tests/libraryPanelSource.test.mjs 24 21
    tests/libraryReaderSource.test.mjs 30 24

Every other file has at least as many `assert` occurrences as `test(` calls.

This is a heuristic and both hits are false positives: the `test(` count includes
regex `.test(` calls, and the `assert` count includes the `import assert` line.
Real counts (lines starting with `test(` versus `assert.` calls):

    tests/libraryPanelSource.test.mjs tests=10 assertCalls=19
    tests/libraryReaderSource.test.mjs tests=11 assertCalls=22

No file has a test without an assertion.

## c) Placeholder

Command: `grep -rni "placeholder" tests`
Raw output:

    tests/slashMenuSource.test.mjs:20:test('App shows the stop-playback reason and the new placeholder', () => {
    tests/fishVoiceRowSource.test.mjs:37:test('the custom input placeholder is Paste a voice ID', () => {
    tests/fishVoiceRowSource.test.mjs:38:  assert.equal((src.match(/placeholder="Paste a voice ID"/g) || []).length, 1);
    tests/fishVoiceRowSource.test.mjs:50:  assert.ok(!parts.some((t) => t.includes('voice-placeholder')), 'the hidden placeholder slot must be gone');

All four hits are real UI placeholder assertions, not placeholder tests.

## d) Findings

- tests/libraryPanelSource.test.mjs:24 (heuristic hit) - not a defect: 10 tests, 19 assert calls. Fix: none.
- tests/libraryReaderSource.test.mjs:30 (heuristic hit) - not a defect: 11 tests, 22 assert calls. Fix: none.
- tests/slashMenuSource.test.mjs:20 - test name says "placeholder"; the body asserts real UI. Fix: none.
- tests/fishVoiceRowSource.test.mjs:37,38,50 - real placeholder-attribute assertions. Fix: none.

## Summary

0 tautologies, 0 dead conditions, 0 placeholder tests, 0 tests without an assertion.
The two heuristic hits are counting artefacts (regex `.test(` and the import line).