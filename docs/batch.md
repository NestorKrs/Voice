Batch ID: 20261206-12
Status: DONE 0.2.191-beta 2026-12-06

Mixer timeline repair. Three tasks in order. Task 2 needs task 1. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode rule 5).
Line numbers are stale: always find code with grep. MixerPanel.jsx and App.css cannot be compiled here: the owner's vship build is the real check. For every .jsx and .css edit print 6 context lines before and after and re-read them for unbalanced braces.
Never edit mixCore.js, mixDuck.js, mixPlan.js, mixLoad.js, mixExport.js, mixEngine.js, waveformPeaks.js or clipView.js. Zero speech requests, no dependency, no localStorage key. Export WAV is NOT in this batch.

Problem (owner's screenshot at 0.2.190-beta, a Chunk 1 is generated): the Voice select is empty and the VOICE lane says "No voice loaded." so the auto-load on open did not run; the ruler row is empty; the playhead is a line at the far left of the panel running the full height, not over the lanes; the lanes stay 96px with a big empty area below; Mute, Duck and Loop are plain checkboxes; Play/Pause is a text button.

## Task 1: voice auto-load (read-only diagnosis first, then fix)
Files: src/MixerPanel.jsx, tests/mixerAutoloadSource.test.mjs (new).
Step 0 (read-only, paste raw): print MixerPanel.jsx completely; the JSX where App.jsx renders MixerPanel with every prop; scopeOptions as computed in App.jsx and the ready-run condition; grep -n "useEffect" src/MixerPanel.jsx and print the auto-select effect with its dependency array. Answer in lines: (a) is scopeOptions non-empty when the panel mounts, (b) which value does the select hold on mount, (c) does the auto-select effect run on mount and what does it call, (d) is the loader called and does it throw or return, (e) root cause and failure layer.
Step 1: fix ONLY that root cause. Expected outcome: on mount with a non-empty scopeOptions, the first option is selected and loaded once; the select shows its label; "Voice: m:ss.mmm" appears; the VOICE lane gets its waveform. If scopeOptions is empty at mount, halt and paste the evidence.
Step 2: tests/mixerAutoloadSource.test.mjs: assert the effect selects scopeOptions[0] when no scope is selected, calls the loader, and the select value is bound to the selected scope. Each assertion must be able to fail.
Step 3: node --check on the test; npm test; context lines; wiring proof.

## Task 2: timeline visuals and control look (Depends on: 1)
Files: src/MixerPanel.jsx, src/App.css, tests/mixerVisualSource.test.mjs (new).
Step 0 (read-only, paste raw): print the Select all switch markup and the editor transport buttons (Play/Pause and Stop, icon and class) from src/ClipEditor.jsx; print the current .mixer-* CSS and the editor ruler and playhead CSS; print how ClipEditor draws its ruler ticks.
Step 1: Playhead: positioned inside a wrapper that spans ONLY the lanes column (left edge = lane left edge, height = both lanes plus the ruler), at left = position / duration * lane width; hidden when no voice is loaded. It must not start at the panel edge.
Step 2: Ruler: draw tick marks and m:ss labels across the lane width on a canvas, using the same tick spacing approach as the editor; with no voice show nothing.
Step 3: Lanes fill the timeline: the timeline is a flex column with flex 1; the two track rows share the height equally (min 96px, max 220px each, centred as a block, no stretching past the max); the empty area below disappears.
Step 4: Controls: Mute, Duck and Loop use the exact Select all switch markup and classes (write type={'checkbox'} as in the clip editor if a source test forbids the literal); Play/Pause and Stop use the editor transport classes and icons (Play toggles to pause icon while playing); keep their disabled reason "Load a voice first."; keep the Mute label text "Mute".
Step 5: tests/mixerVisualSource.test.mjs: assert the playhead lives inside the lanes wrapper, a ruler canvas exists, the switch class is used for Mute, Duck and Loop, the transport classes are used, and no bare checkbox input remains outside the switch markup. Each assertion must be able to fail.
Step 6: node --check on the test; npm test; context lines; wiring proof.

## Task 3: handoff [ALWAYS] (docs only)
File: docs/handoff.md, rewritten whole, max 80 lines, every AGENTS.md heading. Prove the limit with wc -l.
Include: real npm test count; tasks DONE, SKIPPED, HALTED or NOT RUN; CHANGELOG version-range check 0.2.176 to package.json (a gap or a duplicate entry counts as a finding, report it, do not fix it); the backup-log counter value read from disk; pointers to docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-check.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md; known gaps (including that docs/codebase-map.md still lists mixCore, mixEngine and mixLoad as unwired); every unverified item carried over.
Live-test list: open the Mixer with a generated chunk: the select shows Chunk 1 and the voice length, the VOICE lane shows its waveform, the ruler shows ticks and times; the playhead sits over the lanes only; the lanes fill the height; Mute, Duck and Loop are switches; choose music: its waveform appears; drag it: Offset follows; Play previews; the music dips about 12 dB under the voice; closing the Mixer stops the sound; the Requests counter never changes.
Bookkeeping: one PATCH bump, one CHANGELOG line per finished task 1 to 2, counter +1 after re-reading docs/backup-log.md (if the patch tool cannot match the Counter line, stop and report the on-disk value), one line under ## Status in docs/mixer-plan.md.
Next batch: 20261206-13 (Export WAV and handoff). It needs this batch tasks 1 and 2 DONE.
READY TO COMMIT gives a separate git add line for docs/batch.md, docs/handoff.md, docs/mixer-plan.md. The report ends with the vship line "Mixer: voice auto-load fix, ruler, playhead and control look".
