# Voice handoff

Date: 2026-12-11. Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/mixer-handoff.md, docs/studio-frame-diagnosis.md, docs/ui-pitfalls.md, docs/code-pitfalls.md, docs/mixer-range-browser-diagnosis.md, docs/mixer-timeline-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.268-beta. CHANGELOG has the 0.2.268-beta entry; the older gaps 0.2.233-beta and 0.2.234-beta are pre-existing and not fixed here. (handoff.md was stale at 0.2.258 when first written; the truth is package.json/CHANGELOG.)
- Backup counter: 3 (this task merged a behavior/UI change; the owner's backup reset it to 0 at 0.2.264-beta).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done
- 0.2.268-beta: batch 20261211-2 Studio redesign tasks 1-5 DONE (0.2.268-beta): indigo/teal/coral :root theme with old names kept and hard-coded greys aliased (themeTokens.test.mjs 6); three-zone .studio-head grid (1fr auto 1fr) with 32px segmented tabs and a portal slot (studioHeaderSource.test.mjs 7); Text toggle + scoped 33.33/66.67 Mix split, no storage key (studioTextDrawerSource.test.mjs 6); Mixer 208px header column, under-lane controls rows gone, empty SFX/MUSIC collapse to 44px dashed, toolbar before ruler, "Mixer saved" logged only (mixerTrackHeadersSource.test.mjs 5; mixerTrackLayout/mixerTimeline/mixerSfxLane/mixerHead/mixerMuteButton retargeted). Follow-up (same 0.2.268, no bump): the Mixer lanes were ~20% because .mixer-timeline-headers was a narrow flex item in the .mixer-body row flex; it now has flex 1 1 auto / min-width 0 (App.css:364) so the lanes span the width minus the 208px header column; the reader was already full width (App.jsx:2597 gridColumn '1 / -1' when mixerOpen + App.css:323 .reader-panel.mixer-open). Owner confirmed 'lanes are back on width'; Luna card t_391373f8 completed. Full npm test 2081 pass, 0 fail.
- 0.2.267-beta: fixed the Mixer video blob URL being revoked too early after the rail refactor. MixerVideo no longer revokes the object URL on unmount — the rail remounts that element for the collapsed tab and in StrictMode, and a revoke there killed a URL the panel still served, leaving the next <video> with ERR_FILE_NOT_FOUND. MixerPanel now owns the URL: it revokes the old one on replace and remove and the current one on a real unmount, with a mounted ref plus setTimeout(0) so a StrictMode remount survives. tests/mixerVideoSource.test.mjs and tests/mixerVideoRailSource.test.mjs retargeted from "the unmount revoke must stay" to the new ownership; the replace/remove revoke assertions are kept.
- 0.2.266-beta: Mixer video reference rail. The picture and Load/Replace moved out of the head into a right rail beside the lanes: collapsed 32px tab (video icon + "Video", no load button) when empty, dashed drop zone + Load video when expanded, picture + name/offset/duration + Replace video when loaded. Width = 240 × aspect clamped 200–420, 16:9 before metadata; the lane height caps the rail so a tall picture scrolls inside it. Dropping/selecting audio offers "This is audio — load as music?" and only Load as music calls the music loader; multiple files are rejected with "Drop one video file at a time." and load nothing; dragenter/dragover/dragleave/drop stop propagation so the panel root does not also load. Lane Remove collapses the rail and revokes the URL; the lane keeps mute, volume, Remove video audio and Remove video. The head keeps the source select and Download. Added videoRailWidth (16:9 -> 420, 2.39 -> 420, 1.0 -> 240, 0.5 -> 200, 1.5 -> 360, non-finite -> 420) and tests/mixerVideoRailSource.test.mjs; retargeted the old head/Load-video and 12px gap source assertions. Restyle: .mixer-panel 16px 20px padding/16px gap, .mixer-lanes/.mixer-track/.mixer-head-group 16px gaps; lane height 140px and the 160px name column unchanged; 900px rail-to-card breakpoint and 560px stack.
- 0.2.264-beta: the playhead line now stops at the music lane bottom too, using the same measured lanes range as the range tint and zoom, so it no longer runs under the MUSIC volume slider; the ruler keeps its own playhead handle. tests/mixerRangeSource.test.mjs gained a playhead assertion; full npm test 2009 pass, 0 fail.
- 0.2.263-beta: Mixer range controls. New Toggle the range button (two square brackets) sits next to Zoom in/out: with no range it starts the full mix and highlights; with a range it clears it; aria-pressed follows the range. The ruler's X clear button is gone. The range tint and the range Zoom button stop at the music lane bottom (measured against the lanes wrap in a layout effect) instead of running under the music volume slider; the zoom moved to the range's bottom-right, outside the ruler. Loop playback restarts at the range in, not 0, when the mix ends with a range set. tests/mixerRangeSource.test.mjs and tests/mixerPlayheadDragSource.test.mjs updated; no test weakened.
- 0.2.262-beta: Shift + left drag in any Mixer lane scrubs the timeline (playhead/readout painted to the DOM, audio pauses on the first move and resumes on release, the click after the drag is skipped); the ruler keeps Shift + drag for the preview range and lane controls, trim/fade handles and range handles keep their own behaviour; the box-select no longer starts on Shift in a lane. src/MixerPanel.jsx, src/shortcuts.js, README.md; full npm test 2007 pass, 0 fail.
- 0.2.261-beta: fixed the Mixer video blob URL being revoked too early in StrictMode; the URL is revoked on unmount only and MixerPanel revokes the old URL on replace. tests/mixerVideoSource.test.mjs updated.
- Earlier today: 0.2.259-0.2.260 (space with a lane slider focused, click-away blur) as listed in the previous handoff; 0.2.238-0.2.258 are the Mixer save/session/video/clip work listed there.
- UNITS RULE (hard): every view value in the Mixer is in SAMPLES; opening/closing/resizing the panel changes lane width in pixels only, and browserOpen stays in both lane draw effect deps. Panel stays read-only: read permission only, no createWritable, no fetch, no speech requests.

## Verified
- npm test: 2081 pass, 0 fail (final run at 0.2.268-beta after the batch and the lanes-width fix; the pre-bookkeeping run on the same code was also 2081 pass). node --check passes on tests/mixerVideoSource.test.mjs and tests/mixerVideoRailSource.test.mjs; the revoke-policy scenario passed in /root/outbox/review/t_ee27746a/scenario.mjs (StrictMode remount, replace, remove, real unmount, cycles). MixerPanel.jsx/MixerVideo.jsx cannot be compiled here (owner's vship build is the real check). Each edit verified with grep/read around the changed lines and the source-scan tests.
- NOT verified: build, lint, browser rendering, all drag/keyboard/layout behaviour, IndexedDB round trips, permission prompts, preview playback, real audio, saved files, live network. The rail width/height, the tab/card breakpoints, the audio offer and the lane-remove collapse need the owner's live check; so does the new live revoke check: restore a video, replace it, remove it, close/reopen the Mixer and reload with a restored video, with no blob ERR_FILE_NOT_FOUND.

## Owner must test live
1. Empty Mixer: the right side shows a 32px tab (video icon + "Video", no Load button); click expands a dashed drop zone with "Drop video here" and Load video; drop/select a video loads it into the rail with name/offset/duration.
2. Loaded: the rail sits right of the lanes at 200–420px from aspect (16:9 ~420, 2.39 ~420 but shorter, 0.5 ~200 but taller); picture plays/seeks and the strip drags; the head has no Load video; the lane has mute, volume, Remove video audio and Remove video; Replace replaces and revokes the old URL; Remove video collapses the rail to the tab.
3. Drop/select audio: the inline "This is audio — load as music?" offer appears; Load as music loads music, Cancel does nothing. A non-video shows the exact rejection; multiple files show "Drop one video file at a time." and load nothing. Dropping on the tab also works.
4. Restore a saved mix: the rail appears with the restored video and correct name/offset/duration; mute/volume/audio-removed survive; an audio-removed video keeps the picture muted and the lane waveform absent.
5. Narrow 1200/900/768/390: at 900 the rail becomes a horizontal card below the lanes; at 768/390 it stays a card (stacked at 560); no horizontal overflow; the playhead and lanes stay aligned; the collapsed tab becomes a horizontal strip.
6. Restyle: same four lanes stacked, 16px panel/lane/track/head gaps, lane height 140px, 160px name column; transport, export, undo/redo, range, loop, duck and SFX behave as before.
7. Build and lint on the P75 (vship); the sandbox cannot compile .jsx/.css or run a browser.

### Batch 20261211-2 live list (owner)
- New theme: dark indigo, not black, teal as the main colour, coral only on the playhead, cut markers, blade tool and SFX waveform; text and muted text readable.
- Head has the same three zones in Clips and Mix; tab switch and Close do not move when switching; active tab clearly teal.
- Text toggle shows/hides the Text panel in both tabs with the right widths and never changes the saved widths.
- In Mix each lane has its header on the left with mute, volume and its buttons; lanes line up with the ruler; the single coral playhead runs across all lanes.
- Empty SFX and music lanes are thin strips that still accept clicks and file drops; the toolbar row sits above the ruler and every button works; "Mixer saved" shows only in the status bar.
- Zoom, trim, fades, snap, undo and redo, Loop, Duck and the clip editor cuts, clip list and downloads are unchanged; phone layout at 360px is unchanged.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197; the 0.2.233/0.2.234 gaps noted above.
- docs/codebase-map.md does not list src/mixBrowseTree.js and src/mixBrowseStore.js.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; Duck may pump (owner tunes by ear); range is not saved with the project; no range fades; effect badges match by name so >40-char effect names may miss their dot; second effects row timing not yet checked; Undo/Redo buttons keep their musicInfo gate (keyboard undo works without music).
- SFX lane has no loop control by design (0.2.242-beta); the per-clip loop flag exists in the data but is not exposed.
- SFX lane warnings for file rejection and no-voice still sit under the lane and do not auto-hide; only the row-limit refusal is status-only (0.2.243-beta).
- The rail height is capped by a layout effect that measures the lanes wrap on redraw/warning changes; an unusual panel resize that does not redraw may lag one frame.
- The controls row is wide (540px slider); with a 420px rail the lanes can be tight around 1200px — check 1200/900 live.
- package-lock.json's root version still reads 0.1.59-alpha (pre-existing; package.json is the source of truth per AGENTS.md); the owner's vship build is the check.
- .jsx/.css compile, tree rendering/keyboard/drag/layout, IndexedDB/permissions, preview playback, rail width/height and the narrow breakpoints are unproven here; owner's vship build and live check are the real test.
- Mixer lanes width: fixed (App.css:364 flex 1 1 auto / min-width 0 on .mixer-timeline-headers; the reader was already full width via App.jsx:2597 + App.css:323); owner confirmed 'lanes are back on width' and the panel fills the window. No known width gap remains.

## Deferred ideas
- One Export menu replacing Download, SRT and per-lane downloads; folding the bottom player bar into the timeline transport; clips as blocks on the voice lane; the step-based workflow.

## READY TO COMMIT (separate git add line per file; vship does not stage docs)
git add docs/batch-20261211.md
git add docs/handoff.md
git add docs/mixer-handoff.md
git add docs/mixer-plan.md
git add docs/clip-editor-handoff.md
git add docs/studio-frame-diagnosis.md

## Open decisions
Drop an effect at the pointer position instead of the playhead; dragging a whole folder onto the Effects lane; a resizable panel width; Firefox support; range keyboard fine-tune arrows (idea 1, not implemented); saving the range with the project; range fades. Earlier: Push to Mixer and Open mix in clip editor; markers inside the music; when to remove Duck; saving mixer settings; chunk-row memoization after a live lag measurement. None new for the rail.

## Next steps in order
1. Owner runs the live list above (items 1-7), then commits (vship plus docs; check the P75).
2. Fix whatever the live list turns up (first candidates: the 1200px controls width with a 420px rail, the rail cap one-frame lag, the 560px stack).
3. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
Today's session: src/VideoRail.jsx (new), src/MixerPanel.jsx, src/MixerVideo.jsx, src/mixVideo.js, src/App.css, tests/mixVideo.test.mjs, tests/mixerVideoRailSource.test.mjs (new), tests/mixerReadabilitySource.test.mjs (12->16px retarget), tests/studioTabsSource.test.mjs (head/Load-video retarget), package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/mixer-handoff.md. vship stages src and tests and package.json/CHANGELOG/backup-log; docs/handoff.md and docs/mixer-handoff.md go with vdocs. Before-copies for the two retargeted tests are in /root/outbox/review/t_ee27746a/before/; the 0.2.266 packet reported them MISSING.
Backup v0.2.264-beta made 2026-12-11 (counter reset to 0, then incremented to 3 by the 0.2.267 task); check on the P75 whether the commit is in.
Task log: 0.2.256-0.2.262 as listed earlier; 0.2.263-beta = range toggle, range bottom, loop restart; 0.2.264-beta = playhead lane bottom; 0.2.266-beta = video rail + restyle; 0.2.267-beta = Mixer video blob URL revoke lifecycle (MixerVideo no longer revokes on unmount; MixerPanel owns the URL and revokes on replace/remove and a real unmount with a StrictMode-safe mounted ref + setTimeout; two source tests retargeted); backup v0.2.264-beta 2026-12-11, counter 3. Nothing else pending.