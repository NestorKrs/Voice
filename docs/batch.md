Batch ID: 20261213-5
Status: DONE

Mixer and video UI fixes, then the lint warnings. Five tasks in order. Every design decision is made below. Do not ask. No code hygiene or refactoring in this batch beyond what a task names.

RULES FOR ALL TASKS
- Trust src and package.json. Find code with grep, never by remembered line numbers.
- Zero speech requests. No new dependency. Never log pasted or subtitle text.
- "Video files" means the files task 1 names for the video panel and full screen.
- Every identifier must be declared or imported, and declared above any effect that lists it.
- Lay things out from the real elements (grid or flex alignment), not from guessed pixel constants.
- For every .jsx and .css edit print 6 lines before and after and re-read the braces.
- Layout, full screen and video cannot be proven in the sandbox. Say so in each report line.

## Task 1: diagnosis (read-only)
Only file created: docs/mixer-ui-fix-diagnosis.md (max 80 lines). Run npm test once for the baseline. Answer each with file:line and raw evidence:
D1) Export SRT button: markup, handler, disabled reason, and the Mixer header where Download and Close are.
D2) Size slider and its "size" title.
D3) Subtitle box markup and CSS. Why does its height change?
D4) Video stage and panel sizing. How are width and height set, and is the video's own width and height read?
D5) EVERY full screen button or icon rendered in the Mixer, normal and full screen. Why are there two in full screen, and which one overlaps Close?
D6) Every range element (time label, two handles, band, dashed lines) with its vertical position, and the ruler's.
D7) The thin VIDEO strip: what sets its top and bottom today, and the top of the voice lane and bottom of the music lane.

## Task 2: header and timeline layout (Depends on: 1)
Files: src/MixerPanel.jsx, src/App.css, src/App.jsx only if the header needs it, tests.
a) Move Export SRT into the Mixer header, between Download and Close, same button style as Download. It is shown whenever the Mixer is open, with or without a video. Same handler; disabled with its exact reason when there is no voice audio. Remove it from the video panel. Not shown in the clip editor.
b) Remove the "size" title next to the video size slider. Keep an aria-label "Video size".
c) The range time label and both handles sit directly on the ruler, at most 4 px gap, and do not cover the ruler's time numbers or the big timer. Dragging them works as before.
d) The thin VIDEO strip starts exactly at the top of the voice lane and ends exactly at the bottom of the music lane. Not the ruler, not the icon row. It stays aligned when the window is resized.

## Task 3: video panel and full screen (Depends on: 1)
Files: the video files, src/MixerPanel.jsx, src/App.css, one new pure sizing helper in src/, tests.
a) Portrait video (height greater than width): the picture fills the available panel height, from the voice lane top to the bottom of the last lane, minus title, subtitle box and controls, with no side bars. Width follows the aspect ratio. The size slider's maximum is that filled size, and loading a portrait video starts at the maximum. The panel never pushes the timeline below its current minimum width or causes page scroll.
b) Landscape and 1:1 video: sizing stays exactly as now.
c) Subtitle box: one fixed height for a given video size, the same with no cue, one line or two lines. Nothing below it moves when the cue changes. Text scales with the box so a 2 x 42 character cue fits without clipping. The panel is at least 280 px wide so portrait subtitles stay readable.
d) The full screen icon button sits over the video picture, bottom right corner, a few px inset, above the subtitle box and not inside it. Same icon as the Text panel's full screen button.
e) Full screen shows exactly ONE full screen control: the icon on the video, which exits. No second one, and nothing overlaps Close. Esc still works. The subtitle box keeps its fixed height in full screen.
f) Resizing with the slider or switching full screen never remounts the video or stops playback.
Tests: sizing helper cases for 9:16, 16:9, 1:1 and missing metadata; source checks for c, d, e. Each must be able to fail.

## Task 4: lint warnings (Depends on: none)
Input: docs/lint-warnings.txt (the owner's full npm run lint output). If it is missing or empty, SKIP this task and say so.
a) List all warnings, one line each, before changing anything.
b) For every unused import or variable, first check whether it means a feature got disconnected (for example the mixDrag.js import: trim and fade drags). If behaviour is missing, do NOT delete and do NOT fix the feature; report it as a finding.
c) Otherwise fix with no behaviour change. No eslint or oxlint disable comments. Fix only the listed warnings.
d) Retarget only tests that break, and name each. State which warnings remain and why.

## Task 5: handoff [ALWAYS] (docs only)
Update docs/handoff.md (max 80 lines) and docs/mixer-handoff.md (max 40 lines); prove with wc -l. Live list: SRT button in header; no size title; portrait, landscape and square videos; subtitle box does not jump; full screen icon on the video; one control in full screen; range markers on the ruler; VIDEO strip matches the three lanes; trim and fade drags still work.

Bookkeeping once at the end: one PATCH bump, one CHANGELOG entry with one line per finished code task, backup counter +1, set this file's Status line. Write BACKUP DUE if the counter reaches 3.
End with the vship line "Mixer: SRT in header, portrait video, fixed subtitles, full screen icon, lane alignment, lint".
