Batch ID: 20261206-6
Status: DONE 0.2.186-beta 2026-12-06

Mixer logic check. Four tasks in order; tasks 2 and 3 append to the file task 1 creates. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode rule 5), but a failed CHECK is not a failure of the batch: it is a finding.
This batch changes NO file in src/ and no existing test. It adds files under tools/ and docs/ only. No version bump, no CHANGELOG entry, no backup counter change. Because only tools/ and docs/ change, end the report after READY TO COMMIT with no vship line (Patch: NOT RUN).
Never edit mixCore.js, mixDuck.js, mixPlan.js, mixEngine.js or mixLoad.js to make a check pass. If a module disagrees with its own comment or test, paste the raw numbers and report it under Unsure.
Scripts are plain node (.mjs) and import the real modules from ../src/. No dependency, no network. Every number printed comes from a real run; never retype output.

## Task 1: mixDown numeric check and listening files
Files: tools/mixer-check.mjs (new), docs/mixer-check.md (new, at most 100 lines for the whole batch), output folder tools/mixer-check-out/ (WAV files, do not commit).
Step 0 (read-only, paste raw): grep -rn "mixer-check" tools docs (must find nothing, else halt); print src/mixCore.js mixDown completely with its parameter shape and return value; print DEFAULT_PARAMS and normalizeParams from src/mixPlan.js; print DEFAULT_DUCK, duckEnvelope and gainAtSample from src/mixDuck.js; print the first 60 lines of tests/mixCore.test.mjs to copy the call shape; print the units (seconds, samples, dB or linear) of every parameter you will use.
Step 1: create tools/mixer-check.mjs. Constants: RATE 16000, LENGTH 8 seconds. Synthetic voice: 440 Hz sine, amplitude 0.5, present only in [1,2) and [4,5) seconds, silence elsewhere. Synthetic music: 220 Hz sine, amplitude 0.4, 8 seconds, and a second music of 3 seconds for the loop check. Helper rms(samples, fromSec, toSec). Helper check(name, measured, expected, tolerance) that prints one line "PASS <name> measured=<m> expected=<e>" or "FAIL ..." and counts both. Use only parameter names that exist in DEFAULT_PARAMS and the real units; derive every expected value from the module's own constants and print the derivation in one comment line above the check. If a unit is unclear, print the evidence and mark that check UNSURE instead of guessing.
Checks (tolerance 5 percent unless noted):
  c1 voice only, no music: left equals right, and each equals the voice times the voice gain.
  c2 music without ducking: in a voice-silent window the music RMS equals 0.4/sqrt(2) times the music gain.
  c3 ducking on: the music RMS inside [1.3,1.8] is lower than in [2.8,3.8] by the duck gain from DEFAULT_DUCK (tolerance 10 percent); and the music is back to the undisturbed level within the release time after the voice stops (check the window starting at release time plus 0.2 s).
  c4 offset 0.5 s: music RMS in [0,0.4] is below 1e-6, and in [0.7,1.0] it is above 0.5 times the undisturbed level.
  c5 loop on, 3 s music, offset 0: RMS in [3.5,5.5] without voice overlap is above 0.5 times the undisturbed level; with loop off it is below 1e-6.
  c6 fade in 1 s: RMS in [0,0.2] is below 0.3 times the undisturbed level; fade out 1 s: RMS in [7.8,8.0] is below 0.3 times the undisturbed level.
  c7 peak: a voice of amplitude 1 plus music of amplitude 1 at full gains never exceeds 0.99 in the output.
  c8 stereo music (left 0.4 sine, right silence): the output left RMS is far above the right RMS; mono music gives equal channels.
  c9 sample-rate mismatch: call mixDown with music whose rate differs from the voice; paste what it does (throws, ignores or resamples) and mark INFO instead of PASS/FAIL.
  c10 determinism: two identical runs give byte-identical output.
  c11 empty music and empty voice: paste what happens (INFO).
Listening files, written with a small WAV writer inside the script (16-bit stereo, header written by hand) into tools/mixer-check-out/: voice-only.wav; voice-music.wav (no ducking, no fades); voice-music-ducked.wav (ducking on, fade in 1 s, fade out 1 s, offset 0.5 s); voice-music-loop.wav (3 s music looped, ducking on).
Step 2: run node tools/mixer-check.mjs; paste its full raw output. Create docs/mixer-check.md with a section "## Task 1 results": a table of check name, PASS/FAIL/INFO/UNSURE and the measured/expected numbers, the four file names with sizes (ls -l), and one line per FAIL saying what the numbers suggest (not a fix).
Step 3: node --check tools/mixer-check.mjs; npm test (unchanged count expected; paste the final counts). Wiring proof: not applicable (a dev tool); say so.

## Task 2: plan versus export parity (Depends on: 1)
Files: tools/mixer-parity.mjs (new), docs/mixer-check.md (append only).
Step 0 (read-only, paste raw): grep -n "docs/mixer-check.md" is not needed; instead confirm the file exists and has the Task 1 section, else halt. Print buildMixPlan, fadeValueAt, scheduleAt and peakBound from src/mixPlan.js with signatures and return shapes. grep -n "duck\|fadeValueAt\|scheduleAt\|buildMixPlan\|mixDown\|duckEnvelope" src/mixEngine.js src/mixCore.js and print the hits.
Step 1: answer in the doc, one line each with file:line: (a) does mixCore.js call buildMixPlan, fadeValueAt or scheduleAt, or does it compute its own fades and offsets? (b) does mixEngine.js use mixDuck.js duckEnvelope for live ducking, or something else, or no ducking? (c) does the live engine apply the same limiter as mixDown? (d) do both read the same parameter names?
Step 2: create tools/mixer-parity.mjs: with fade in 1 s, fade out 1 s, offset 0.5 s, loop on, 3 s constant music of value 0.5, silent voice, no ducking, 8 s mix: for the times 0, 0.25, 0.5, 0.75, 1.0, 1.5, 4, 7, 7.5, 7.9 seconds compute (a) the music gain the plan gives (via fadeValueAt or the real API from Step 0, multiplied by the music gain) and (b) the music gain mixDown actually applies (output sample divided by 0.5 times the music gain; if the output is stereo use the left channel). Print a table of time, plan gain, export gain, absolute difference, and the maximum difference. A maximum above 0.02 prints FAIL, otherwise PASS. If the plan API cannot produce a gain at an arbitrary time, print the evidence and mark UNSURE.
Step 3: run it; paste the raw output; append "## Task 2 results" to docs/mixer-check.md with the answers (a) to (d), the table and the verdict. node --check; npm test.

## Task 3: engine edge cases with the fake context (Depends on: 1)
Files: tools/mixer-engine-edge.mjs (new), docs/mixer-check.md (append only).
Step 0 (read-only, paste raw): print tests/mixEngine.test.mjs completely (the fake context) and createMixEngine's public methods with their signatures from src/mixEngine.js.
Step 1: create tools/mixer-engine-edge.mjs. Copy the test's fake context shape (do not import from the test). Run each scenario in its own try/catch and print "OK <scenario>" or "THROWS <scenario>: <message>" plus, for OK, the engine state afterwards (getState and getPosition): setPlan before load; play before load; load voice only then play, pause, play again; seek to -1; seek past the end; seek to the middle then getPosition; load a second time; load with music of a different rate; close then play; close twice; setOnEnd registered then replaced.
Step 2: run it; paste the raw output; append "## Task 3 results" to docs/mixer-check.md: a table of scenarios and results, and a list of every THROWS or surprising state with its message. State plainly that this proves call sequences on a fake, not real sound. node --check; npm test.

## Task 4: handoff [ALWAYS] (docs only)
File: docs/handoff.md, rewritten whole, max 80 lines, every AGENTS.md heading. Prove the limit with wc -l.
Include: the real npm test count; this batch's tasks marked DONE, SKIPPED, HALTED or NOT RUN; the CHANGELOG version-range check from 0.2.176 to package.json (a gap in the middle counts as a finding, report it, do not fix it); pointers to docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-check.md, docs/ui-pitfalls.md, docs/tests-audit.md and docs/chunk-rows-plan.md; known gaps; the owner's live-test list, carrying over every unverified item from the previous handoff.
Live-test list for this batch: listen to the four WAV files in tools/mixer-check-out/ with an external player: the music sits under the voice, ducks during the voice bursts and returns after them, fades in and out at the ends, starts 0.5 s late in the third file, repeats in the fourth. Delete the folder afterwards; it is not committed.
Open decisions to list: whatever the FAIL, UNSURE and INFO lines of docs/mixer-check.md show; the Mixer voice cap (600 s versus 900 s); MP3 export; the provider work; whether to delete the dead modules.
READY TO COMMIT: give separate git add lines for tools/mixer-check.mjs, tools/mixer-parity.mjs, tools/mixer-engine-edge.mjs, docs/mixer-check.md, docs/batch.md and docs/handoff.md. Say clearly that tools/mixer-check-out/ must NOT be added. No vship line.
