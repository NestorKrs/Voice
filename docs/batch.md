Batch ID: 20261213-2 Status: DONE 0.2.288-beta 2026-12-13

Mixer video follow-up: subtitles, playhead scrub offset, video loading, video panel controls, video audio in its lane, captions under the lanes, full screen. Six tasks in order. Halt on the first failure. Every design decision is made below. Do not ask. Read package.json first (expected 0.2.284-beta; package.json wins, report a difference). One PATCH bump at the end if any code task finished, one CHANGELOG entry with one "- " line per finished code task. Line numbers are stale: find code with grep, using the UI texts and names below. An anchor that does not match exactly once: halt and paste the raw output. .jsx and .css cannot be compiled here: print 6 context lines before and after each edit. No browser, video or audio here: say "unproven here" for every layout, pointer, playback, full screen and sound claim. No new dependency. Zero speech requests. Never log subtitle or chunk text, and never paste document text into a doc or report. Do not edit src/ClipEditor.jsx or clip editor modules, playerEngine.js, mixDuck.js, clipView.js or waveformPeaks.js (reuse them only). Reuse existing buttons, icons and sliders: same class names and markup, no lookalike copies. Existing tests may be retargeted only where they break because of a change named here; name each one. Any other new test failure halts the batch. At the start of Task 2, before editing, run npm test once and record the failing names as the baseline.

Task 1: video lane diagnosis (read-only)

Creates only docs/mixer-video-diagnosis.md (max 100 lines). Change nothing else. Do not run tests. Paste raw grep output and code. Answer each question in one line with file:line; write "Not found in code" or UNPROVEN where needed. Step 0: paste the version and the first "## " line of CHANGELOG.md. grep -rn for: "Full screen", "Replace video", "Export SRT", "Remove audio", "Duration", "requestFullscreen", "not-sfx", and the video element. a) Under "## Files": every source and test file that makes up the video panel, video lane, video load, subtitles and SRT export. b) Subtitles: where the cue text under the video is built and rendered, which state or prop feeds it, and why it no longer shows during playback. If git log is readable, name the change that broke it. c) Does Export SRT use the same cue source as the on-screen subtitle? d) Why does clicking S, M or L stop video and audio? (remount, changing key, effect dependency, object URL recreated, or other) e) How is the video's audio played (video element or mix engine), is it in the Download mix, and why does Remove audio do nothing while mute works? f) Playhead scrub: for Shift+drag (and plain drag), which element's rect turns the pointer X into time, and which element's width draws the playhead? Name the difference in px. Hint: in the owner's screenshot the drawn line agrees with the time readout, so check the pointer-to-time side first. g) How are full screen, the bottom player bar and the video element's controls wired now? h) Is the S/M/L choice saved, and where? Is there a size limit on video files? End with "## Root causes" (subtitle, size buttons, remove audio, playhead: each PROVEN or UNPROVEN with the exact line) and "## Proposal" (max 12 lines).

Task 2: subtitles and playhead offset. Depends on: 1

Files: the files Task 1 names for these two causes, src/MixerPanel.jsx, one new tests/mixerSubtitleScrub.test.mjs. Halt if more than 80 added lines in any source file. Fix only PROVEN causes. An UNPROVEN one: change nothing for it, write SKIPPED with the reason, and continue.

Subtitles: during playback the current cue shows directly under the video again, follows seek and pause, and is empty between cues. Fix the cause; do not build a second subtitle system.
Playhead: pointer to time uses the same box, origin and width that draw the playhead, for plain drag and Shift+drag, at any zoom and scroll. Keep what Shift does today.
Tests: cue lookup (before, inside, between, after cues) and pointer-to-time round trip (x to time to x, with a lane origin that is not 0 and a zoomed view), using a small pure helper if one is needed. Each test must be able to fail.
Task 3: video loading and video panel. Depends on: 1

Files: the video panel and load files Task 1 names, src/MixerPanel.jsx, src/App.css, one new tests/mixerVideoPanelSource.test.mjs. Halt if more than 150 added lines in any source file.

Loading: remove the video button beside the lanes and the second step with its Load video button. With no video, show one narrow dashed strip (about 32px wide) to the right of the lanes, as tall as the whole lane stack, holding only the word VIDEO written vertically. No icon, no other text in it. One click opens the file browser at once; dropping a file on it loads it at once. Keyboard: Enter or Space opens the browser. Accept the same types and show the same rejection reasons as today (reason in the status bar log and the strip's title). Once a video loads, the video panel takes the strip's place.
Title: the file name sits above the video, spanning the video's width, one line with ellipsis and the full name in title. Remove the file name row from below the video.
Size: replace S, M, L with one slider using the app's pill slider markup, continuous from the current S width to the current L width. It resizes while dragging and must not pause, restart or remount the video or audio (use the Task 1 cause). Save it where S/M/L was saved, if it was; map an old S/M/L value to its width.
Replace video: a round icon button with the double-arrow icon already used by the loop button, copied exactly, title and aria-label "Replace video". It is not a toggle and never looks active.
Full screen: a round icon button with the same class and SVG as the Text panel's full screen button, title and aria-label "Full screen".
Export SRT stays as it is.
Source tests: no S/M/L buttons, no Load video button, the strip's click and drop handlers, the slider, the two icon buttons' labels.
Task 4: video audio in the video lane, captions under lanes. Depends on: 3

Files: the video lane and audio files Task 1 names, src/MixerPanel.jsx, src/App.css, one new tests/mixerVideoLane.test.mjs. Halt if more than 180 added lines in any source file.

Waveform: the video lane draws the video's audio waveform, made the same way as the other lanes, placed at the video offset and following zoom and scroll. Decode once per loaded file. Files over 200 MB, or a decode failure, or no audio track: no waveform, the exact reason as text in the lane and in the status log; playback is unaffected.
Header: the VIDEO header gets the same mute button and volume slider as VOICE, SFX and MUSIC, plus the same X button as MUSIC, titled "Remove audio". Move the mute and slider state there; remove the volume row and the "Remove audio" text button from the video panel. The panel's remove-video control stays, moved into the button row with Replace and Full screen.
Remove audio: the video's audio is silent in preview, its waveform is cleared, and it is left out of Download mix if it was included there. The picture keeps playing. Loading or replacing a video brings audio back. Disabled with "No video audio." when there is none.
Captions under the VIDEO lane and under the MUSIC lane, outside the lane box: file name centred, one line with ellipsis; duration at the right edge (full file length, same time format as the video's Duration today). Nothing when the lane is empty. Remove the name and Duration from the VIDEO header and the name drawn inside the video lane. Offset stays in the header. VOICE and SFX are unchanged.
The playhead and Task 2's pointer mapping still line up after the new rows.
Tests: source checks for the header controls and captions; a pure or fake test that removed audio is silent and excluded from the mix.
Task 5: full screen with the app's own controls. Depends on: 3

Files: the video panel files Task 1 names, src/MixerPanel.jsx, src/App.jsx (only the class and wiring this needs), src/App.css, one new tests/mixerFullscreenSource.test.mjs. Halt if more than 90 added lines in any source file.

Do not build a second player bar. Request browser full screen on the app's root and add a class that shows only the video (as large as fits, aspect kept), the current subtitle under it, and the existing bottom player bar with its real buttons, seek and volume sliders. No native video controls.
A round full screen icon button (same as Task 3 step 5, title "Exit full screen") sits in a corner of the view. Esc also exits. Listen for fullscreenchange so the class is removed however full screen ends.
Space and Left/Right work as in the Mixer. Disabled bar buttons keep their reasons. Entering and leaving does not stop or restart playback.
If full screen is refused, show the reason in the status bar log and leave the layout unchanged.
Source tests: the root class, the fullscreenchange cleanup, no controls attribute on the video.
Task 6: handoff [ALWAYS] (docs only)

Files: docs/handoff.md (max 80 lines), docs/mixer-handoff.md (max 40 lines), edited in place; merge older lines if needed. Record Tasks 1 to 5 as DONE, SKIPPED, HALTED or NOT RUN, the real npm test summary, and this owner live-test list:

No video: the thin VIDEO strip is as tall as the lanes; one click opens the file browser; drag and drop loads with no second step.
Subtitles show under the video while playing, follow seeking; then check Export SRT against them.
Click, drag and Shift+drag put the playhead exactly under the mouse, also zoomed and scrolled.
Title above the video; the size slider resizes live without stopping sound or picture.
Replace and Full screen are round icons.
Video waveform shows in its lane; mute and volume work there; X silences it and clears the waveform; Download mix matches what you hear.
Video and music names are centred under their lanes, durations bottom right.
Full screen shows the app's own buttons and sliders and the subtitle; Esc and the icon both exit.
