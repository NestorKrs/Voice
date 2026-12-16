# Handoff
Date: 2026-12-16. Version: 0.2.331-beta. Backup counter: 4 in docs/backup-log.md (BACKUP DUE).

## What was done
20261216-1 (0.2.328-beta): Mixer video UI batch. Task 1 DONE (read-only diagnosis, docs/mixer-video-diag-20261216.md, 65 lines): layout, Duck on video, video stutter and Loop buttons investigated; root causes UNPROVEN (browser/DOM needed). Task 2 DONE: new pure src/mixVideoWidth.js (VIDEO_MIN_PX/MAX_FRACTION, LANES_MIN_PX, FOLDER_PANEL_PX, videoWidthLimits/videoWidthPx) with 10 tests; not yet imported by app (2362/0/10). Task 3 DONE: the video slider under the video now sets the video column WIDTH (0-100 percent, min 360px, max half the stage row, at most the room left for lanes) via --mixer-video-w on .mixer-stage-row read by the dock as flex: 0 0 var(--mixer-video-w); lanes flex 1 1 0 with min-height 112px; no scrolling above the lane minimum; stage-row width tracked by ResizeObserver; lanes-block ResizeObserver bumps redraw once per frame (2369/0/10). Task 4 DONE: every Mixer Loop button (music lane, video lane, bottom row) shows the same on-state highlight via play-active + aria-pressed, covered by one extended CSS rule (.mixer-lane-buttons .icon-btn.play-active added to App.css:76) (2373/0/10). Task 5 DONE (this file + mixer-handoff + refactor-handoff + codebase-map + batch.md Status). Review FIX (0.2.329-beta): removed the duplicate `max-width: 100%` that overrode the `max-width: 45%` cap on `.mixer-video-dock` (App.css:470), so the video column width cap is effective; added a regression test asserting no `max-width: 100%` in the dock rule; final npm test 2373/0/10. Review FIX (0.2.330-beta): removed `align-items: stretch` overshoot on `.mixer-lane` grid items by adding `align-self: start`, so voice lane no longer renders at extreme height; other lanes unaffected; final npm test 2373/0/10. Review FIX (0.2.331-beta): removed the hardcoded `max-width: 45%` cap on `.mixer-video-dock` so dock width is set solely by `--mixer-video-w` (computed by mixVideoWidth.js) as designed; retargeted four source tests to assert absence of `max-width: 45%` while keeping the `max-width: 100%` regression guard; final npm test 2373/0/10.

## Verified here
- Final full npm test (fresh): 2373 pass, 0 fail, 10 suites on 0.2.331-beta.
- node --check on changed .js/.mjs files: mixVideoWidth.js, mixVideoWidth.test.mjs, mixerVideoWidthSource.test.mjs, mixerLoopHighlightSource.test.mjs exit 0. The .jsx and .css cannot be compiled here; the owner's vship build is the real check.
- JSX/CSS layout, video width, lane height, Loop highlight, Duck and video stutter are unproven here (no browser/DOM/audio in the sandbox).

## Owner must test live
Run the production build (voice, then restart), not the dev server.
1. Load a video: drag the slider under it: the video column gets wider, the lanes shrink, the height never changes and the page never scrolls, at any slider value, with the folder panel open and closed; the captions and the slider stay visible; the lane waveforms redraw sharp at the new width.
2. A small window: lanes keep at least 112px each and only then does a scrollbar appear.
3. Fullscreen, Remove video (X) and Replace video (refresh arrow) work as before.
4. Every Loop icon in the Mixer (music lane, video lane, bottom row, any SFX loop) is highlighted when on and plain when off.
5. Everything else in the Mixer, the clip editor and the reader looks and works as before; the Requests counter is stable.

## Known bugs
- Duck on video: UNPROVEN — the plan sends `duck` to `duckNode` in the music path only (code confirmed); whether the browser duck is audible cannot be tested without a browser/DOM.
- Video stutter: UNPROVEN — likely `video.currentTime` correction each RAF frame when drift exceeds 0.15s; cannot be confirmed without a browser. Failure layer (e).
- Layout/video/audio/pointer behaviour: unproven here; only source tests and node --check pass.

## Open decisions
- The folder panel redesign (separate topic).
- Fixes for Duck on video and the video stutter after the owner reads the diagnosis (next batch).
- The clip editor visual alignment with the Mixer (separate topic).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-5, commits. vship stages code/tests/package but not docs, so git add the docs list separately.
2. Backup counter is 4 (BACKUP DUE). At 3, the next backup resets it.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.
4. Then the clip editor section (owner's next topic), then the 0.2.313 bug-fix batch (needs the symptom list).

## Files not yet committed
src/mixVideoWidth.js, tests/mixVideoWidth.test.mjs, src/MixerPanel.jsx, src/App.css, tests/mixerVideoWidthSource.test.mjs, tests/mixerLoopHighlightSource.test.mjs, package.json, CHANGELOG.md, docs/handoff.md (this file), docs/backup-log.md, docs/mixer-handoff.md, docs/refactor-handoff.md, docs/codebase-map.md, docs/batch.md, docs/mixer-video-diag-20261216.md. vship does not stage docs, so the docs need their own git add line.
