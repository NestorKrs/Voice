# Voice handoff

Date: 2026-12-08 (batch 20261208-14). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-sfx-engine-diagnosis.md, docs/mixer-sfx-lane-diagnosis.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.219-beta. CHANGELOG checked 0.2.176-0.2.219: 0.2.194, 0.2.195, 0.2.196 and 0.2.197 have no entry (gap, reported, not fixed).
- Backup counter: 3.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (2026-12-08)
- Choosing a music file: DONE. The Choose File button is removed from the Mixer head group. Clicking the empty music lane (pointer cursor; hint "Click or drop a music file ...") opens the OS picker through the hidden input; without a voice it shows the exact reason ("Loading voice..." / "Load a voice first.") in the warning element, the status line and the event log, and no picker opens. Dropping a file anywhere in the Mixer panel still loads it and replaces loaded music. While a file is dragged over the panel the music lane is teal-highlighted (3px var(--accent) outline and border, 0.25 tint in .mixer-drop-active). tests/mixerMusicButtonSource.test.mjs rewritten for the new state; tests/mixerHeadControlsSource.test.mjs, tests/mixerHeadGroupSource.test.mjs, tests/mixerMusicLoadSource.test.mjs, tests/mixerExportSource.test.mjs and tests/mixerMusicDropSource.test.mjs retargeted. Clicking the empty lane does not seek the playhead: the music pan seek in onPanUp runs only with music loaded (click-to-seek with music loaded unchanged), pinned by a new source test in tests/mixerMusicButtonSource.test.mjs. The music title in the top row is displayed at every width again: the head slot is no longer positioned in mixer mode, so the centred title resolves against the whole head row instead of clamping to zero width above 1500px; the two slot-position source tests are retargeted. The music clip length moved out of the top row to the right end of the music controls row under the music lane (same formatted value, .mixer-music-length, like the voice length); the duration source test is retargeted. Live click, drop, highlight, the title at fullscreen and the new length position are unproven here.
- Cleanup phase 1 (batch 20261208-13): DONE. Three dead modules deleted with their tests (24 tests gone, 1690 -> 1666 pass); dead CSS and the earlier duplicate head-name pair removed, surviving later pair byte-identical. No behaviour change; live check not needed, the owner's vship build and lint are the real check. The alignMap comment still names the deleted predecessor module (reported, untouched per batch).
- Mixer effects lane (batch 20261208-14): tasks 1-5 DONE, task 6 this handoff. Task 1 diagnosis docs/mixer-sfx-lane-diagnosis.md (baseline 1666 pass). Task 2 pure helpers/loader src/mixSfxLane.js + tests/mixSfxLane.test.mjs (8 tests). Task 3 third Effects lane in src/MixerPanel.jsx/src/App.css (drop/Add at voice rate, stacked rows, selection and Delete/Backspace/X removal, engine setSfx with sliced-channel cache, sfx records in the history present, voice-rate re-decode) + tests/mixerSfxLaneSource.test.mjs; existing tests/mixerKeysSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerBarControlSource.test.mjs, tests/mixerScopeSelectSource.test.mjs retargeted. Task 4 per-effect move/trim/fade/gain/Loop editing on separate preview state + tests/mixerSfxEditSource.test.mjs; tests/mixerSliderSizeSource.test.mjs retargeted. Task 5 Download mix includes committed effects via renderMix + tests/mixerSfxExportSource.test.mjs (source scan plus pure fixture). Drop, drag, layout, drawing, sound and saved files are unproven here; the owner's vship build/lint is the real check for the .jsx/.css.
- Version 0.2.218-beta -> 0.2.219-beta; one CHANGELOG entry (4 lines, tasks 2-5); counter 2 -> 3.

## Verified
- npm test: 1699 pass, 0 fail.
- node --check: NOT RUN on .jsx/.css here (no JSX compiler in this sandbox); the changed .mjs test files pass under node --test. The owner's vship build is the real check for MixerPanel.jsx and App.css.
- NOT verified: build, lint, browser rendering, real audio (effect sound through the new lane is unproven here), any saved file containing effects, IndexedDB, live network, every geometry, drag and sound claim.

## Owner must test live
1. Effects lane (batch 20261208-14): drop one WAV on the Effects lane (it is tinted, the music box is not), the clip appears at the playhead with its name; drop three files at once; a wrong file type, a file over 10 MB, a clip over 60 s and the 17th clip each show their exact reason and the others still load; click a block to select it and see handles; drag it to move and see the offset readout; trim both ends (the left edge stays under the pointer); drag both fade handles and see the ms label; change the gain and toggle Loop; press play and hear the effect at the right time, also after seeking and after pressing play from the middle; Delete and the X remove the clip; Ctrl+Z and Ctrl+Y bring it back with its edits; loading or removing music keeps the effects; zoom and pan keep the blocks aligned with the ruler and the voice; changing the voice scope with a different sample rate decodes the effects again or shows the exact failure; Download mix saves a file that contains the effects at the right place and level; Duck, Loop, music trim and fades, the clip editor and the Requests counter are unchanged.
2. Carry over: the voice length is a bare time under the voice wave; Remove is an X that empties the strip; the mute buttons light up like the player's; the Mixer spans the whole width; the bottom bar looks and behaves as before; Space, Left/Right and Home act on the mix; wrong file type, too long or too large and a different sample rate each show their exact reason; dragging a file over the Mixer highlights the music box; two files warn; Escape closes the Mixer and only blurs a focused field; the Requests counter never changes.
3. Carry over: put a real voice WAV and a music WAV of the same sample rate into tools/mixer-try-in/, run `node tools/mixer-try.mjs --duck on` and `--duck off`, listen, then delete tools/mixer-try-in/ and tools/mixer-try-out/.
4. Carry over: listen to the four WAVs in tools/mixer-check-out/, then delete the folder.
5. Carry over: clip name field select/Enter/Space; Download clips count; Selected summed duration; sub-100 ms short mark; clip list follows playing clip; [ ] cut nav; focus return; 1 ms/10 ms nudge + undo; Tag library empty Save/Reset; 150k paste smoothness; no leaked blob URL on failed read; accessible names; text-save failure notice.
6. Desktop Brave, build/lint via vship.

## Known bugs and gaps
- Older 0.1.x CHANGELOG formatting; CHANGELOG gap 0.2.194-0.2.197.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in the clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only, no Mixer view. Chunk rows not memoized (docs/chunk-rows-plan.md).
- Mixer: trim, fades and offset are not saved; no markers inside the music; mixCore computes its own fades/offset (no buildMixPlan); Duck works in the live preview but may pump (see docs/mixer-duck-pulse-diagnosis.md; first-pass timings attack 40, hold 400, release 500 ms, owner tunes by ear); the 2026-12-08 louder-with-voice report is UNPROVEN in code (docs/mixer-duck-align-diagnosis.md, causes A-D NOT THE CAUSE, owner live A/B decides); the Mixer Download mix button now exists (save dialog first, Settings WAV/MP3, one <name>-mix file) but its saved file is unproven live; a music file is chosen by clicking the empty music lane or by dropping it on the panel (there is no Choose File button), unproven live; no multi-clip or stem export; Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass; App.css has duplicate .mixer-head-name base rules (pre-existing, reported not fixed); third (sound effects) lane built in batch 20261208-14 (drop/Add at the voice rate, stacked rows, move/trim/fades/gain/Loop, engine setSfx, effects in Download mix, still needs music for export); known gaps: no snapping for effects, no waveform of loop repeats, setSfx reschedules effect sources on a committed gain or fade change (a short glitch while playing), Delete key not in the shortcuts panel; effects are not ducked and ignore the voice/music mute; clips are decoded at the voice rate and decoded again when it changes; shortcuts panel has no Mixer view.
- Detail docs: docs/provider-groundwork.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-check.md, docs/mixer-bugs.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md.

## Open decisions
- Push to Mixer and Open mix in clip editor (mono downmix?).
- Markers inside the music for volume dips.
- When to remove Duck and Loop.
- Push order of clips (the clip editor's row drag order is display-only).
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- Keep or remove the tools/mixer-*.mjs dev scripts.
- Chunk-row memoization after a live lag measurement.
- Provider work (HeyGen free end date; one key slot, :free only); #ff6f6f as app-wide accent; public access + request-cost warnings; touch equivalents; single 768px breakpoint; CHANGELOG cleanup; final app name; voice-list UI.
- Parked editor features: auto-suggest from pauses, Space for main player.

## Next steps in order
1. Owner: run the live list above, then commit (vship plus the explicit docs git add lines).
2. Live-verify this batch's items and fix whatever fails.
3. Run the carried-over live WAV tests, then delete tools/mixer-try-in/, tools/mixer-try-out/ and tools/mixer-check-out/.
4. Decide the open items, then a live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerPanel.jsx, src/App.css, src/mixSfxLane.js, tests/mixSfxLane.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerSfxEditSource.test.mjs, tests/mixerSfxExportSource.test.mjs, tests/mixerKeysSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerBarControlSource.test.mjs, tests/mixerScopeSelectSource.test.mjs, tests/mixerSliderSizeSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md (vship; src/mixSfxLane.js and the new tests are staged by vship through src and tests); docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-sfx-plan.md, docs/mixer-sfx-lane-diagnosis.md (explicit git add lines in the report).