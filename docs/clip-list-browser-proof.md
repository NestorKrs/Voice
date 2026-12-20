# Clip list + Script slide browser proof

Version 0.2.353-beta (before 0.2.352-beta). Build #2 `/tmp/dist-check/assets/index-WMfWlk1E.css` (75,805 bytes, sha256 `76896a62...de45e22c6915aa1`, JS `index-DLssk9O_.js`). Repo `dist/` is stale: `index-B_W9gAQn.css` (64,826 bytes, 2026-12-18), not served. `npm test`: 2520 pass / 0 fail.

## Harness fixes

- Build #2 to `/tmp/dist-check`; `vite preview --base /voice/app/` fresh per run; fresh context per viewport; no service worker; mocked speech (no OpenRouter).
- Fixed `tools/clip-list-measure.cjs`: `firstLineWidth` uses `.text-read` (the textarea is `display:none`); B4 defines `expand = collapse` (the toggle); no probe class on `.columns` (the app's own 220ms transition is measured); `--viewports` limits to the five desktop sizes (the phone layout hides the studio tabs, so the clip editor flow does not apply there).
- `/tmp/dist-check` was the build #1 (old CSS) until build #2; the earlier `final-run2` numbers are the old build and are not evidence.

## Table (all five desktop sizes)

| vp | row width / list content | switch-right delta | drag bg alpha / left border | slide collapse max / end | slide expand max / end | monotonic | handle delta vs pointer | verdict |
|---|---|---|---|---|---|---|---|---|
| 1920x1080 | 1357 / 1357 | 0 | 0.30 / 3px inset accent | 617.3 / 36 | 704 / 477 | no | 0 vs 66 | D1 D3 D5 pass; D2 pass; D4 slide fail, handle fail |
| 1600x900 | 1117 / 1117 | 0 | 0.30 / 3px inset accent | 512.1 / 36 | 585.1 / 397 | no | 0 vs 66 | same |
| 1366x768 | 941.5 / 941.5 | 0 | 0.30 / 3px inset accent | 436.6 / 36 | 499.6 / 338.5 | no | 0 vs 66 | same |
| 1280x720 | 877 / 877 | 0 | 0.30 / 3px inset accent | 409.6 / 36 | 395.3 / 317 | no | 0 vs 66 | same |
| 1024x768 | 685 / 685 | -4.2 | 0.30 / 3px inset accent | 326.3 / 36 | 373.4 / 253 | no | 0 vs 66 | D2 fail (-4.2), D4 fail |

Row grid now `auto auto minmax(180px, min(420px, 40%, calc(100% - 465.188px))) minmax(0, 1fr) 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-delete-col)`; row width equals list content width (1357/1357 at 1920), so D1 passes at every size. The 1024 switch is 4 px left of the delete button (D2 -4); the other four are 0.

## Winning-rule evidence (1920)

- Row: `.clip-row` matched rule has `grid-template-columns: auto auto minmax(180px, min(420px, 40%, calc(100% - 465.188px))) minmax(0, 1fr) 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-delete-col)`, `width: 100%`, `margin-right: 0`, `padding: 0 8px`; no inline style. The list `.clip-list` clientWidth 1369, padding-right 12, content width 1357; row right 1872 = content right 1872. The old 10 px overflow is gone.
- Drag: `.clip-row.reordering` wins (later order 1) with `background: color-mix(in srgb, var(--accent,#4fa9a2) 30%, transparent)` and `box-shadow: inset 3px 0 0 var(--accent,#4fa9a2)`; measured `color(srgb 0.309804 0.662745 0.635294 / 0.3)`, box-shadow `rgb(79,169,162) 3px 0px 0px 0px inset`; drop target `color(srgb ... / 0.2)`. The old `.clip-row:hover` wash no longer applies because the new hover is `.clip-row:not(.reordering):not(.drop-target):hover`.
- Slide: the collapse handler writes `grid-template-columns: 36px 12px minmax(0, 1fr); --text-w: 253px;` in one update (the 1024 expand `beforeTemplate` is `253px 12px 759px`; the collapse first odd sample at t=25 is `326.312px 12px 685.688px`, peak 326.3, overshootHigh yes). The expand starts from the mode-switch template `minmax(0px, 33.33fr) 12px minmax(0px, 66.67fr)` (the 1920 expand first odd sample `373.422px 12px 638.578px`, peak 704). The inline style is written once by the handler; the transition still starts from the mode-switch 33/67 template because the `.columns:has(.app.text-drawer-open)` rule wins until the class toggles. MutationObserver shows 3 style mutations on `.columns` (the handler write + the mode-switch rule), not two JS setters. The `getAnimations()` shows one `columns` transition on the container, no descendant animation.
- Handle: `.col-handle` pointer down/move +60 with `resizing: true` and `transitionDuration: 0s`, but `panelWidth` stays 253 and `handleLeft` stays 253 at every size (delta 0 vs pointer 60). The harness's handle drag does not move the panel; the app's resize handler did not receive the pointer (or the handle element is not the resizer). This is a harness/app interaction, not a CSS rule; no CSS fix was applied.

## Verdicts (final build #2, five desktop sizes)

- D1 pass at every size (row width = list content width within 1 px; rowRightDelta/rowWidthDelta 0).
- D2 pass at 1920/1600/1366/1280 (0), FAIL at 1024 (-4.2).
- D3 pass at every size (dragging row alpha 0.30 and 3 px inset accent; drop target alpha 0.20) in the 1920 measurement; the same drag evidence is in the 1024 run.
- D4 slide FAIL at every size (max 617.3/704 at 1920, 512.1/585.1 at 1600, 436.6/499.6 at 1366, 409.6/395.3 at 1280, 326.3/373.4 at 1024; monotonic no; overshootHigh yes; the 180-300 ms duration and the 1 px text reflow were not reached because the slide never settles monotonically); handle FAIL at every size (delta 0 vs pointer 60).
- D5 pass (1920: four tool buttons, no Tag library button, no square head buttons, `.edit-ruler` 13 labels, playhead `rgb(255,111,111)`, head select font = Download font).

Build #2 is the second rebuild. The 1024 -4 and the slide/handle FAILs are recorded; no third rebuild was run, per the two-rebuild cap. The owner must decide whether a third rebuild is authorized for the 1024 -4 and the slide/handle.

## Round 2 (this task, 0.2.353-beta)

Build #3: the /tmp/exp copy (textLayout removed from the columns style) and two real builds into /tmp/dist-check, fresh server/port and fresh context per viewport. Final CSS index-Cj2awS7w.css (sha256 `bfc38da8dd6ea27292a7804c76629a0f463beafbf8cfa42e84a2f66b34d40bd0`), JS `index-BDtGlkOE.js`. The table above is build #2 (0.2.352) and is not the fix evidence.

- A1: the columns container is App.jsx 2513-2522; the textLayout state (282) was written by the chevron (2530) and read at 2515-2518; the handle (2678) and handlers (1402-1436) write widths via commitWidths/saveWidths to localStorage `voice.panelWidths`. When textLayout was set, the rendered template still came from the CSS `.columns:has(.app.text-drawer-open)` 25/12/75 !important (App.css 366-367), not from textLayout.columns; that rule won.
- A2: the handle was the element at its centre (elementFromPoint is the handle), cursor col-resize, pointer-events auto, 12px wide. The 6-step +11px mouse drag and the dispatched pointer events set resizing true, transition 0s, animations 0, and saved widths `{"left":36.83,"right":63.17}`, but panelWidth stayed 477/397/338.5/317/253 at every step (delta 0 vs pointer 66). The handlers ran; the CSS 25/75 won.
- A3: the /tmp/exp copy (only the textLayout use removed from the columns style) still failed the same way: panelWidth 477, saved left 36.83, template 477px. The regression was the CSS :has() 25/75 !important, not textLayout. /tmp/exp and /tmp/exp-dist were deleted after the run.
- Final build (build #3, the cap): Script panel 0 collapsed, saved width open (639.9/533.3/455.3/426.6/341.3); collapse 187-238 ms, expand 194-232 ms, monotonic yes, overshoot no, firstLineSpread 0, --script-w 220ms on .sliding. The handle drag moves 67.3-67.9 px for a 66 px pointer at 1920-1280 (delta 1.3-1.9 PASS) and 68.4 at 1024 (2.4, FAIL the <=2 by 0.4). The row and the Select all share --clip-actions-w (64) on .clip-editor; no hard-coded 64/66/28 in the row or padding rules.
- Acceptance (final build #3): 1920/1600/1366/1280 1=FAIL (switch 2), 2=PASS (handle 1.3-1.9), 3=PASS (slide), 4=PASS (row), 5=npm test PASS 2520. 1024 1=FAIL (-90.5), 2=FAIL (2.4), 3=PASS, 4=PASS, 5=PASS.
- UNPROVEN: the C1 1 px. The residual 2 at 1920-1280 is the Select all row content being 30 px wider than the clip row content; the single property cannot remove the 28 vs 30. The 1024 -90.5 is a new row overflow: the saved Script width is 33.33% (341.3 px), the clip list is 596.7 px, and the row tracks exceed the content, so the delete button ends at 1024.5 and the switch is 90.5 left. The 1024 handle 2.4 is a width-rounding residual. The task's 1 px C1 and the 1024 handle are not proven; the owner must decide whether the 33.33% saved width or the row tracks are in scope.
- Tests retargeted (never deleted): clipListSlideSource.test.mjs (slide test -> .sliding/--script-w; row grid -> --clip-actions-w), studioTextDrawerSource.test.mjs (chevron -> setTextLayout({open}); drawer width -> .app.editor-mode .columns), clipEditorSource.test.mjs (editor width -> .app.editor-mode; select-all padding -> var; row grid -> var), clipRowLookSource.test.mjs (row grid -> var), mixerFullWidthSource.test.mjs (editor width -> --script-w). `npm test`: 2520 pass / 0 fail.