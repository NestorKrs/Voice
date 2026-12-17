# Handoff
Date: 2026-12-17. Version: 0.2.334-beta. Backup counter: 1 in docs/backup-log.md. This file is current.

## What was done
20261217-1 (0.2.334-beta): fixed the Mixer lanes growing without bound. Root cause: the Music lane canvas sits inside .mixer-wave-box, so the absolute-canvas rule with a direct-child selector (`>`) missed it; the in-flow canvas measured the lane and wrote its size back on every redraw, ratcheting the lane height. Broadened the rule to a descendant (`.mixer-lane:not(.mixer-lane-video) .mixer-lane-canvas`, App.css:433) so every non-video lane canvas is out of flow. Retargeted tests/mixerLayoutFixSource.test.mjs and tests/mixerLaneHeightSource.test.mjs to the descendant selector and added a nested music-canvas assertion. Live check at 1366x768: .mixer-lanes 368 px and rows 112 px each, flat for 6 s, growth 0.
0.2.333-beta: the lanes block is a display:grid wrapper with repeat(var(--mixer-lane-count), minmax(112px, 1fr)); added tests/mixerLaneHeightSource.test.mjs (2380/0/10).
0.2.332-beta: the voice lane canvas is out of flow via the direct-child rule; that loop kept the voice lane at the whole panel height. Added tests/mixerLayoutFixSource.test.mjs (2374/0/10).

## Verified here
- Full npm test, fresh run after the fix and bookkeeping: 2380 pass, 0 fail, 10 suites (log: /root/outbox/review/20261217-021103/npm-test.txt).
- Browser check at 1366x768, reader stopped, one mocked 2 s WAV: lanes 368 px, rows 112 px each, music canvas position absolute, growth 0 over 6 s.
- node --check on both changed test files: ok.
- Build: vite build to /tmp/dist-check, exit 0.

## Owner must test live
1. Mixer with a voice: VOICE, SFX, MUSIC (and VIDEO if loaded) lanes stay at the 112 px minimum and do not grow; resizing and opening/closing the folder panel does not change the heights.
2. If you want the lanes to fill the taller mixer area instead of sitting at the 112 px minimum, that is a separate height-chain fix; this fix only stops the runaway.
3. Everything else in the Mixer, clip editor and reader works as before; the Requests counter is stable.

## Known bugs
- Lane height: stable at the 112 px minimum, not filling the extra mixer height. The grid's parent chain has no definite height for the lanes wrapper; a fill fix is a separate layout change.
- Duck on video: UNPROVEN (plan sends duck in the music path only; audibility needs a browser).
- Video stutter: UNPROVEN (likely video.currentTime correction per RAF when drift > 0.15 s).
- Layout/video/audio/pointer behaviour: not live-proven beyond the lane measurement; the owner's vship build is the real check.

## Open decisions
- Whether the mixer lanes should fill the available mixer height (separate fix) or stay at the 112 px minimum.
- The folder panel redesign (separate topic).
- Duck on video and video stutter after the owner reads the diagnosis (next batch).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-3, commits. vship stages code/tests/package but not docs, so git add the docs list separately.
2. Backup counter is 1; the next backup resets it and adds the 2026-12-17 row.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.

## Files not yet committed
No git in the sandbox and the P75 repo is not reachable from here, so this is inferred; check `git status --short` on the P75.
- src/App.css (descendant canvas rule)
- tests/mixerLayoutFixSource.test.mjs (retargeted, nested-canvas assertion)
- tests/mixerLaneHeightSource.test.mjs (retargeted, nested-canvas assertion)
- package.json, CHANGELOG.md (0.2.334)
- docs/handoff.md (this file), docs/backup-log.md (counter 1)
vship does not stage docs, so the docs need their own git add line.