Batch ID: 20261227-1
Status: READY

Settings panel: make it look and behave like the Tag library and Models panels, in all three views (Script, Clip editor, Mixer). Four tasks in order. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode halt rule).

Rules for the whole batch
- Read package.json first. One PATCH bump at the end if a code task finished; one CHANGELOG line per finished code task; backup counter +1.
- Project docs may be stale and line numbers drift. Trust the code; find everything with grep.
- Look and layout only. No setting changes its storage key, default, range, validation or apply timing. No speech request. No new dependency. No change to Clip editor or Mixer logic.
- Reuse the Tag library and Models classes and theme variables. No new colour values. Delete old Settings CSS only when grep proves nothing else uses it.
- Existing tests that pin old Settings markup: retarget only the assertions that break, make each check the new state, and name every changed test.
- Browser check: if Chromium in /opt/playwright is available, this batch allows a build and a local preview in the container. Temporary files go in /tmp and are deleted afterwards. Block all requests to openrouter.ai. Use no real key and never open .env. If there is no browser, write NOT RUN.

## Task 1: investigation (read-only)
Only file created: docs/settings-panel-diagnosis.md (max 90 lines). One answer per question with file:line, or UNPROVEN.
S1) Where are the Settings button, drawer markup, state, handlers and CSS? Is Settings its own component? Print the JSX.
S2) The Tag library and Models panels: the shell component or classes (head, icon square, title, Close, tabs, rows, row button, "In use" mark, scroller), their width, and how one replaces the other.
S3) For each view (Script, Clip editor, Mixer): which element holds the right column, is it mounted, and what happens today when Settings opens? Do Tag library and Models open there?
S4) List every control in Settings: state, handler, applied at once or on Save settings, disabled reason.
S5) What closes Settings (button, Escape, click outside, view switch)? Which global keys (Space, arrows, Escape, ?) act while it is open, in each view?
S6) What re-measures on width change in Clip editor and Mixer (ResizeObserver, canvas, ruler)?
S7) Which tests read the Settings markup or CSS?
S8) Screenshot each view with Settings open and with Tag library open (1896x1030), and report both panels' x, y, width and height.
End with "## Plan" (smallest change, files) and "## Stop conditions".
Stop the batch if Settings cannot be shown in one of the three views without changing Clip editor or Mixer logic.

## Task 2: one side panel shell (Depends on: 1)
Files: those named in the Plan, their tests, tests/settingsPanelShell.test.mjs (new).
1. Settings uses the same shell as Models: icon square, uppercase title "SETTINGS", the same Close button, same background, left border, padding and width. Remove the round × and the old drawer header.
2. Script view: Settings sits in the right column, in the same slot as Tag library and Models. One of the three is open at a time. Opening one closes the other two.
3. Clip editor and Mixer views: the same panel lies over the right edge, from below the top bar to above the bottom bar (or to the window bottom if that view has none), same width. The content underneath does not resize, so waveforms, lanes and playheads do not move.
4. The gear button opens and closes it and shows the active state while open. It works in all three views and is never blocked by the open view.
5. Close and Escape close it. In a focused field, the first Escape only leaves the field. Escape with Settings open closes only Settings, not the Mixer or editor. Clicking outside does not close it, same as Tag library. Switching view keeps it open.
6. Keys typed in Settings fields never start playback or move a playhead.
Reuse the one Settings markup for all views. Do not make a second copy.

## Task 3: tabs and restyle (Depends on: 2)
Files: the Settings markup, its CSS, tests/settingsPanelContent.test.mjs (new).
1. A tab row identical to the Models tab row: Reading, Audio, Projects, Setup. Open on Reading; remember the last tab until reload only.
   - Reading: Font weight, Font leading, Highlight, Spell check.
   - Audio: Chunk size, Lookahead, Download format.
   - Projects: New project, project list, cache size, Forget all, Clear cache.
   - Setup: API key, Daily limit, Tag library location.
2. No navy cards. Each setting is a row with the Tag library row background, border and radius: label left, control right. Sliders and text inputs sit on a second line at full width.
3. Highlight, Download format and Daily limit use the same segmented style as the tabs.
4. Buttons look like Insert and Close: quiet, outlined. Only Save settings keeps the solid teal fill. Forget all and Clear cache use the existing danger text colour, with a neutral border until hover.
5. Projects rows look like Tag library rows: title in teal, one dim meta line (date, characters, voice, cached n/N), a Recall button like Insert, and a trash icon for Forget with the accessible name "Forget project". Recall and Forget stay one press; Forget all keeps its confirm.
6. Save settings is a fixed footer shown on Audio and Setup only. Its handler is unchanged. Unsaved field values must survive a tab switch and closing the panel only if they do today.
7. Only the area under the tabs scrolls. No horizontal scroll at the panel width. All current help text, disabled reasons and error messages stay, in the dim text style.
8. The existing phone layout under 768px must stay usable: Settings fills the width there.

## Task 4: verify and hand off [ALWAYS]
1. npm test, node --check on changed .js and .mjs files, App.jsx duplicate check if touched.
2. With the browser, for each view: screenshot every tab; confirm panel width equals the Tag library width (within 1px), no horizontal overflow, waveform and lane widths are the same with Settings open and closed, Escape closes only Settings. Report numbers. Fix only failures caused by tasks 2 and 3, then re-run.
3. Update docs/handoff.md and docs/refactor-handoff.md in place, within their current line limits.
4. Delete all temporary files and show that they are gone.

Owner tests live: open Settings in all three views; change each setting and reload; Recall and Forget a project; Save settings; compare the look beside Tag library and Models.

READY TO COMMIT lists every changed file, with a separate git add line for docs that vship does not stage. vship message: "Settings panel matches Tag library and Models in all views"
