# Mixer handoff

## Goal
Put music under the voice with a live preview and a WAV export, reusing the clip editor's player, sliders and layout instead of a second transport.

## What exists
- src/MixerPanel.jsx (Mixer section in the Reader), src/mixEngine.js (live graph), src/mixPlan.js (one shared plan), src/mixLoad.js (music file guards), src/mixTrim.js (pure trim maths), src/mixDrag.js (pure drag maths), src/mixHistory.js (pure undo/redo), src/mixCore.js + src/mixExport.js (export path, now used by the Download mix button), src/mixSfxRender.js (pure effects bus renderer, not imported by the app yet).
- The music clip is five numbers: offset, trim start, trim end, fade in, fade out. The panel keeps the full decoded buffer and hands a sliced copy to the engine and to renderMix.
- The strip draws the trimmed range as a block at the offset, with an 8px col-resize handle at each end (left handle moves start and offset together, double-click restores one side) and two fade handles with SVG ramps anchored at block corners. The typed Fade in and Fade out inputs are gone; Duck and Loop remain.
- Undo and Redo icon buttons sit after Remove, with Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z and the clip editor's typing guard.
- The bottom player bar drives the Mixer through one control handle (toggle, stop, seekTo, home, undo, redo). Space, Left/Right and Home act on the mix.

## Decisions
- PLANNED, not built: "Push to Mixer" from the clip editor (clips become the voice source "Pushed clips (n)", no clip list in the Mixer); "Open mix in clip editor" (the rendered mix becomes a source in the clip editor, where cutting, the clip list and the ZIP already exist); keyboard shortcuts identical to the clip editor; undo and redo across sources.
- BUILT in batch 20261207-4: the music clip model (trim, offset, fades) with undo and redo.
- BUILT in batch 20261207-5: trim handles use a snapshot model with a single pxPerSec; fade handles use their own classes and fadeDrag from mixDrag.js with SVG ramps anchored at block corners; NaN label guarded; music info centred in Reader head.
- BUILT in batch 20261207-7: flat Reader head row in Mixer mode with the music info centred (1500px fallback); src/mixLayout.js clipLayout/peakWindow; the strip draws only the cropped peaks inside the block; buildMixPlan gets the cropped length from getMixMusic(); offsetBounds() is the one offset clamp. Invariant: the music clip's left edge on the timeline is the committed offset (plus the live drag offset while dragging); its length is the cropped length; the strip draws ONLY the cropped peaks inside that block; the engine, the plan and the export use the cropped buffer.
- BUILT in batch 20261208-1: drag-kind guard so fade/trim drags never move the block via the lane handler, fade up/cancel reset dragOffset, fade/trim pxPerSec measured from the lane (musicLaneRef), touch-action none on the block and handles; src/mixSnap.js pure snap helpers and Ctrl snap of block/trim edges to the lane ends with a mixer-snapping accent outline. Drag feel, snap feel and audible fades are proven only live.
- BUILT in batch 20261208-8: clip-editor look (140px lanes, ruler strip, same timer chip), one 2px coral playhead across ruler and both lanes, zoomable view in clipView sample units (src/mixView.js ticks, wheel/pan/double-click/buttons/follow), and a 22px fade strip above the music waveform with 12px ringed handles and thin filled SVG ramps. Visual look, zoom/pan feel, grab feel and ramp look are proven only live.
- BUILT in batch 20261208-9: live Duck fixed (the plan effect computes duckEnvelope from the voice samples, cached by identity; the disabled-when-on Duck guard is gone) after the diagnosis in docs/mixer-loop-duck-diagnosis.md; pure sound-effects clip model in src/mixSfx.js (not imported by the app yet, no lane). Audible loop and duck are proven only live.
- BUILT in batch 20261208-10: Loop and Duck are highlighted icon buttons in the Mixer row (Loop svg copied from the clip editor, Duck arrow-down svg; aria-pressed driven by params.loop/params.duck; Mixer switch markup/CSS removed, shared Settings switch rules untouched); duck smoothing in src/mixDuck.js (first-pass attack 40, hold 400, release 500 ms) after docs/mixer-duck-pulse-diagnosis.md. Button look/highlight and audible duck are proven only live.
- BUILT in batch 20261208-11: export decision — one finished stereo file, the Settings WAV/MP3 format, the save dialog first, voice-timeline length, rendered from the same sources as the live plan (getMixMusic() trimmed buffer, current params; renderMix recomputes the identical duck envelope values from params.duck, the cached envelope object itself is not passed — docs/mixer-export-diagnosis.md E6); and the duck invariant — ducked music is never louder than unducked music at any sample (pinned by tests/mixDuckAlign.test.mjs; the louder-with-voice report is UNPROVEN in code, docs/mixer-duck-align-diagnosis.md). Pure effects bus renderer src/mixSfxRender.js built, not wired. Saved file and audible duck proven only live.
- Known gap (batch 20261208-8): the third (sound effects) lane is planned in docs/mixer-sfx-plan.md, not built; zoomed-view alignment of trim/fade/block is source-checked only; batches 20261208-9/11 add only the pure clip model and the pure bus renderer (src/mixSfxRender.js), still no lane.
- Known gap (batch 20261207-7): Loop repeats are not drawn on the strip; the head centring numbers (1100px, 1500px) are a first pass for the owner to tune; the Mixer export saved file is unproven live (batch 20261208-11 adds the Download mix button; one file, no multi-clip or stem export).
- One volume element (the bar's) feeds the Mixer; the exported file is never changed by it.
- The Mixer makes zero speech requests.
- Music is decoded at the voice rate and re-decoded from the kept File when the voice rate changes; a failure shows its exact reason and the voice plays alone.
- Duck and Loop are wired to the plan: the live duck envelope is computed from the voice samples (batch 20261208-9) and Loop sets the music source loop; audible duck and loop are proven only live, and Loop repeats are not drawn on the strip.
- Geometry, audio and pointer behaviour are proven only by source-scan tests here; the owner verifies them live.

## Not verified
Build, lint, browser rendering, real audio, IndexedDB, live network, drag feel, handle feel, audible fades, every geometry and sound claim. Full live list in docs/handoff.md.

## Next steps
1. Owner runs the live list in docs/handoff.md.
2. Fix whatever fails, then the two one-way doors above.

## Open decisions
Push to Mixer and Open mix in clip editor (mono downmix?); markers inside the music for volume dips; when to remove Duck and Loop; push order of clips; MP3 export for the Mixer; saving mixer settings; the Mixer on phones; keep or remove the tools/mixer-*.mjs dev scripts; deleting the dead modules; chunk-row memoization after a live lag measurement.