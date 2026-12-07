# Mixer handoff

## Goal
Put music under the voice with a live preview and a WAV export, reusing the clip editor's player, sliders and layout instead of a second transport.

## What exists
- src/MixerPanel.jsx (Mixer section in the Reader), src/mixEngine.js (live graph), src/mixPlan.js (one shared plan), src/mixLoad.js (music file guards), src/mixCore.js + src/mixExport.js (export path, not imported by the app yet).
- The Reader head holds, right-aligned, the source select, the voice length, Choose File and Close; the music name truncates to one line with the full name in its title.
- The bottom player bar drives the Mixer through one control handle (toggle, stop, seekTo, home); the Mixer renders no transport, no preview volume and no key handler of its own. Space, Left/Right and Home act on the mix.
- Each track is a wave with one controls row: speaker mute icon button (aria-pressed, dims the wave to 0.45 when muted) and a volume pill. Under the music strip sit Remove and the Offset pill slider (-60..+60 s, step 0.1, double-click resets); the timeline drag sets the same offset.
- Layout follows the clip editor: big centred clip-time timer above the ruler, top-aligned column, Duck row 12px below.

## Decisions
- One volume element (the bar's) feeds the Mixer; the exported file is never changed by it.
- The Mixer makes zero speech requests.
- Music is decoded at the voice rate and re-decoded from the kept File when the voice rate changes; a failure shows its exact reason and the voice plays alone.
- Duck is not built for the live graph yet and shows "Not available in the live preview yet."; Loop and the fades are wired to the plan.
- Geometry, audio and keyboard behaviour are proven only by source-scan tests here; the owner verifies them live.

## Not verified
Build, lint, browser rendering, real audio, IndexedDB, live network, every geometry and sound claim. Full live list in docs/handoff.md.

## Next steps
1. Owner runs the live list in docs/handoff.md.
2. Fix whatever fails, then the editing port (docs/mixer-edit-plan.md).

## Open decisions
The answers the owner owes docs/mixer-edit-plan.md; the editing port (markers, fades, zoom) and the later removal of Duck, Loop and the typed fade inputs; MP3 export for the Mixer; saving mixer settings; the Mixer on phones; keep or remove the tools/mixer-*.mjs dev scripts; deleting the dead modules; chunk-row memoization after a live lag measurement.