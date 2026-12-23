Batch ID: 20261223-1 Status: DONE

Four tasks in order: Mixer download, clip editor controls, faster clip editor with a soft tab fade, then a read-only plan for merging the SFX and music lanes. Every decision is made below. Do not ask. Halt on the first failure. Start: read the version from package.json and record the npm test baseline. Find code with grep, not line numbers. Old source-scan tests that pin changed markup: retarget only those assertions and name them. No new dependency, no speech request. .jsx and .css cannot be compiled here: say so. Causes below were found by reading the code. Do not diagnose again.

Task 1: Download works without music (src/MixerPanel.jsx, tests)

Cause: mixExportDisabledReason returns 'Load a music file first.' and onDownloadMix returns when musicRef.current is empty. renderMix already accepts no music.

Disabled only for: no voice ('No voice audio to mix.') or exporting ('Mixing...'). Remove the music condition in both places.
File name base: the music name as now; with no music use 'voice'. Keep '-mix' and the range suffix.
Length: with no range the file is exactly the voice length, even if music or effects run longer. With a range it is the range only. So pass totalSec = range ? max(voiceSec, range.outSec) : voiceSec to renderMix (both calls), voiceSec = voice.samples.length / voiceInfo.rate.
Keep the video audio, effects, gains, ducking and mutes as they are.
Tests with the real renderMix: no music works; no music with effects and with video audio works; longer music does not lengthen the file.
Task 2: clip editor controls (src/ClipEditor.jsx, src/App.css, src/shortcuts.js, src/sentenceCuts.js, tests)
Remove the blade tool completely: button, sliceMode state, B key, right-click off, .slice CSS, its shortcuts entries, and "the blade tool (B)" in the empty hint. M, typed times and marker drag stay.
Trash button becomes an X (same svg as the Mixer Remove button). It removes ALL cuts in one undo step through applyCuts. aria-label "Remove all cuts"; disabled title "No cuts to remove." Delete/Backspace and the per-row trash stay unchanged.
Cut at pauses replaces cut at sentences. Cause of the failure: a cut is kept only if an ESTIMATED sentence end falls inside a pause. New: for each part call findSilences(samples, rate, { minSilence: CUT_MIN_PAUSE_SEC }), CUT_MIN_PAUSE_SEC = 0.3, and add a cut in the middle of every pause. No text or alignment. Skip cuts within 0.2 s of an existing cut or of the start or end. One undo step. Message "Added N cuts at pauses." or "No pause of 0.3 s or longer." Title "Cut at pauses". Put the pure function in src/sentenceCuts.js; delete cutsAtSentences and its tests only if nothing else imports it.
Move the three buttons (loop, cut at pauses, X) to the BOTTOM of the voice lane header, one row below mute and volume with clear space between; the voice length stays visible above them. Clip editor only: the Mixer headers must not change.
Replace the "Select all" switch with a round button using the same classes and column as the row dots (.clip-select), label "Select all" to its left. All selected: filled with dot. Some: filled with a short dash. None: empty. Same toggleSelectAll. Delete the switch CSS.
Tests: synthetic audio with 0.1 s and 0.5 s gaps gives a cut only in the 0.5 s gap; X clears and undo restores.
Task 3: faster clip editor and soft tab fade (src/App.jsx, src/App.css, tests)

Cause of the delay: every open of the Clip editor reads and decodes the chunk audio again.

In loadEditor keep the last decoded result in a ref, keyed by scope plus the cache keys of its indexes. On a match set it at once and do not decode. Store only results with no skipped chunk. Keep one entry. Clear it in handleClearCache.
Log "Clip editor ready: N ms (cached|decoded)".
Fade: one @keyframes view-in (opacity 0 to 1), 140ms ease-out, on .mixer-panel, the clip editor root, and the Script text panel when neither editor nor Mixer is open. Opacity only, no transform, no fill-mode, no remounting, no new state. The existing reduced-motion rule must still cover it.
Tests: source checks for the cache key, the clear in handleClearCache, and the keyframes.
Task 4: lane merge plan (read-only; only new file docs/mixer-lane-merge-plan.md, max 90 lines)

Goal: the SFX and MUSIC lanes become one audio lane in the same screen space with 6 tracks; any file can be dropped on any track and dragged in time and between tracks. Change no code. Read mixSfx.js, mixSfxLane.js, mixSfxRender.js, mixEngine.js, mixCore.js, mixExport.js, the saved session/project data and the music and sfx code in MixerPanel.jsx. Report with file:line: what the effect clip model already does that music needs (trim, fades, loop, gain); size and length limits (16 clips, 60 s per effect vs 10 min music); how ducking works per lane and how it would work per clip; what saved data needs migrating; which tests pin the two lanes. Propose steps small enough for one batch each, each leaving the app working, with new pure modules instead of adding to MixerPanel.jsx. List risks and questions for the owner.

Bookkeeping (once)

All tests pass, one PATCH bump, one CHANGELOG entry with a line per code task, backup counter +1, update docs/handoff.md, docs/refactor-handoff.md and docs/clip-editor-handoff.md. Owner tests live: Download with no music, with and without a range; the three buttons' position; Cut at pauses then X then Undo; Select all; reopen the Clip editor (should be instant); the fade between tabs.
