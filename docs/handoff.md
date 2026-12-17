# Handoff
Date: 2026-12-17. Version: 0.2.332-beta. Backup counter: 5 in docs/backup-log.md (BACKUP DUE).

## What was done
20261216-1 (0.2.328-beta): Mixer video UI batch. Task 1 DONE (read-only diagnosis, docs/mixer-video-diag-20261216.md, 65 lines): layout, Duck on video, video stutter and Loop buttons investigated; root causes UNPROVEN (browser/DOM needed). Task 2 DONE: new pure src/mixVideoWidth.js with 10 tests; not imported by app. Task 3 DONE: the video slider sets the video column WIDTH via --mixer-video-w (mixVideoWidth.js), lanes flex 1 1 0 with min-height 112px, no scrolling above the lane minimum, ResizeObserver redraw (2369/0/10). Task 4 DONE: every Mixer Loop button shows the same on-state highlight via play-active + aria-pressed (2373/0/10). Task 5 DONE (this file + mixer-handoff + refactor-handoff + codebase-map + batch.md Status). Review FIX (0.2.329-beta): removed the duplicate `max-width: 100%` that overrode the `max-width: 45%` cap on `.mixer-video-dock`; regression test for its absence; 2373/0/10. Review FIX (0.2.330-beta): added `align-self: start` to `.mixer-lane` so the lane no longer stretches to a taller grid row; it did not fix the voice lane, whose height came from its canvas (see below); 2373/0/10. Review FIX (0.2.331-beta): removed the hardcoded `max-width: 45%` cap on `.mixer-video-dock` so dock width is set solely by `--mixer-video-w`; retargeted four source tests to assert absence of it while keeping the `max-width: 100%` regression guard; 2373/0/10. Review FIX (0.2.332-beta): the voice lane canvas is now out of flow (`position: absolute; inset: 0` via `.mixer-lane:not(.mixer-lane-video) > .mixer-lane-canvas`, App.css:431) so it can no longer measure the lane and write its size back; that feedback loop is what kept the voice lane at the whole panel height while the other lanes stayed correct. Added a source test pinning the rule (tests/mixerLayoutFixSource.test.mjs). final npm test 2374/0/10.

## Verified here
- Final full npm test (fresh, after bookkeeping): 2374 pass, 0 fail, 10 suites on 0.2.332-beta.
- Focused `node --test tests/mixerLayoutFixSource.test.mjs`: 6 pass, 0 fail (includes the new canvas-out-of-flow test).
- node --check: NOT RUN — no .js/.mjs file changed; .css and .jsx cannot be compiled in the sandbox. The owner's vship build is the real check.
- The lane height itself is unproven here (no browser/DOM): the rule is pinned by a source test, and the live check is the owner's.

## Owner must test live
Run the production build (voice, then restart), not the dev server.
1. Mixer with a video loaded: the VOICE lane stays its normal height (not the whole panel) and SFX, MUSIC and VIDEO are unchanged; resizing the window and opening/closing the folder panel does not grow it.
2. No voice loaded: the lane still shows "No voice loaded." at normal height.
3. Voice blocks (if pushed clips) still drag, and the waveform draws sharp and fills the lane after a resize; the canvas redraws.
4. Everything else in the Mixer, the clip editor and the reader looks and works as before; the Requests counter is stable.

## Known bugs
- Duck on video: UNPROVEN — the plan sends `duck` to `duckNode` in the music path only (code confirmed); whether the browser duck is audible cannot be tested without a browser/DOM.
- Video stutter: UNPROVEN — likely `video.currentTime` correction each RAF frame when drift exceeds 0.15s; cannot be confirmed without a browser. Failure layer (e).
- Layout/video/audio/pointer behaviour: unproven here; only source tests and node --check pass. The lane-height fix needs the live check above.

## Open decisions
- The folder panel redesign (separate topic).
- Fixes for Duck on video and the video stutter after the owner reads the diagnosis (next batch).
- The clip editor visual alignment with the Mixer (separate topic).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-4, commits. vship stages code/tests/package but not docs, so git add the docs list separately.
2. Backup counter is 5 (BACKUP DUE). At 3, the next backup resets it.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.
4. Then the clip editor section (owner's next topic), then the 0.2.313 bug-fix batch (needs the symptom list).

## Files not yet committed
src/App.css, tests/mixerLayoutFixSource.test.mjs, package.json, CHANGELOG.md, docs/handoff.md (this file), docs/backup-log.md. vship does not stage docs, so the docs need their own git add line.