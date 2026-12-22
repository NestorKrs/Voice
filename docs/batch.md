Batch ID: 20261222-1
Status: DONE 0.2.363-beta 2026-12-22

Part buttons, clip editor lane header, Mixer lane layout and two count bugs. Six tasks in order. Tasks 2, 3, 4 and 5 need 1; task 3 also needs 2. Every design decision is made below. Do not ask. Halt on the first failure.
Start version: read package.json first (expected 0.2.362-beta; if different, report it and use the file). One PATCH bump at the end if any code task finished.
Line numbers are stale: find code with grep. Step 0 greps locate code, so several hits are normal there; an edit anchor must match exactly once.
.jsx and .css cannot be compiled here: print 6 context lines before and after each edit and re-read them. Layout, scroll, hover and sound cannot be proven here: say so. No new dependency. Zero speech requests.
Do not edit: speechClient, scheduler, audioCache, playerEngine, mix engine and mix render modules. Reading their state is allowed.
Code hygiene: one component per job, reused, never copied; delete markup, CSS, handlers and imports your change makes dead; no unused names; no new !important; pure logic in src/*.js with its own test. Retarget an existing test only where it checks something this batch changes, and name it.
Wiring proof: for each new module or component, paste grep lines showing the APP code that imports and renders or calls it. A test import is not proof.

## Task 1: read-only diagnosis
Only file created: docs/parts-lanes-diagnosis.md (max 100 lines). Change nothing else. Do not run tests. Raw grep output and code; one answer line each with file:line; UNPROVEN where the code does not prove it; smallest fix in max 3 lines with the files needed.
a) The Part buttons under Script (no labels, cramped) and the ones in Clip editor and Mixer: which components render each? What data says a part is not generated, generating, ready, failed or active? Why do parts look enabled or dim without matching what is generated?
b) Clip editor, one part selected: the info line reads "Part 6 of 1". Which count is passed?
c) Same view: the sentence cut button reports "Cut 0 of 1 sentences" on a part with many sentences. Trace the text and sentence list it receives. Is it the same cause as b?
d) Mixer: SFX rows are cut off inside the lane, and the music clip does not fill its lane while the voice wave does. Which heights, offsets and label or handle strips cause this?

## Task 2: one Part row everywhere (Depends on: 1)
Step 0: print answer a. Files: the Part button component (reuse src/ChunkStrip.jsx if it fits), src/scopeParts.js, the files answer a names, src/App.jsx, src/ClipEditor.jsx, src/MixerPanel.jsx, src/App.css, tests. Halt if more than 150 added lines in any one file.
1. Script, Clip editor and Mixer render the same component. Every button shows "Part N", same size.
2. One row only, never wrapping, no visible button shrinking or clipped text. While the pointer is over the row, the mouse wheel scrolls it left and right and the page does not scroll (native wheel listener with passive: false, removed on unmount). Trackpad sideways scroll still works.
3. States, computed in a pure function in src/scopeParts.js from real app state:
   not generated: dim text, no fill;
   generating: teal border that pulses (static when reduced motion is set);
   ready: normal text with a small teal dot;
   failed: #ff6f6f border;
   active (the part shown or playing): teal fill and border, on top of its other state.
   "Ready" means audio for that part is available now with current text, provider and voice.
4. When the active part changes, the row scrolls it into view without scrolling the page.
5. Click behaviour stays: Script jumps as it does now; Clip editor and Mixer load ready parts and disable the others.
6. Hover hint is "Part N" only. No sentence such as "Part 8 of 56, ready. Click to jump." Keep the state in the aria-label. Extend tests/hoverHints.test.mjs or add a test so this built title is covered.
Tests: pure state function for every state and active combined with ready and generating; source scan that all three places use the component. Then npm test.

## Task 3: start at Part 1, placement and counts (Depends on: 1, 2)
Step 0: print answers b and c, and grep the "All" scope and the too long to edit message.
Files: src/scopeParts.js, src/ClipEditor.jsx, src/MixerPanel.jsx, src/App.jsx, src/App.css, src/sentenceCuts.js, src/clipEditorLoad.js only if named by b or c, tests. Halt if more than 100 added lines in any one file.
1. Remove the "All" button and the joined scope from Clip editor and Mixer, with the code that only served it. Downloads elsewhere that join all parts stay.
2. Clip editor and Mixer open on Part 1. If Part 1 has no audio, open on the first ready part. A part the user picked stays picked while switching views.
3. Mixer: the Part row leaves the head next to Download and sits at the bottom of the Mixer, directly above the audio library bar. Opening the library pushes the row up; it is never covered. Clip editor keeps its row at the bottom.
4. Info line shows the real total: "Part 6 of 56".
5. Sentence cut: it receives the full text of the shown part and finds every sentence in it. Fix only what answer c proves. A boundary without a real pause still gets no cut.
Tests: default part choice (Part 1 ready, not ready, none ready); total count; a three-sentence part with three pauses gives M = 3. Each must be able to fail. Then npm test.

## Task 4: clip editor Voice lane header (Depends on: 1)
The previous batch put the tools in the panel head. They belong in the LANE header, under the label VOICE, exactly like a Mixer lane.
Files: src/ClipEditor.jsx, src/MixerPanel.jsx, a shared lane header component, src/App.jsx only to pass the existing volume value and handler, src/App.css, tests. Halt if more than 120 added lines in any one file.
1. Extract the Mixer lane header (label, mute button, volume slider with percent, button row) into one component and use it in both, with no visual change in the Mixer.
2. Clip editor Voice lane header: row 1 mute and volume; row 2 loop, the two following tool buttons and delete. Same handlers, titles and disabled rules. Time stays under them. Nothing of these remains in the panel head; Download and SRT stay there.
3. The volume slider uses the existing player volume state and handler, so it and the bottom slider always show the same value. No second volume value.
4. Mute silences clip editor playback only and restores the previous level when pressed again. Downloads are not affected.
5. The waveform stays aligned with the ruler and is at least as tall as the header content.
Tests: source scan that the tools are inside the lane header and not in the panel head, and that both panels use the component. Then npm test.

## Task 5: Mixer lane layout (Depends on: 1)
Step 0: print answer d. Files: src/MixerPanel.jsx, the Mixer lane components answer d names, src/App.css, tests. Halt if more than 80 added lines in any one file.
1. Voice, SFX and Music lanes have the same outer height, taken from one CSS variable. Voice is the reference and does not change.
2. SFX: exactly two rows, each half the lane, together filling it. Each clip fills its row's full height; waveform, name and handles stay inside, nothing cut off or overlapping.
3. Music: the clip fills the full lane height like the voice wave. File name and length are drawn inside the clip (name top left, length bottom right) and the handles over it, not in extra strips that shrink the wave.
4. Empty-lane drop text stays centred. Trim, fade, drag and drop keep working: their hit areas follow the new heights (check any pixel constants).
Tests: pure tests for any row math; source scan for the single height variable. Then npm test.

## Task 6: handoff [ALWAYS] (docs only)
Files: docs/handoff.md (max 80 lines), docs/clip-editor-handoff.md (max 100 lines), docs/lessons.md (max 20 lines).
1. Record finished, skipped and halted tasks, real npm test counts, known gaps and the owner live-test list below.

Owner live-test list:
1. Script, Clip editor, Mixer: one row of "Part N" buttons; the wheel scrolls it; the page stays still.
2. Press Narrate on long text: not generated, generating, ready and active parts are easy to tell apart and change live.
3. Clip editor and Mixer open on Part 1 (or the first ready one); no "All"; no "too long" message.
4. Open the Mixer audio library: the Part row moves up and stays usable.
5. Info line shows the right total; sentence cut reports more than 1 sentence; no word is split.
6. Voice lane header has mute, volume and tools; both volume sliders move together; mute restores.
7. Mixer: two SFX rows fit; music fills its lane like voice; trim, fade and drag still work.
8. Hovering a part shows only "Part N".
