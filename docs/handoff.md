# Handoff

Date: 2026-12-15. Version: 0.2.327-beta (FIX: video duck stale audio + export video boundary). Backup counter: 0 in docs/backup-log.md (no BACKUP DUE; owner backed up v0.2.327-beta).

## What was done

20261215-4 (0.2.324-beta): feature/UI batch. Tasks 1-4 DONE, task 5 HALTED over the batch size limit, task 6 DONE (bookkeeping). Lane header rows pinned, folder panel 280px beside the lanes, lane heights 140-280 via --mixer-lane-h with the video column filling, Fullscreen API on the video stage with an Escape guard, Remove X and Replace refresh, new src/mixLaneSize.js and tests. 2339/0.

0.2.325-beta: the owner allowed the 4-file/>60-line scope the batch halted on, and the full video Duck fix landed: src/mixDuck.js (resampleMono, combineDuck, alignDuckToMix), src/MixerPanel.jsx (video PCM ref, cached voice/video/combined envelopes, plan+export duckEnv, enabled Duck button), src/mixCore.js (opts.duckEnv wins), src/mixExport.js (duckEnv parameter), src/mixPlan.js (videoDuck through the plan). tests/mixVideoDuck.test.mjs new; 7 existing tests retargeted; 2347/0/10.

0.2.326-beta: review fix only — the no-audio Duck title string and its three assertions; no behavior change. 2347/0/10.

0.2.327-beta (this task): the live duck pipeline was proven with a harness (real mixDuck/mixPlan/mixEngine, fake AudioContext: video Duck on gives a 0.2512-gain music curve, off gives none, both take the min). The red suite (5 failures) was stale or a real boundary bug: mixLoopDuckFix still pinned the 3-helper mixDuck import after resampleMono was added for the video PCM; mixVideoMix used mixDown's old result.left/right shape (mixDown has returned channels since 20261208, proven by mixLoopDuckFix and mixExport); and the export/video boundary was one sample early through float error (0.35-0.1 evaluated just under 0.25). Fixes: mixCore.js places the video on rounded sample bounds (start/end/loop period) so an exact offset stops on the first silent sample; MixerPanel.applyVideoFile now drops videoAudioRef and bumps videoAudioVersionRef so a replaced or failed-split video cannot keep the old duck envelope; two stale assertions retargeted (mixDown channels, the 4-helper import) and one new test guards the applyVideoFile drop. 2352/0/10.

2026-12-15 good night: handoff rewritten, fresh npm test 2352/0/10, backup counter reset to 0 by the owner's v0.2.327-beta backup; no code changed in the wrap-up.

## Verified here

- Final full npm test (fresh, this wrap-up): 2352 pass, 0 fail, 10 suites on 0.2.327-beta; full output /home/nestor/.hermes/profiles/coder/cache/terminal-output/out-1797318123-226026-a9e0.log (the review log /root/outbox/review/20261215-065147/npm-test.txt also holds the same 2352/0/10).
- node --check on the changed .js/.mjs files: mixCore.js, mixVideoMix.test.mjs, mixLoopDuckFix.test.mjs exit 0. The .jsx cannot be compiled here; the owner's vship build is the real check.
- wc -l: MixerPanel.jsx 3984, mixCore.js 121, mixVideoMix.test.mjs 72, mixLoopDuckFix.test.mjs 179, package.json 22, CHANGELOG.md 1378, docs/handoff.md (this file), docs/backup-log.md 114.
- Live duck harness (real modules, fake AudioContext): video Duck on -> curve min 0.2512 (loud part 1.5-2.0 s in that fixture, so 2.0 s reads 1), off -> no curve, both -> min 0.2512, offset 0.5 -> duck follows the offset. Proves plan -> engine curve, not the browser.
- App.jsx duplicate check: NOT RUN (App.jsx not changed).
- README.md: only says the version is in package.json (line 7), no hardcoded version; left alone, it matches the code.

## Owner must test live

1. Duck with a video: enable the video Duck button (enabled when a video audio track is available), play; the music drops where the video speaks and comes back after, never up; Duck off changes nothing.
2. Replace the video while Duck is on: the duck must follow the new video, not the old one. If the new video's audio split fails, the Duck button must be disabled with the exact reason and the old duck must stop.
3. Voice Duck + video Duck together: the music gain is the lower of the two envelopes, never the product and never louder than Duck off.
4. Offset the video and repeat: the duck follows the video offset; a negative offset keeps the mix correct; a video without audio leaves the Duck button disabled with the exact reason.
5. Export with Duck on (voice and/or video): the exported mix is ducked like the live preview; the WAV/MP3 plays back ducked; the video stops exactly at its end (no one-sample tail at an exact offset).
6. The earlier batch live checks still apply: lane header rows, folder panel, lane heights 140-280 and the video column filling, real fullscreen black with captions/Escape, Remove X and Replace refresh, and Loop/trim/fades/zoom/undo/redo/SFX/Space/Left/Right/Home/bottom bar unchanged with the Requests counter stable.
7. Build and lint through vship print no new warnings.

## Known bugs

- None known in code after this task. The Duck is implemented; browser/audio/video/fullscreen/file/layout/pointer are unproven here (no browser/DOM/audio in the sandbox).
- If the video audio split fails on the owner's file/browser (Duck disabled with "This video has no audio to duck from."), the fix needs a container demuxer/WebCodecs path (new dependency or bigger change): the owner's call, not changed here.
- The known breakage after 0.2.313 is a separate batch: not diagnosed or fixed here.

## Open decisions

- None for this fix. If the split/decode is the live blocker, the owner decides between a WebCodecs/demuxer path and accepting the current decode limitation.

## Next steps

1. Owner runs lint and the vship build, live-checks items 1-7, commits. vship stages code/tests/package but not docs, so git add the docs list separately.
2. Backup counter is 0 (no BACKUP DUE); the owner backed up v0.2.327-beta. If more behavior changes accumulate, the next backup resets it again.
3. If a live check fails, send the status-bar line and the panel; the next batch fixes that path (first the split/decode if the button is disabled, then the duck curve).
4. Then the clip editor section (owner's next topic), then the 0.2.313 bug-fix batch (needs the symptom list).

## Files not yet committed

This task: src/mixCore.js (121), src/MixerPanel.jsx (3984), tests/mixVideoMix.test.mjs (72), tests/mixLoopDuckFix.test.mjs (179), package.json (22), CHANGELOG.md (1378), docs/handoff.md (this file), docs/backup-log.md (114). vship does not stage docs, so the docs need their own git add line.