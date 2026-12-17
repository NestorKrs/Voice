# Handoff
Date: 2026-12-17. Version: 0.2.336-beta. Backup counter: 0 in docs/backup-log.md (the backup was made; the table keeps one row per version). This file is current.

## What was done
20261217-3 (0.2.336-beta): Duck icon/highlight parity. The SFX and MUSIC Duck buttons now use the video lane's speaker-with-X icon (the down-arrow is gone from all three), and the VIDEO Duck button gained the shared play-active class, so all three are the same icon and fully highlighted when toggled. Before: MUSIC/SFX used a down-arrow with the full accent and VIDEO had no play-active (a hover tint when on); after: all three use the speaker-with-X icon and the same accent fill when on. The audio logic is unchanged.
20261217-2 (0.2.335-beta): Mixer video dock and Duck fix. The video dock now measures the four-lane block and takes that exact height through a `--mixer-dock-height` CSS variable, so the dock and the lanes share one height at every size-slider value, including the maximum; the old ~171 px overlap is gone. The MUSIC and VIDEO captions moved inside their lanes and the VIDEO lane is a flex column, so all four lane boxes are equal (112 px each at the 112 px minimum). The size slider uses the shared `.pill-slider` thumb and a "Size" bubble. The video Duck now works: a persistent per-element Web Audio graph (source -> duck gain -> volume gain) is created once per video element and the duck gain is written every frame from the engine clock with the voice envelope, so the video ducks under the voice live; mixDown/renderMix apply the same voice envelope to the video PCM when `videoDuck` is on, so the export matches. The music duck still uses the voice+video minimum.
Backup done 2026-12-17: the counter was reset to 0; the 0.2.336-beta row in docs/backup-log.md is the informative bookkeeping row, and a new "backup made" row would duplicate that version, so none was added (one row per version).

## Verified here
- Full npm test (the good-night run): 2383 pass, 0 fail, 10 suites, duration 19762.528626 ms; full output /home/nestor/.hermes/profiles/coder/cache/terminal-output/out-1797481941-353546-c30.log.
- Focused `node --test tests/mixerFxButtonsSource.test.mjs`: 9 pass, 0 fail (the retargeted Duck icon test + the new video play-active test).
- Browser before/after at 1366x768 (the duck task): before MUSIC/SFX were the down-arrow with the full accent and VIDEO had no play-active (hover tint when on); after all three are the speaker-with-X icon with the same full accent when on (`icon-btn play-active`, background rgb(79,169,162), color rgb(20,24,36)). Logs: /root/outbox/review/20261217-041416/duck-before.txt and duck-after.txt; screenshots pre-change-before/after.png and after-change-before/after.png.
- Build: `npx vite build --outDir /tmp/dist-check`, exit 0 (existing chunk-size warning).
- node --check on the changed test file: ok.

## Owner must test live
1. The new visual: load a music and an SFX clip, press each Duck on/off, and confirm all three (MUSIC, SFX, VIDEO when a video is loaded) show the same speaker-with-X icon and the same highlighted fill; no down-arrow and no unhighlighted VIDEO. With no video audio, the VIDEO Duck stays disabled with its exact reason.
2. Mixer with a voice and a video: load the video, press Duck on, play, and hear the video drop under the voice; press Duck off and hear it return. Check the export with Duck on/off matches.
3. Resize the window and drag the size slider to the minimum and maximum: the dock and the four lanes stay the same height, no overlap.
4. MUSIC/VIDEO captions sit inside their lanes with the name centred and the duration at the right; all four lanes equal height.
5. The size slider looks like the other sliders (shared thumb, "Size" bubble).
6. Removed video audio still mutes the picture and the lane; volume/mute still work.

## Known bugs
- Lane height: stable at the 112 px minimum, not filling the extra mixer height (separate height-chain fix; this task only aligns the dock to whatever the lanes are).
- Duck on video: FIXED (live + export); the owner's live listen is the remaining check.
- Video stutter: UNPROVEN (likely video.currentTime correction per RAF when drift > 0.15 s).
- Test media note: a MediaRecorder WebM reports Infinity duration until seeked, so the browser harness reloads the clip once before the split; a real MP4/MOV loads and ducks without that step.

## Open decisions
- Whether the mixer lanes should fill the available mixer height (separate fix) or stay at the 112 px minimum.
- The folder panel redesign (separate topic).
- Video stutter after the owner's live check (next batch).

## Next steps
1. Owner runs lint and the vship build, live-checks items 1-6, commits. vship stages code/tests/package/CHANGELOG/docs/backup-log but not docs/handoff, so git add docs/handoff.md separately (vdocs).
2. Backup counter is 0 (the backup was done): no backup due; the next backup resets it and adds its row.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path.

## Files not yet committed
No git in the sandbox and the P75 repo is not reachable from here, so this is inferred; check `git status --short` on the P75.
- src/MixerPanel.jsx (duck icon/highlight parity: SFX/MUSIC icons, VIDEO play-active class)
- tests/mixerFxButtonsSource.test.mjs (retargeted Duck icon test + new video play-active test)
- package.json, CHANGELOG.md (0.2.336)
- docs/handoff.md (this file), docs/backup-log.md (counter 0, 0.2.336 row)
vship stages code/tests/package/CHANGELOG/docs/backup-log, not docs/handoff; vdocs stages docs/handoff.md.
