# Voice handoff

Date: 2026-12-11. Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/mixer-handoff.md, docs/ui-pitfalls.md, docs/code-pitfalls.md, docs/mixer-range-browser-diagnosis.md, docs/mixer-timeline-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.264-beta. CHANGELOG has the 0.2.264-beta and 0.2.263-beta entries; the older gaps 0.2.233-beta and 0.2.234-beta are pre-existing and not fixed here. (handoff.md was stale at 0.2.258 when first written; the truth is package.json/CHANGELOG.)
- Backup counter: 0 (matches docs/backup-log.md; reset by the 2026-12-11 backup).
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (2026-12-10)
- 0.2.263-beta: Mixer range controls. New Toggle the range button (two square brackets) sits next to Zoom in/out in the mix row: with no range it starts the full mix and highlights; with a range it clears it; aria-pressed follows the range. The ruler's X clear button is gone. The range tint and the range Zoom button stop at the music lane bottom (measured against the lanes wrap in a layout effect) instead of running under the music volume slider; the zoom moved to the range's bottom-right, outside the ruler. Loop playback restarts at the range in, not 0, when the mix ends with a range set (the tick already looped the range; the engine end did not). tests/mixerRangeSource.test.mjs (new test, retargeted clear/loop assertions) and tests/mixerPlayheadDragSource.test.mjs (retargeted the ruler guard) updated; no test weakened.
- 0.2.264-beta: the playhead line now stops at the music lane bottom too, using the same measured lanes range as the range tint and zoom, so it no longer runs under the MUSIC volume slider; the ruler keeps its own playhead handle. tests/mixerRangeSource.test.mjs gained a playhead assertion; full npm test 2009 pass, 0 fail.
- 0.2.262-beta: Shift + left drag in any Mixer lane scrubs the timeline (playhead/readout painted to the DOM, audio pauses on the first move and resumes on release, the click after the drag is skipped); the ruler keeps Shift + drag for the preview range and lane controls, trim/fade handles and range handles keep their own behaviour; the box-select no longer starts on Shift in a lane. src/MixerPanel.jsx, src/shortcuts.js, README.md; full npm test 2007 pass, 0 fail.
- Earlier today: 0.2.259-0.2.261 (space with a lane slider focused, click-away blur, video blob URL revocation fix) as listed in the previous handoff; 0.2.238-0.2.258 are the Mixer save/session/video/clip work listed there.
- UNITS RULE (hard): every view value in the Mixer is in SAMPLES; opening/closing/resizing the panel changes lane width in pixels only, and browserOpen stays in both lane draw effect deps. Panel stays read-only: read permission only, no createWritable, no fetch, no speech requests.

## Verified
- npm test: 2009 pass, 0 fail (run at 0.2.264-beta after bookkeeping; the pre-bookkeeping run was also 2009 pass). node --check passes on the two changed .mjs test files; MixerPanel.jsx/App.css cannot be compiled here (owner's vship build is the real check). Each edit verified with grep/read around the changed lines and the source-scan tests.
- NOT verified: build, lint, browser rendering, all drag/keyboard/layout behaviour, IndexedDB round trips, permission prompts, preview playback, real audio, saved files, live network. The measured range and playhead bottoms, the toggle on/off and the loop restart need the owner's live check.

## Owner must test live
1. Mixer with a voice: set a range with I/O or Shift+drag. The tint and the range Zoom button must stop at the music lane bottom, not under the MUSIC volume slider; Zoom to the range must work from the bottom-right button.
2. Click Toggle the range with no range: the band covers the whole timeline and the button is highlighted; click again: the range clears and the button un-highlights. Alt+X still clears; Ctrl+Z recalls the clear. The button is disabled with "Load a voice first." before a voice loads.
3. Loop playback with a range that reaches the end of the voice: it must restart at the range in instead of stopping. Loop without a range still restarts at 0.
4. The earlier live list still applies: folder panel, reload restore, narrow window, range I/O/snap/undo, music clip drag, push SFX limit, Ctrl+F, SFX lane warnings/empty hint, playhead scrub, push-to-Mixer, Shift lane scrub.
5. Playhead bottom: with a range or without, the playhead line must stop at the music lane bottom and not run under the MUSIC volume slider; the ruler handle must still show the playhead in the ruler.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197; the 0.2.233/0.2.234 gaps noted above.
- docs/codebase-map.md does not list src/mixBrowseTree.js and src/mixBrowseStore.js.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; Duck may pump (owner tunes by ear); range is not saved with the project; no range fades; effect badges match by name so >40-char effect names may miss their dot; second effects row timing not yet checked; Undo/Redo buttons keep their musicInfo gate (keyboard undo works without music).
- SFX lane has no loop control by design (0.2.242-beta); the per-clip loop flag exists in the data but is not exposed.
- SFX lane warnings for file rejection and no-voice still sit under the lane and do not auto-hide; only the row-limit refusal is status-only (0.2.243-beta).
- .jsx/.css compile, tree rendering/keyboard/drag/layout, IndexedDB/permissions, preview playback, range snap/zoom/undo, saved-file behaviour and the new range and playhead bottom measurements are unproven here; owner's vship build and live check are the real test; the loop restart, the toggle on/off and the playhead bottom are source-verified but the live feel is the owner's check.
- docs/mixer-handoff.md is stale at 0.2.258-beta and was not touched by this task.

## Open decisions
Drop an effect at the pointer position instead of the playhead; dragging a whole folder onto the Effects lane; a resizable panel width; Firefox support; range keyboard fine-tune arrows (idea 1, not implemented); saving the range with the project; range fades. Earlier: Push to Mixer and Open mix in clip editor; markers inside the music; when to remove Duck; saving mixer settings; chunk-row memoization after a live lag measurement.

## Next steps in order
1. Owner runs the live list above (including items 1-5), then commits (vship plus docs).
2. Fix whatever the live list turns up (first candidates: the measured range and playhead bottoms at an unusual panel height, the toggle on/off feel, or a loop restart gap at the range end).
3. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
Today's session: src/MixerPanel.jsx, src/App.css, tests/mixerRangeSource.test.mjs, tests/mixerPlayheadDragSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md. No other test changed. vship stages src and tests and package.json/CHANGELOG/backup-log; docs/handoff.md goes with vdocs.
Backup v0.2.264-beta made 2026-12-11 (counter 0); check on the P75 whether the commit is in.
Task log: 0.2.256-0.2.262 as listed earlier; 0.2.263-beta = range toggle, range bottom, loop restart; 0.2.264-beta = playhead lane bottom (this task); backup v0.2.264-beta 2026-12-11, counter 0. Nothing else pending.
