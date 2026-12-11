# Voice handoff

Date: 2026-12-11. Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/mixer-handoff.md, docs/studio-frame-diagnosis.md, docs/ui-pitfalls.md, docs/code-pitfalls.md, docs/mixer-range-browser-diagnosis.md, docs/mixer-timeline-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.270-beta. CHANGELOG has the 0.2.270-beta entry; the older gaps 0.2.233-beta and 0.2.234-beta are pre-existing and not fixed here. (handoff.md was stale at 0.2.258 when first written; the truth is package.json/CHANGELOG.)
- Backup counter: 6 (this task merged a behavior/UI change; the owner's backup reset it to 0 at 0.2.264-beta).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done
- 0.2.270-beta: the studio switcher is now ONE fixed tab strip (Mixer then Clip editor) in the reader-head centre column with ONE fixed actions zone beside it (the portal slot plus the mode Close), so switching modes no longer moves or jiggles the switcher; the single strip binds aria-selected to mixerOpen/editorOpen and each tab is a no-op when active and otherwise closes the current mode and opens the other (Mixer tab: setStudioTextOpen(false); closeClipEditor(); openMixer(true); Clip editor tab: setStudioTextOpen(true); closeMixer(); openClipEditor()), and the Close binds closeMixer when mixerOpen and closes/clips the editor otherwise. The two old per-mode strips and their branch-only Close are gone; tests/studioTabsSource, editorMixerSwitchSource, studioHeaderSource, mixerHeadSource, mixerHeadGroupSource, mixerLayoutSource and clipEditorSource retargeted to the single fixed strip (markup assertions, not removed imports). Full npm test 2083 pass, 0 fail.
- 0.2.269-beta: Studio tabs renamed to "Mixer" and "Clip editor" in a fixed order (Mixer first, Clip editor second) in both reader-head tab strips so pressing one can no longer swap the other's label; the Text toggle is rendered only in the Clip editor branch and the app-root drawer class is gated on editorOpen so it no longer applies in Mix (the Mixer has no text editor); the Mixer video rail gains an Export SRT button that writes the voice captions (captionSegments) as <name>.srt through buildSrt and the same picker-first saveFile flow as the Clip editor, disabled with "Load a video first." when no video is loaded. tests/studioTabsSource.test.mjs and tests/editorMixerSwitchSource.test.mjs retargeted from the old "Clips"/"Mix" labels and the old mixerOpen drawer condition to the new ones; tests/studioTextDrawerSource.test.mjs drawer condition retargeted to editorOpen; tests/srtExportSource.test.mjs new (2). Full npm test 2083 pass, 0 fail.
- 0.2.268-beta: batch 20261211-2 Studio redesign tasks 1-5 DONE (indigo/teal/coral :root theme; three-zone .studio-head grid with 32px segmented tabs and a portal slot; Text toggle + scoped 33.33/66.67 Mix split with no storage key; Mixer 208px header column, under-lane controls rows gone, empty SFX/MUSIC collapse to 44px dashed, toolbar before ruler, "Mixer saved" logged only). Follow-up (same 0.2.268, no bump): the Mixer lanes were ~20% because .mixer-timeline-headers was a narrow flex item in the .mixer-body row flex; it now has flex 1 1 auto / min-width 0 (App.css:364) so the lanes span the width minus the 208px header column; the reader was already full width. Owner confirmed "lanes are back on width"; Luna card t_391373f8 completed. Full npm test 2081 pass, 0 fail.
- 0.2.267-beta: fixed the Mixer video blob URL being revoked too early after the rail refactor. MixerVideo no longer revokes the object URL on unmount; MixerPanel owns the URL and revokes the old one on replace and remove and the current one on a real unmount, with a mounted ref plus setTimeout(0) so a StrictMode remount survives. tests/mixerVideoSource.test.mjs and tests/mixerVideoRailSource.test.mjs retargeted.
- 0.2.266-beta: Mixer video reference rail (collapsed 32px tab, dashed drop zone + Load video, picture + name/offset/duration + Replace video, aspect-derived width 200-420, 16:9 before metadata; audio drop offers the inline music choice; one file per drop; lane Remove collapses the rail; head keeps source select and Download; lane keeps mute/volume/Remove video audio/Remove video). Added videoRailWidth and tests/mixerVideoRailSource.test.mjs; restyle 16px padding/gap, lane height 140px, 160px name column; 900px rail-to-card and 560px stack.
- 0.2.264-beta: playhead stops at the music lane bottom too (same measured lanes range as the range tint and zoom); ruler keeps its own playhead handle. tests/mixerRangeSource.test.mjs gained a playhead assertion; 2009 pass, 0 fail.
- 0.2.263-beta: Mixer range controls (Toggle the range button with a two-brackets icon next to Zoom in/out, starts the full mix when no range and clears it when one does, highlights when on; the range tint and range Zoom stop at the music lane bottom; zoom moved to the range's bottom-right; Loop restarts at the range in when the mix ends with a range set). tests/mixerRangeSource.test.mjs and tests/mixerPlayheadDragSource.test.mjs updated.
- 0.2.262-beta: Shift + left drag in any Mixer lane scrubs the timeline (playhead/readout follow the pointer, audio pauses on the first move and resumes on release, the click after the drag is skipped); the ruler keeps Shift + drag for the preview range; lane controls, trim/fade handles and range handles keep their own behaviour; the box-select no longer starts on Shift in a lane. src/MixerPanel.jsx, src/shortcuts.js, README.md; 2007 pass, 0 fail.
- 0.2.261-beta: fixed the Mixer video blob URL revoked too early in StrictMode; the URL is revoked on unmount only and MixerPanel revokes the old URL on replace.
- 0.2.256-0.2.260: Mixer save wiring, mix store, clip SRT next to Download clips, Cut at sentences, pure modules (srt.js, mixArrange.js, sentenceCuts.js, mixSaveModel.js), and the space-with-lane-slider / click-away-blur fixes as listed in the previous handoff; 0.2.238-0.2.258 are the Mixer save/session/video/clip work.
- UNITS RULE (hard): every view value in the Mixer is in SAMPLES; opening/closing/resizing the panel changes lane width in pixels only, and browserOpen stays in both lane draw effect deps. Panel stays read-only: read permission only, no createWritable, no fetch, no speech requests.

## Verified
- npm test: 2083 pass, 0 fail (final run at 0.2.270-beta after the switcher consolidation and the bookkeeping; the pre-bookkeeping run on the same code was also 2083 pass). node --check clean on the seven retargeted test .mjs files; the App.jsx duplicate check prints no duplicate 2-space const lines for names this task introduced; the wiring proof (one .studio-tabs, one .reader-head-slot, aria-selected={mixerOpen/editorOpen}, the mode-dependent Close onClick) is in the report. MixerPanel.jsx/VideoRail.jsx/App.jsx cannot be compiled here (owner's vship build is the real check). Each edit verified with grep/read around the changed lines and the source-scan tests.
- NOT verified: build, lint, browser rendering, all drag/keyboard/layout behaviour, IndexedDB round trips, permission prompts, preview playback, real audio, saved files, live network. The switcher's fixed position/no-jiggle live, the tab/Close mode behaviour live, and the rail width/height and the narrow breakpoints need the owner's live check.

## Owner must test live
1. Reader head, Mixer then Clip editor: one fixed tab strip in the centre and one fixed actions zone (portal slot + Close) beside it; switching modes no longer moves the switcher or Close; the active tab is teal and the inactive one is disabled with its reason when it cannot open (playing / no ready clips); the Close reads "Close mixer" in Mix and "Close editor" in the Clip editor and returns focus to the editor opener.
2. Mixer with a video loaded: the rail head shows Export SRT next to Replace video; with no video it is disabled with "Load a video first."; with a video it saves <videoName>.srt (voice captions from the transcript under the video) through the picker and logs "Mixer video SRT saved: N caption(s).".
3. Clip editor: the Text toggle shows and hides the Text panel (33.33/66.67 split) and never changes the saved widths; Mixer: no Text toggle and no drawer.
4. Build and lint on the P75 (vship); the sandbox cannot compile .jsx/.css or run a browser.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197; the 0.2.233/0.2.234 gaps noted above.
- docs/codebase-map.md does not list src/mixBrowseTree.js and src/mixBrowseStore.js.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; Duck may pump; range is not saved with the project; no range fades; effect badges match by name so >40-char effect names may miss their dot; second effects row timing not yet checked; Undo/Redo buttons keep their musicInfo gate.
- SFX lane has no loop control by design; SFX lane warnings for file rejection and no-voice still sit under the lane and do not auto-hide; only the row-limit refusal is status-only.
- The rail height is capped by a layout effect that measures the lanes wrap on redraw/warning changes; an unusual panel resize that does not redraw may lag one frame.
- The controls row is wide (540px slider); with a 420px rail the lanes can be tight around 1200px - check 1200/900 live.
- package-lock.json's root version still reads 0.1.59-alpha (pre-existing; package.json is the source of truth per AGENTS.md); the owner's vship build is the check.
- .jsx/.css compile, tree rendering/keyboard/drag/layout, IndexedDB/permissions, preview playback, rail width/height and the narrow breakpoints are unproven here; owner's vship build and live check are the real test.
- The SRT export writes the caption segments (voice split at silences), not the full transcript; if the owner expects the exact transcript text under the video, compare the file and tell me.
- Mixer lanes width: fixed (App.css:364 flex 1 1 auto / min-width 0 on .mixer-timeline-headers; the reader was already full width via App.jsx:2597 + App.css:323); owner confirmed "lanes are back on width". No known width gap remains.

## Deferred ideas
- One Export menu replacing Download, SRT and per-lane downloads; folding the bottom player bar into the timeline transport; clips as blocks on the voice lane; the step-based workflow.

## READY TO COMMIT (separate git add line per file; vship does not stage docs)
git add package.json
git add CHANGELOG.md
git add docs/backup-log.md
git add docs/handoff.md
git add docs/clip-editor-handoff.md

## Open decisions
Drop an effect at the pointer position instead of the playhead; dragging a whole folder onto the Effects lane; a resizable panel width; Firefox support; range keyboard fine-tune arrows (idea 1, not implemented); saving the range with the project; range fades. Earlier: Push to Mixer and Open mix in clip editor; markers inside the music; when to remove Duck; saving mixer settings; chunk-row memoization after a live lag measurement. None new for the switcher.

## Next steps in order
1. Owner runs the live list above (items 1-4), then commits (vship plus docs; check the P75).
2. Fix whatever the live list turns up (first candidates: the 1200px controls width with a 420px rail, the rail cap one-frame lag, the 560px stack).
3. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This task: src/App.jsx (one fixed tab strip + one fixed actions zone, mode-bound aria-selected and Close), seven retargeted test files (studioTabsSource, editorMixerSwitchSource, studioHeaderSource, mixerHeadSource, mixerHeadGroupSource, mixerLayoutSource, clipEditorSource), package.json (0.2.270-beta), CHANGELOG.md (0.2.270-beta entry), docs/backup-log.md (counter 6), docs/handoff.md, docs/clip-editor-handoff.md. vship stages src and tests and package.json/CHANGELOG/backup-log; docs/handoff.md and docs/clip-editor-handoff.md go with vdocs. Before-copies for the changed files are at /root/outbox/review/20261211-032509/before. Backup v0.2.264-beta made 2026-12-11; counter 6.