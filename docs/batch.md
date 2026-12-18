Batch ID: 20261218-1
Status: DONE 0.2.338-beta 2026-12-18

Visual redesign pass 1, CSS only: style inventory, literals to variables, new palette, type and elevation tokens, control and panel polish, CSS motion, handoff. Six tasks in order. Dependencies: task 2 needs 1; task 3 needs 2; task 4 needs 3; task 5 needs 3. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode halt rule).
Start version: read package.json first; expect 0.2.336-beta or higher. The bump at the end is that version plus one PATCH if any code task finished.
Line numbers are stale: find code with grep. .css cannot be compiled here: the owner's vship build is the real check. For every .css edit print 6 context lines before and after and re-read them for unbalanced braces.
This batch edits ONLY src/theme.css and src/App.css, plus the files each task names (tests, docs). It never edits any .jsx file and never edits any .js file in src. Colour, type, layout, hover, press and motion cannot be proven here: say so in every report line that concerns them. No new dependency. Zero speech requests. The UI font file is supplied by the owner and is never downloaded.
Contracts that must keep working: the 768px phone block and its 55% contract; the 46px and 54px slider value pills; the editor and Mixer widths; the fullscreen Play and exit buttons keep transition none and animation none; no transition on .playerbar and none on any position: fixed element's position; .slash-tabs.library-tabs keeps sharing the slash tab rules; the Settings switch rules; the status bar markup and look; every disabled control keeps its title. A selector that already has a rule is extended in place, never given a second rule.
Existing tests may pin old CSS values (grep tests for what you change): retarget only the assertions that break, rewrite each to check the NEW state, and name every changed test in the report. Baseline: Task 2 records which tests already fail before it edits; a failure that existed then and is unrelated counts as baseline; any NEW failure outside CSS-pinning tests halts the batch.
Direction (final): "matte console". Flat matte surfaces, thin lines, one raised-edge highlight on controls, real pressed states, strong type hierarchy (small uppercase labels, big tabular timecodes), teal = selected or on, coral = playhead and live. No gradients, no glow, no blur or glass, no purple, no drop shadows on panels.

## Task 1: style inventory (read-only)
Only file created: docs/ui-inventory.md (max 90 lines). Change nothing else. Do not run npm test. Paste raw grep output for every answer, one answer line each with file:line; write "Not found" where the code has nothing.
a) Every custom property declared in src/theme.css and src/App.css (any scope, name the scope) with its value.
b) The count of hex, rgb( and hsl( literals in both files outside custom property declarations, and the 25 most frequent literals with counts.
c) Every literal from (b) that equals, ignoring case and spaces, the value of a variable from (a): the literal, the variable, the count, and whether that variable is declared on :root or on another scope.
d) Every distinct font-family value with its count; where the existing @font-face lives and the form of its src url; the file names in font/ (ls font); whether font/InstrumentSans.ttf exists (ls, write exists or absent).
e) Distinct border-radius, font-size and box-shadow values with counts.
f) The first selector and file of each of these families, or "Not found": .btn-primary, .btn-secondary, .btn-danger, .icon-btn, .start-btn, .reader-card, .panel, panel head and its small label classes, .slash-tabs, the Mixer/Clip editor switch, .pill-slider, .playerbar, the Mixer Loop and Duck icon buttons, the chunk row and its playing class, the clip row and its playing class, the slash menu popover, the shortcuts panel popover, the status bar.
g) Every existing transition, animation and @keyframes with its selector, and any prefers-reduced-motion block.
h) Colours hard-coded in JS: grep -rn for #[0-9a-fA-F]{6} and rgb( in src/*.js and src/*.jsx. List file and count only. Change nothing.
i) The test files that read src/App.css or src/theme.css (file names only).
End with "## Risks" (max 8 lines): what in a to i could make tasks 2 to 5 hit their halts.

## Task 2: literals to variables, no visual change (Depends on: 1)
Files: src/App.css, src/theme.css, existing tests only as the rules above say.
Step 0: print version, the first "## " line of CHANGELOG.md, and answers a and c of docs/ui-inventory.md. If the file is missing, halt. Run npm test once, unfiltered, and write the failing test names (or "none") as the baseline in the report.
1. Using only the pairs from answer c: replace a literal with var(--name) only where the literal equals the variable's value exactly, the variable is declared on :root, and the literal is a whole colour value (not part of an rgba( with a different alpha, not inside a gradient stop you cannot prove, not inside @font-face).
2. Never replace near matches, never touch a custom property declaration, never rename, delete or change the value of a variable.
3. Print grep -c counts of "var(--" and of colour literals for both files before and after.
Halt if more than 150 changed lines in src/App.css or if more than 8 existing tests break.
Acceptance: no custom property value changed (diff of the :root blocks is empty); var( uses rose by exactly the number of replacements; npm test shows no new failure. The look is meant to be identical; that is unproven here.

## Task 3: palette, radius, elevation, type tokens (Depends on: 2)
Files: src/theme.css, src/App.css, existing tests only as the rules above say.
Step 0: print answers a, d and e of docs/ui-inventory.md. grep -n the existing variable for each role below in src/theme.css. A role with an existing variable gets its value changed in place, and the role name below is also declared as an alias equal to var(<existing name>). A role without one is declared with the role name below. Later tasks use only the role names below.
1. Colour roles and values (role name, then value): --bg-app #0e1013; --bg-panel #15181c; --bg-raised #1c2025; --bg-hover #252a31; --line #262b32; --line-strong #363c45; --text #e9e7e2; --text-dim #a0a5ac; --text-faint #6a7078; accent stays #4fa9a2; new --accent-strong #6bd1c8; --accent-fill becomes color-mix(in srgb, #4fa9a2 16%, transparent); coral signal #ff6f6f stays; new --warn #e9b25f.
2. New radius variables: --radius-sm 6px, --radius 8px, --radius-lg 12px, --radius-pill 999px.
3. New elevation variables: --raise: inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 0 rgba(0,0,0,0.4); --press: inset 0 1px 3px rgba(0,0,0,0.45); --pop: 0 8px 24px rgba(0,0,0,0.45), 0 0 0 1px var(--line-strong).
4. Type: first copy the current body font-family value into new --font-mono. If font/InstrumentSans.ttf exists, add an @font-face named "Instrument Sans" (same url form as the existing @font-face, format truetype, weight range 400 700, font-display swap) and set --font-ui: "Instrument Sans", ui-sans-serif, system-ui, sans-serif; if absent, set --font-ui: ui-sans-serif, system-ui, sans-serif and write ABSENT in the report.
5. body font-family becomes var(--font-ui). These stay on var(--font-mono), set explicitly (grep each, list them in the report): the text textarea and read-only text view, chunk preview text, every input and select, timecodes and counters (add font-variant-numeric: tabular-nums), slider value pills, clip name fields, the status bar and its event log.
6. Do not touch the canvas colours in JS; they are listed in the inventory for a later batch.
Halt if more than 120 changed lines in src/theme.css or more than 60 in src/App.css.
Acceptance: every value above present once (grep each); body uses --font-ui; the mono list uses --font-mono; no literal palette colour left that Task 2 had turned into a variable; npm test shows no new failure.

## Task 4: surfaces and controls (Depends on: 3)
Files: src/App.css, existing tests only as the rules above say. Use only the selectors found in answer f; a family marked "Not found" is skipped and reported. Extend existing rules in place.
1. Panels: background var(--bg-panel), 1px solid var(--line), border-radius var(--radius-lg), no box-shadow.
2. Panel head small labels (READER, TEXT, VOICE, SFX, MUSIC, VIDEO, DOWNLOAD, EDITOR): font-family var(--font-ui), 11px, weight 600, uppercase, letter-spacing 0.08em, colour var(--text-faint). Teal titles and names stay teal.
3. Shared buttons and icon buttons: background var(--bg-raised), 1px solid var(--line), radius var(--radius), box-shadow var(--raise), colour var(--text); hover background var(--bg-hover) and border var(--line-strong); :active box-shadow var(--press) and transform translateY(1px); :focus-visible outline 2px solid var(--accent-strong) with offset 2px; disabled keeps its current opacity rule.
4. On state: every existing rule that styles a toggled or on button (aria-pressed true, .active, .on, selected, the Mixer Loop and Duck icon buttons) gets background var(--accent-fill), border-color var(--accent), colour var(--accent-strong). No new selector.
5. Primary actions (.btn-primary and .start-btn only): background var(--accent), colour #0b0d0f, hover background var(--accent-strong).
6. Mixer / Clip editor switch and .slash-tabs: container background var(--bg-app) with a 1px var(--line) border and var(--radius); the selected segment gets var(--bg-raised) and var(--accent-strong) text; unselected segments use var(--text-dim).
7. Inputs and selects: background var(--bg-app), 1px solid var(--line), var(--radius), focus border var(--accent).
8. Sliders: only the track colour (var(--bg-hover)) and the fill (var(--accent)); no width, height or padding change.
9. Popovers (slash menu, shortcuts panel, selection speaker icon): background var(--bg-raised), box-shadow var(--pop), radius var(--radius-lg).
10. One rule on * for scrollbars: scrollbar-width thin; scrollbar-color var(--line-strong) transparent. If a * rule with scrollbar settings exists, extend it.
Halt if more than 150 added lines in src/App.css.
Acceptance: each numbered item present (grep each selector and its new declarations); no width, height, padding, margin or grid value changed on any selector (diff of those properties is empty); npm test shows no new failure.

## Task 5: CSS motion (Depends on: 3)
Files: src/theme.css, src/App.css, existing tests only as the rules above say.
1. In src/theme.css add --dur-fast 120ms, --dur 200ms, --ease cubic-bezier(0.2, 0.8, 0.2, 1).
2. Extend the Task 4 rules of buttons, icon buttons, tabs and segments, inputs and selects, and the chunk and clip rows with transition: background-color, border-color, color, box-shadow, transform, each var(--dur-fast) var(--ease). Never transition width, height, top, left, right, bottom, margin or padding.
3. Add @keyframes pop-in (from opacity 0 and translateY(4px), to opacity 1 and none) and apply it for var(--dur) var(--ease) to the slash menu and the shortcuts panel. If either rule already uses transform for its position, skip that one and report it.
4. Append once at the end of src/App.css: @media (prefers-reduced-motion: reduce) with *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }. If such a block exists, extend it instead.
5. Prove with grep that the fullscreen Play rule, the fullscreen exit rule and .playerbar gained no transition or animation, and that none of the new transitions names a layout property.
Halt if more than 80 added lines.
Acceptance: the three variables exist once; the keyframes exist once; the reduced-motion block exists once; the proof greps in step 5 print what is stated; npm test shows no new failure.

## Task 6: handoff [ALWAYS] (docs only)
Files: docs/handoff.md edited in place (only the version line, the Verified count, this batch's task lines and the owner's live-test list; max 80 lines); docs/ui-redesign-plan.md (new, max 60 lines). Prove both limits with wc -l.
In docs/ui-redesign-plan.md record: the "matte console" direction, the token table from Task 3, what this batch did and which tasks were DONE, SKIPPED, HALTED or NOT RUN, and the next batches in this order: (1) canvas colours (waveforms, ruler, playhead, lanes) read once per draw from the CSS variables, using the answer h list; (2) Mixer and clip editor layout and hierarchy (fill the empty space, one view); (3) one signature motion piece chosen by the owner; (4) the owner's note that three.js is not used unless the owner decides it after seeing (3).
Include in docs/handoff.md: the real npm test summary lines; pointers to docs/ui-inventory.md and docs/ui-redesign-plan.md; known gaps: canvas colours still hard-coded, the UI font absent if Task 3 reported ABSENT, native title tooltips are unstyled by design.
Live-test list for this batch: the whole app looks matte and graphite instead of navy; panels, buttons and inputs share one radius and edge look; small labels are uppercase and quiet; chrome text is the sans font (if the font file is present) while the text area, timecodes, counters, clip names and the status bar stay monospace; Loop, Duck and every toggle read clearly as on or off in teal; Start Reading and Download-type primary buttons are filled teal and nothing else is; buttons press in and release smoothly; the slash menu and shortcuts panel fade in; with the OS reduce-motion setting on nothing animates; the fullscreen Play and exit buttons do not slide; the phone layout at 360px is unchanged in layout; the Mixer, the clip editor, the Tag library and Settings still work and look consistent; the waveforms and lanes keep their old colours (expected until the canvas batch); the Requests counter never changes.
Bookkeeping once at the end: one PATCH bump if a code task finished, one CHANGELOG entry with one "- " line per finished code task, backup counter +1 (re-read docs/backup-log.md first).
