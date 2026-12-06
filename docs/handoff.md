# Voice handoff

Date: 2026-12-06 (batch 20261206-13). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md.

## Version and git
- package.json: 0.2.192-beta. CHANGELOG entries 0.2.176-0.2.192 continuous (no gap, no duplicate).
- Backup counter: 2.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (batch 20261206-13)
- Task 1 full width and locks: DONE. `.columns:has(.reader-panel.mixer-open)` is 1fr and hides the Text panel and the handles; the note strip is not rendered while the Mixer is open; the player bar, Space and Left/Right are locked with "Close the Mixer first." tests/mixerFullWidthSource.test.mjs.
- Task 2 controls under the waves: DONE. Each track is a full-width wave with one controls row (label, mute switch, volume pill) beneath it; both switches carry a title and an aria-label. tests/mixerTrackLayoutSource.test.mjs.
- Task 3 one shared timeline box: DONE. Ruler, both waves and the playhead share the mixer-timeline box and one percent conversion; no cached pixel width. tests/mixerTimelineSource.test.mjs.
- Task 4 music button: DONE. Choose music file depends only on the voice state, Remove only on the music state, each with its exact title. tests/mixerMusicButtonSource.test.mjs.
- Task 5 audit: DONE. docs/mixer-bugs.md, three findings (two P2, one P3), nothing fixed.
- Task 6 handoff [ALWAYS]: DONE (this file and docs/mixer-handoff.md).
- Version 0.2.191 -> 0.2.192-beta; one CHANGELOG entry with four lines; counter 1 -> 2.

## Verified
- npm test: 1278 pass, 0 fail, 0.2.192-beta. Full raw run in the task report.
- node --check: clean on all four new .test.mjs files; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- Version range 0.2.176-beta -> package.json checked: each version has its own heading; no gap, no duplicate.
- NOT verified: build, lint, browser rendering, real audio, IndexedDB, live network, all geometry.

## Owner must test live
1. This batch: open the Mixer: the Text panel and the column handles are gone and the Mixer spans the full width; closing it restores the panels at their old widths; no Resume or paused strip shows inside the Mixer; the bottom player bar is locked with "Close the Mixer first." and Space and Left/Right do not start or seek the chunk player; sliders and toggles sit under their waves; the ruler, the voice wave and the music wave start and end at the same left and right edges; the teal playhead starts at the left edge of the waves, reaches the right edge at the end, never crosses the controls rows, and clicking or dragging on the wave seeks to the matching time; Choose music file is enabled whenever a voice is loaded, even while the Reader scheduler is paused, and shows "Load a voice first." with no voice; dragging the music offset still lines up with the playhead.
2. Carry over: the Mixer button shows each disabled reason; a voice over 600 s shows the exact too-long reason; a wrong music type, wrong sample rate or oversized file shows its exact reason; the Requests counter never changes.
3. Carry over: put a real voice WAV and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over from batch 20261206-5: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- docs/mixer-bugs.md: P2 scope select has no disabled reason; P2 Escape does not close the Mixer; P3 durationSec is read below its declaration.
- src/timeMap.js, src/phoneView.js, src/clipTime.js dead code; older 0.1.x CHANGELOG formatting.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: mixCore computes its own fades/offset (no buildMixPlan); src/mixExport.js not imported by the app yet. docs/codebase-map.md still lists mixCore, mixEngine and mixLoad as unwired (mixEngine is now wired).
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Whatever docs/mixer-bugs.md reports as P1 or P2.
- Mixer voice cap stays 600 s while the clip editor allows 900 s.
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- The preview limiter is an approximation of the export's hard 0.99 clamp.
- The tools/mixer-*.mjs dev scripts (keep or remove).
- Whether to delete the dead modules (src/timeMap.js, src/phoneView.js, src/clipTime.js).
- Chunk-row memoization after a live lag measurement.
- Provider work (HeyGen free end date; one key slot, :free only); #ff6f6f as app-wide accent; public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: run the live list above, then commit (vship plus the explicit docs git add lines).
2. Fix the two P2 findings from docs/mixer-bugs.md.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.jsx, src/App.css, tests/mixerFullWidthSource.test.mjs, tests/mixerTrackLayoutSource.test.mjs, tests/mixerTimelineSource.test.mjs, tests/mixerMusicButtonSource.test.mjs, tests/clipEditorSource.test.mjs, tests/projectsUiSource.test.mjs, tests/mixerVisualSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-bugs.md, docs/mixer-plan.md, docs/clip-editor-handoff.md (explicit git add).