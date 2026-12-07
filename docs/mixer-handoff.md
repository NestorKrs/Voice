# Mixer handoff

## Goal
Put music under the voice with a live preview and a WAV export, reusing the clip editor's player, sliders and layout instead of a second transport.

## What exists
- src/MixerPanel.jsx (Mixer section in the Reader), src/mixEngine.js (live graph), src/mixPlan.js (one shared plan), src/mixLoad.js (music file guards), src/mixCore.js + src/mixExport.js (export path, not imported by the app yet).
- The Reader head holds one right-aligned group: source select, Choose File, Close; the music name truncates to one line to their left. The voice length is a bare m:ss.mmm under the voice wave.
- The bottom player bar drives the Mixer through one control handle (toggle, stop, seekTo, home). Space, Left/Right and Home act on the mix.
- Each track is a wave with one controls row: speaker mute icon button (aria-pressed; muted takes the player's play-active highlight and dims the wave to 0.45) and a volume pill. Under the music strip sit Remove (the app X) and nothing else.
- The whole music strip is the offset drag surface: 4 px threshold, pointer capture, +/-60 s, signed readout while dragging, double-click resets, a plain click seeks. The Offset slider is gone.
- Layout follows the clip editor: big centred clip-time timer above the ruler, top-aligned column, Duck row 12px below.

## Decisions
- PLANNED, not built: two separate editors with two one-way doors: "Push to Mixer" from the clip editor (clips become the voice source "Pushed clips (n)", no clip list in the Mixer) and "Open mix in clip editor" (the rendered mix becomes a source in the clip editor, where cutting, the clip list and the ZIP already exist); the Mixer keeps minimal editing of the music strip (trim, fades, volume, offset by dragging); keyboard shortcuts identical to the clip editor; undo and redo across sources.
- One volume element (the bar's) feeds the Mixer; the exported file is never changed by it.
- The Mixer makes zero speech requests.
- Music is decoded at the voice rate and re-decoded from the kept File when the voice rate changes; a failure shows its exact reason and the voice plays alone.
- Duck is not built for the live graph yet and shows "Not available in the live preview yet."; Loop and the fades are wired to the plan.
- Geometry, audio and pointer behaviour are proven only by source-scan tests here; the owner verifies them live.

## Not verified
Build, lint, browser rendering, real audio, IndexedDB, live network, drag feel, every geometry and sound claim. Full live list in docs/handoff.md.

## Next steps
1. Owner runs the live list in docs/handoff.md.
2. Fix whatever fails, then the editing port (docs/mixer-edit-plan.md).

## Open decisions
The answers the owner owes docs/mixer-edit-plan.md; the 'Open mix in clip editor' mono downmix; trim and fade handles on the music strip and when to remove Duck, Loop and the typed fades; push order of clips; MP3 export for the Mixer; saving mixer settings; the Mixer on phones; keep or remove the tools/mixer-*.mjs dev scripts; deleting the dead modules; chunk-row memoization after a live lag measurement.