# Handoff
Date: 2026-12-18. Version: 0.2.338-beta. Backup counter: 2 in docs/backup-log.md. This file is current.

## What was done
20261218-1 (0.2.337-beta): Visual redesign pass 1, CSS only (no .jsx or .js in src touched). Six tasks: 1 style inventory (docs/ui-inventory.md), 2 two literals to var(--danger)/var(--accent-text) with the :root block unchanged, 3 palette/radius/elevation/type tokens plus the Instrument Sans face and the mono list, 4 matte surfaces and controls, 5 motion tokens/transitions/pop-in/reduced-motion, 6 this handoff and docs/ui-redesign-plan.md. All six DONE; 2384 pass, 0 fail.
0.2.338-beta (2026-12-18, review FIX t_2a27bbb6): .fullscreen-exit given transition none and animation none, matching .fullscreen-play, after measurement showed it had inherited the redesign's global button transition; version bump, one CHANGELOG line and counter 2 with it. 2384 pass, 0 fail.

## Verified here
- Full npm test: 2384 pass, 0 fail, 10 suites, duration 19696.469375 ms; tee'd log /root/outbox/review/20261218-012820/npm-test.txt.
- Baseline before task 2: 2384 pass, 0 fail, 10 suites, duration 19439.324225 ms (/tmp/baseline.log).
- Task 2: var(-- count 265 -> 266 in App.css, colour-literal lines 35 -> 34, theme.css 17/17 unchanged; :root block diff empty.
- Task 3: every new value present once in theme.css; body uses var(--font-ui); 20 App.css rules on var(--font-mono); themeTokens.test.mjs retargeted to the new palette values (1 assertion, named).
- Task 4: 8 source tests retargeted to the new accent-fill/accent-strong/bg-hover state (named in the batch report); full suite 2384/0 after.
- Task 5: --dur-fast/--dur/--ease once each, @keyframes pop-in once, reduced-motion block once in App.css, animation: pop-in twice; .playerbar and both fullscreen rules byte-identical to the before-copy; no new transition names a layout property; 3 clip-row/icon-btn assertions retargeted, full suite 2384/0.
- Build: NOT RUN here (.css is not compiled by the sandbox build check; the owner's vship build is the real gate).

## Owner must test live
1. The whole app looks matte and graphite instead of navy; panels, buttons and inputs share one radius and edge look.
2. Small labels are uppercase and quiet; chrome text is the sans font (the font file is present) while the text area, timecodes, counters, clip names and the status bar stay monospace.
3. Loop, Duck and every toggle read clearly as on or off in teal; Start Reading and the other primary buttons are filled teal and nothing else is.
4. Buttons press in and release smoothly; the slash menu and shortcuts panel fade in; with the OS reduce-motion setting on nothing animates.
5. The fullscreen Play and exit buttons do not slide; .playerbar keeps its existing collapse transition (it predates this batch and was not modified).
6. The phone layout at 360px is unchanged in layout; the Mixer, the clip editor, the Tag library and Settings still work and look consistent.
7. The waveforms and lanes keep their old colours (expected until the canvas batch); the Requests counter never changes.

## Known bugs / gaps
- Canvas colours are still hard-coded in JS (src/clipDraw.js 8, src/MixerVideo.jsx 2) — the canvas batch is next.
- The UI font is present (font/InstrumentSans.ttf and -Italic.ttf, added by the owner mid-batch) and is used by --font-ui; the italic face is not declared yet.
- Native title tooltips are unstyled by design.
- The Mixer/Clip editor switch (.switch-view-btn) has no JSX usage today, so its new surface is inert until it is wired.

## Open decisions
- Whether the Mixer lanes should fill the available mixer height (separate fix).
- The folder panel redesign (separate topic).
- Video stutter after the owner's live check (next batch).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-7, commits. vship stages code/tests/package/CHANGELOG/docs/backup-log but not docs/handoff or the new docs/ui-redesign-plan.md, so git add those two separately (vdocs).
2. Backup counter is 1; the next backup resets it and adds its row.
3. Canvas colours (next batch), then Mixer/clip editor layout, then one signature motion piece.

## Files not yet committed
No git in the sandbox and the P75 repo is not reachable from here, so this is inferred; check `git status --short` on the P75.
- src/theme.css, src/App.css (redesign tokens, surfaces, controls, motion)
- tests/themeTokens.test.mjs, tests/clipEditorSource.test.mjs, tests/clipRowPlaySource.test.mjs (retargeted assertions)
- package.json, CHANGELOG.md (0.2.337), docs/backup-log.md (counter 1)
- docs/handoff.md (this file), docs/ui-redesign-plan.md (new), docs/ui-inventory.md (new, task 1), docs/batch.md (status line)
vship stages code/tests/package/CHANGELOG/docs/backup-log, not docs/handoff.md or docs/ui-redesign-plan.md; vdocs stages docs/handoff.md, docs/ui-redesign-plan.md, docs/ui-inventory.md and docs/batch.md.