Batch ID: 20261213-4
Status: READY

Mixer video polish: playhead end, icon rows, SRT export, subtitle scaling, video header icons, fullscreen. Six tasks in order. Dependencies: tasks 2 to 5 need 1; task 5 needs 4. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode halt rule).
Start version: read package.json first; the bump at the end is that version plus one PATCH if any code task finished.
Line numbers are stale: find code with grep. .jsx and .css cannot be compiled here: the owner's vship build is the real check. For every .jsx and .css edit print 6 context lines before and after and re-read them for unbalanced braces. Drawing, layout, video playback, fullscreen and audio cannot be proven here: say so in every report line that concerns them. Retarget only existing tests that break, rewriting each to the NEW state, and name every one.
Files that may be edited in tasks 2 to 5: src/MixerPanel.jsx, src/App.css, the video component or module files that task 1 names in its Proposal, src/shortcuts.js and README.md (task 4 only, shortcut entry), src/App.jsx (task 4 only, the one Ctrl+Shift+Space routing named there). Never edit src/ClipEditor.jsx or any clip editor module, mixEngine.js, mixPlan.js, mixCore.js, mixExport.js, clipView.js, waveformPeaks.js, projectStore.js, playerEngine.js. New test files are additive. The Mixer makes ZERO speech requests. No new dependency. With no video loaded, behaviour and the exported file are identical to now.
UNITS RULE (hard): all Mixer view values are SAMPLES. Pixel and layout changes never recompute the view.
Baseline: Task 1 records which tests already fail; any NEW failure halts the batch.
Temporary files: /tmp only, deleted afterwards, raw output pasted.
Bookkeeping once at the end: one PATCH bump if a code task finished; one CHANGELOG entry with one "- " line per finished code task (tasks 2 to 5); backup counter +1 (re-read docs/backup-log.md first); docs/mixer-plan.md "## Status" one line per finished task (append only; merge older lines with semicolons if it would exceed 80 lines).
The report ends with the vship line "Mixer video: playhead end, SRT fix, subtitle scaling, video header icons, fullscreen".

## Task 1: diagnosis (read-only)
Only file created: docs/mixer-video-diagnosis.md (max 110 lines). Change nothing else. npm test once, unfiltered, failing names or "none" plus total under "## Baseline". Raw code, one answer line each with file:line; UNPROVEN where not proven.
Step 0 (each check on its own line, absence checks followed by `; echo "<label>-exit=$?"`): grep -rln "Export SRT" src (must hit, else halt); grep -rn "No voice text to export" src (must hit, else halt); grep -rn "mixer-playhead" src/MixerPanel.jsx src/App.css.
V1) List every src file that holds video code (grep -rln "video" src, case-insensitive) with line counts and what each does in one line.
V2) Print the JSX of the video lane (controls row, lane, file name row, "Offset" text) and the video preview box (size slider, the round icon buttons, Export SRT button, subtitle strip, fullscreen button). Answer: which element shows "Offset 0.00 s", which element holds the round icons, which holds the file name under the lane.
V3) Playhead: print the playhead JSX and CSS (.mixer-playhead and its parent). Answer: which element is its positioned parent, what decides its bottom edge, and why it reaches the icon row. Print the icon row JSX (folder, loop, undo, redo, zoom out, zoom in, fit) and say whether it is inside or outside that parent.
V4) Time counter: print the clip-time-row JSX and CSS and the wrapper chain up to .mixer-timeline. Answer: what it is centred against today, and which element has exactly the width of the wave area (ruler width, label column excluded).
V5) Export SRT: print the click handler and the code that builds the text. Answer: which value is empty when it says "No voice text to export yet", where that value is supposed to be set, and the root cause. Also answer: where the text of the voice comes from for the subtitle strip, and whether the same source feeds the SRT.
V6) Subtitle strip: print its JSX and CSS (font size, height, padding, background). Answer: which properties make it too big and too tall.
V7) Size slider: print the markup and CSS of the thumb and the bubble. Answer: which element renders the number.
V8) Video load button: print the empty-state markup and CSS with the dashed border. Answer: why its left edge is hidden (overlap, negative margin, overflow, z-index).
V9) Music title: grep every place that shows the music file name. Answer: which one is in the lane header (controls row or Reader head) and which one is under the lane body.
V10) Video audio route: how does the video's audio play (HTMLVideoElement volume, a media element source into the engine, or a separate buffer)? Is it in Download mix? Answer where a Duck gain and a Loop repeat would have to be applied, and whether the Duck envelope (duckEnvRef) is reachable there.
V11) Fullscreen: print the fullscreen toggle (state, CSS class, element) and the CSS that leaves a gap at the bottom. Print the App.jsx Ctrl+Shift+Space handler and say how it can skip when the Mixer has a video.
V12) Teal: print the CSS for the lane titles (VOICE, SFX, MUSIC, VIDEO) and for .editor-scope-select; answer which colour each uses today.
End with "## Proposal" (max 14 lines, files per task) and "## Stop conditions".

## Task 2: layout pass (Depends on: 1)
Files: src/MixerPanel.jsx, src/App.css, files named in Task 1; tests/mixerVideoLayoutSource.test.mjs (new); existing tests only retargeted.
Step 0: print Proposal, Stop conditions, V2, V3, V4, V8, V9, V12.
Design (final):
a) Playhead end: the playhead line and its ruler handle end exactly at the bottom edge of the LAST lane (video lane when a video is loaded, otherwise the music lane). The icon row, the video file name row and the lane-wide hints are outside the playhead's range: nothing red is drawn over them. Use the fix named in V3 (move the icon row and the file name row out of the positioned parent, or set the playhead bottom from the last lane). No hardcoded pixel heights.
b) Remove ONLY the four icon buttons Undo, Redo, Zoom out, Zoom in from the icon row. Keep folder, loop, fit and everything else in that order. Keep every function: Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, wheel zoom, the controlRef undo and redo. If a handler (for example the zoom-by function) would become unused, keep it alive by adding it to the existing controlRef handle as zoomIn and zoomOut (additive); never delete it. Retarget tests that pinned those buttons and name them.
c) Time counter: the clip-time-row sits in a box that has the same left offset and width as the wave area (use the element named in V4), text centred inside that box, so it is centred on the lane width at every width and view. Raise it: add 12px more space between the counter and the ruler (margin-bottom +12px).
d) Video load dashed box: move it right so its full dashed border is visible (use the cause from V8; add a margin-left or inset of 6px, nothing else changes).
e) Titles: VOICE, SFX, MUSIC and VIDEO lane titles use var(--accent). The chunk dropdown in the Reader head (.editor-scope-select in the Mixer head) uses var(--accent) text colour instead of var(--muted). No new colour literals ("#" absent in added CSS lines).
f) Music title: the music file name is shown only under the music lane body; remove the one in the music lane header or Reader head (V9). The static MUSIC label stays.
g) Remove the "Offset 0.00 s" text under the video header (V2). Keep the offset state and logic untouched if they exist.
Tests (source scan, each assertion able to fail): the icon row source has no Undo/Redo/Zoom out/Zoom in buttons and still has folder, loop and fit; controlRef still has undo and redo; no "Offset" text span for video; the four lane title rules use var(--accent); .editor-scope-select uses var(--accent); the playhead parent rule or the icon row position as named in the fix; the clip-time-row wrapper matches the wave-area width rule; no "#" in added CSS. Say which tests FAIL on the old code.
Then node --check, npm test, context lines, wiring proof. Say plainly that playhead end, centring, dashed border and colours are unproven here.

## Task 3: Export SRT fix (Depends on: 1)
Files: the file(s) V5 names (the SRT button handler and its text source), tests/mixerSrtSource.test.mjs (new).
Step 0: print V5 and Proposal. If the root cause in V5 is UNPROVEN, halt and list the missing evidence.
Design (final): the SRT button uses the same voice text the subtitle strip shows (same source, no copy). It exports the SRT file with the existing save-dialog-first helper (saveFile) and the existing timing logic. When there is no voice text it keeps the exact disabled reason "No voice text to export yet." as the button title. The bug is that the handler reads a value that is never set (see V5); fix that read, change nothing else about the SRT format. No speech request.
Tests: a pure or source test proving the handler reads the same text source as the subtitle strip and that the empty-text message appears only when that source is empty. Say which test fails on the old code.
Then node --check, npm test, wiring proof. Say plainly that the saved .srt file is unproven here.

## Task 4: video box (Depends on: 1)
Files: src/MixerPanel.jsx, src/App.css, files named in Task 1, src/App.jsx (only the Ctrl+Shift+Space routing), src/shortcuts.js, README.md (the Shortcuts Mixer list), tests/mixerVideoBoxSource.test.mjs (new); tests/shortcuts.test.mjs and the README guard test only retargeted if they break.
Step 0: print Proposal, V6, V7, V11.
Design (final):
a) Subtitle text scales with the video box: the preview box gets container-type: inline-size and the subtitle strip font-size is 3.4cqw (min 9px, max 22px via clamp), so the smallest video has small text and the biggest Size slider value has the biggest text. Fullscreen uses the same rule with its own width. The strip box is as tall as its text: padding 4px 10px, line-height 1.3, max 2 lines (overflow hidden), no min-height above one line, no tall dark box behind. The strip background stays the existing colour.
b) Size slider thumb: a plain round teal thumb with no number inside it and no bubble. Remove the pixel-size text and its element (V7). The slider range and behaviour stay.
c) Fullscreen button: moves from the icon row to the bottom-right corner of the video box (absolute, 8px from the right and bottom edges, same icon-btn family). Same toggle, same state.
d) Shortcut: Ctrl+Shift+Space toggles the video fullscreen while the Mixer is open and a video is loaded. With no video loaded or the Mixer closed, the existing text-fullscreen behaviour is unchanged. Route it as named in V11 (the Mixer handles the key and App.jsx skips its text-fullscreen toggle only while the Mixer is open with a video). Add one Mixer-group entry in src/shortcuts.js and the matching README line (guard test must pass).
e) Fullscreen gap: in video fullscreen the box reaches the very bottom of the panel: remove the bottom margin and padding that leave the gap (named in V11).
Tests (source scan, each able to fail): cqw rule and clamp exist; the thumb markup has no number element; the fullscreen button is inside the video box markup, not the icon row; the keydown handles ctrlKey+shiftKey+Space only with a video; App.jsx keeps its text-fullscreen branch; shortcuts entry and README line exist; no "#" in added CSS. Say which fail on the old code.
Then node --check, npm test, App.jsx duplicate check and context lines, wiring proof. Say plainly that text scaling, fullscreen, the shortcut and the gap are unproven here.

## Task 5: video header icons, loop, duck (Depends on: 1, 4)
Files: src/MixerPanel.jsx, src/App.css, files named in Task 1; tests/mixerVideoHeaderSource.test.mjs (new).
Step 0: print Proposal, V2, V10.
Design (final):
a) The video lane controls row (mute, volume slider) gets, in this order after the slider: Remove X (same markup and class as the music Remove X), Duck icon (same markup and class as the music Duck), Loop icon (same markup as the music Loop), Replace icon (the existing replace icon, moved here). The round icon buttons under the video box are gone from there (Replace moves; Remove moves; the old loop-like icon is the new Loop; Fullscreen is already moved in task 4). Handlers stay the same; only their place changes. Export SRT stays under the video box.
b) Loop (new state, like the music Loop): the video repeats until the end of the mix (the longest of voice, sound effects, music). The video lane draws repeated blocks to the mix end; playback sets the video time to (position minus video start) modulo video length. aria-pressed, same active highlight as the music Loop. Default off. If V10 shows the video audio is in Download mix, loop it the same way there; if not, say so under Unsure and leave the export alone.
c) Duck: the same Duck button state as music. When on, the video audio is lowered by the same duck envelope under the voice (use the route named in V10). If that route cannot be added in 120 lines of MixerPanel.jsx, render the Duck button disabled with the exact title "Video duck is not available yet." and report it; do not halt.
d) Every button keeps title and aria-label, exact disabled reasons (no video: "Load a video first.").
Tests (source scan, each able to fail): the four buttons are in the video controls row in that order; none of the round icons remain in the preview box except Export SRT and the fullscreen button; Loop has aria-pressed; the loop modulo or repeat code exists; Duck exists (enabled or with the exact disabled title); no requestSpeech, speak(, counter, fetch(. Say which fail on the old code.
Then node --check, npm test, context lines, wiring proof. Say plainly that video loop, duck and the icon row look are unproven here.

## Task 6: handoff [ALWAYS] (docs only)
Files: docs/handoff.md (version and date lines, Verified count, this batch's task lines, live-test list, Known gaps; max 80 lines), docs/mixer-handoff.md (max 40 lines, merge older lines with semicolons). Prove with wc -l. Re-read each first.
Record: playhead ends at the last lane; Undo, Redo and Zoom icons removed (keys, wheel and controlRef kept); time counter centred on the wave area; SRT fix; subtitle scales with the video width; plain size thumb; video header icons (Remove, Duck, Loop, Replace); Ctrl+Shift+Space video fullscreen; teal titles and chunk dropdown.
Live-test list: playhead stops at the bottom of the music lane with no video and at the bottom of the video lane with a video, never over the icon row; Ctrl+Z, Ctrl+Y and wheel zoom still work; counter centred on the wave area at narrow and full width, clear of the ruler; dashed Load video box fully visible; music title only under the music lane; no Offset text for video; subtitle text small on a small video and large at the biggest size, box only as tall as the text; size thumb has no number; video header shows X, Duck, Loop, Replace; video Loop repeats to the end of the mix; fullscreen button bottom right of the video, Ctrl+Shift+Space toggles it, box reaches the bottom; Export SRT saves a file; titles and chunk dropdown teal; Requests counter never changes.
READY TO COMMIT must give the vdocs line and name docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md and docs/mixer-video-diagnosis.md.
