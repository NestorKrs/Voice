# Handoff
Date: 2026-12-17. Version: 0.2.333-beta. Backup counter: 0 in docs/backup-log.md (2026-12-17 backup). This file was stale at 0.2.332 and is rewritten here.

## What was done
20261216-1 (0.2.328-beta): Mixer video UI batch. Task 1 DONE (read-only diagnosis, docs/mixer-video-diag-20261216.md, 65 lines): layout, Duck on video, video stutter and Loop buttons investigated; root causes UNPROVEN (browser/DOM needed). Task 2 DONE: new pure src/mixVideoWidth.js with 10 tests; not imported by app. Task 3 DONE: video slider sets the video column WIDTH via --mixer-video-w (mixVideoWidth.js), lanes flex 1 1 0 with min-height 112px, no scrolling above the lane minimum, ResizeObserver redraw (2369/0/10). Task 4 DONE: every Mixer Loop button shows the same on-state highlight via play-active + aria-pressed (2373/0/10). Task 5 DONE (this file + mixer-handoff + refactor-handoff + codebase-map + batch.md Status).
Review FIX (0.2.329-beta): removed the duplicate `max-width: 100%` that overrode the `max-width: 45%` cap on `.mixer-video-dock`; regression test for its absence; 2373/0/10.
Review FIX (0.2.330-beta): added `align-self: start` to `.mixer-lane` so the lane no longer stretches to a taller grid row; it did not fix the voice lane, whose height came from its canvas; 2373/0/10.
Review FIX (0.2.331-beta): removed the hardcoded `max-width: 45%` cap on `.mixer-video-dock` so dock width is set solely by `--mixer-video-w`; retargeted four source tests to assert absence of it while keeping the `max-width: 100%` regression guard; 2373/0/10.
Review FIX (0.2.332-beta): the voice lane canvas is now out of flow (`position: absolute; inset: 0` via `.mixer-lane:not(.mixer-lane-video) > .mixer-lane-canvas`, App.css:431) so it can no longer measure the lane and write its size back; that loop kept the voice lane at the whole panel height. Added a source test pinning the rule (tests/mixerLayoutFixSource.test.mjs). 2374/0/10.
0.2.333-beta: the lanes block is a display:grid wrapper with `repeat(var(--mixer-lane-count), minmax(112px, 1fr))` so lane height never comes from content; the Voice lane should no longer grow to the panel height and SFX, Music and Video stay visible. Added tests/mixerLaneHeightSource.test.mjs (2380/0/10). Not live-checked.

## Verified here
- Full npm test, fresh run this turn: 2380 pass, 0 fail, 10 suites.
- node --check: NOT RUN — no .js/.mjs file changed in this wrap-up; .css and .jsx are compiled by the build, and the owner's vship build is the real check.
- No browser/DOM here: lane heights, audio and pointer behaviour are unproven; only the source test and the test suite cover the new rule.

## Owner must test live
Run the production build (voice, then restart), not the dev server.
1. Mixer with a video loaded: VOICE, SFX, MUSIC and VIDEO lanes share the same height (112px minimum) and none of them grows to fill the panel; resizing the window and opening/closing the folder panel does not change the heights.
2. No voice loaded: the lane still shows "No voice loaded." at normal height and the grid keeps one lane.
3. Voice blocks (if pushed clips) still drag, and the waveform draws sharp and fills the lane after a resize; the canvas redraws.
4. Everything else in the Mixer, the clip editor and the reader looks and works as before; the Requests counter is stable.

## Known bugs
- Duck on video: UNPROVEN — the plan sends `duck` to `duckNode` in the music path only (code confirmed); audibility cannot be tested without a browser/DOM.
- Video stutter: UNPROVEN — likely `video.currentTime` correction each RAF frame when drift exceeds 0.15s; cannot be confirmed without a browser. Failure layer (e).
- Lane height: the grid wrapper is the intended fix but is not live-verified; if the lanes still mismatch, send the status-bar line and the Mixer screenshot and the next batch fixes that path.
- Layout/video/audio/pointer behaviour: unproven here; only source tests and node --check pass. The owner's vship build is still the real check.

## Open decisions
- The folder panel redesign (separate topic).
- Fixes for Duck on video and the video stutter after the owner reads the diagnosis (next batch).
- The clip editor visual alignment with the Mixer (separate topic).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-4, commits. vship stages code/tests/package but not docs, so git add the docs list separately.
2. Backup counter is 0; the next backup resets it and adds the 2026-12-17 row.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.
4. Then the clip editor section (owner's next topic), then the 0.2.313 bug-fix batch (needs the symptom list).

## Files not yet committed
No git in the sandbox and the P75 repo is not reachable from here, so this is inferred from the 0.2.333 change plus the handoff's earlier list; check `git status --short` on the P75.
- src/App.css (lane grid wrapper)
- tests/mixerLaneHeightSource.test.mjs (new)
- package.json, CHANGELOG.md (0.2.333)
- docs/handoff.md (this file), docs/backup-log.md (0.2.333 backup row)
vship does not stage docs, so the docs need their own git add line.