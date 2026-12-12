# Mixer handoff

Status: 2026-12-11, version 0.2.276-beta (Mixer layout repair: full-width picture row above the lanes with footer controls, rail load/replace only, VIDEO head and lane last; timer above the timestrip, heads/lanes share exact heights, short heads keep their controls); 0.2.275 rail repair superseded; 0.2.274 Clip editor bottom bar. Earlier: Mixer chrome 0.2.273 and video layout 0.2.272 are superseded by 0.2.276; video mute/volume (0.2.271), batch 20261211-2 Studio tasks 1-5 (0.2.268), video rail + restyle (0.2.266), video blob URL revoke lifecycle (0.2.267), batches 20261210-1/2 and the 20261210-2 Task 5 follow-up. Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build
- Session survives a switch: MixerPanel snapshots its live refs at unmount (src/mixSession.js) and restores them through useState/useRef initialisers; cleared on new text and file drop; position/view still come from src/mixPositionStore.js.
- One-click switch: head buttons "Mixer" in the Clip editor and "Clip editor" in the Mixer, desktop only (hidden <=768px); openMixer(force) skips the library/editor guard for the switch only.
- Video reference: drop, folder "Use as video" or the rail's Load/Replace; one video at a time. The picture lives in a full-width row above the lanes (0.2.276-beta): MixerPanel renders MixerVideo once with its one-line caption, and the footer under it holds mute/volume/Remove video/Export SRT; the rail keeps only Load/Replace and collapses to a 32px tab when empty, dashed drop zone when expanded; a VIDEO AUDIO lane (waveform only; playback is the video element's own sound) is last after MUSIC and is conditional on a loaded video.
- Mute and volume wired to the <video>; one Remove video (everything, collapses the rail); the separate audio-only remove button is gone.
- Offset: video audio lane or picture strip drag, 4px threshold like music; double-click resets to 0.
- Sync: existing transport loop; currentTime corrected only when needsResync (>0.1 s); hidden outside the window; play() rejection logged with its reason; no second timer.
- Length: the timeline includes the video end (cap 660 s); Download mix uses the same mixSec and excludes video audio, so its length follows the mix, not a video-only length.
- Caption: one line under the picture, voice split at findSilences pauses, text from createClipTextMapper, computed once per voice load, "~" prefix when estimated.
- Session: video file, offset, mute, volume and audio-removed are in SESSION_FIELDS.
- **Mixer chrome layout (0.2.275-beta, superseding 0.2.273-beta):**
  - Timer (.clip-time-row) sits above the timestrip (.mixer-ruler) inside .mixer-lanes-wrap; the range label (.mixer-range-times) is a static span in the readout row's first cell (justify-self: start), no absolute positioning.
  - Toolbar (.mixer-mix-row) stays under all lanes inside .mixer-lanes-wrap; margin-top: 8px separates it from the last lane.
  - Alignment by construction, no magic pixels: --mixer-readout-height (34px) and --mixer-ruler-height (20px) on .mixer-panel size the readout row and ruler, and .mixer-head-spacer is their calc() sum, so the VOICE head top always meets the voice lane top.
  - Empty SFX/MUSIC: the short head and the collapsed lane share --mixer-collapsed-height (96px), tall enough for the name, mute/volume row and lane actions, which stay visible (the 0.2.268 hiding rule is gone).

## Decisions
- Studio redesign option B (chosen): one shared frame for the Clips and Mix tabs, a three-zone .studio-head (1fr auto 1fr) with a 32px segmented tab switch and a portal slot, a Text toggle that shows/hides the Text panel in both tabs (in-memory, no storage key), and Mixer 208px track headers on the left of each lane. A DAW-style single timeline with clips as blocks on the voice lane is a later option.
- Palette: dark indigo base with teal as the main colour; coral only on the playhead, cut markers, blade tool and the SFX waveform. Text and muted text readable on the dark indigo; pure black is not a :root surface.

## Open decisions
- Video (answered 2026-12-11, 0.2.272-beta; corrected 0.2.275-beta): VIDEO track head is last after MUSIC (VOICE, SFX, MUSIC, VIDEO); the picture renders in the right rail (MixerPanel -> videoNode -> VideoRail) with audio/subtitle controls under it, not in a full-width top row; VIDEO lane (waveform only, conditional on loaded video, disappears when no video); rail collapses to 32px tab when empty; mute and volume wired to <video> through MixerPanel -> VideoRail -> MixerVideo; single Remove video X removes reference and collapses rail; separate disabled Remove video audio button is gone.

## Not proven here
Layout, drag and drop, video playback, sync, decode and sound cannot be proven in this sandbox; .jsx/.css are not compiled. Every edit was checked with grep/read around the changed lines. The owner's build and live run are the real check.

## Owner must test live
1. Load music, trim, fade, add an effect, switch to Clip editor and back: all still there, undo still works.
2. Make a cut and switch at once: the cut is still there.
3. Load or Clear text then open Mixer: old music is gone.
4. Load an H.264 MP4: picture follows play, seek and drag.
5. Remove video audio: picture stays muted, the lane waveform is gone, controls change.
6. Check lip timing on speakers AND on the Bluetooth headset.
7. Load a video longer than the voice and Download mix: file length is unchanged (no video in the mix).
8. Load a ProRes or HEVC MOV: exact message or it plays.
9. Load a video that cannot be decoded: the exact decode reason appears and the picture still loads.
10. Test once in Firefox.
11. **Mixer chrome:** Verify timer sits above the timestrip; toolbar under all lanes; range label in the timer row, not overlapping time labels; every track head level with its lane, empty SFX/MUSIC showing volume and lane icons.
12. **Video layout:** With a video loaded, the picture is a full-width row above the lanes with the caption and the footer controls (mute/volume/Remove video/Export SRT); the rail keeps only load/replace and collapses to the 32px tab; the VIDEO head and lane are last after MUSIC; remove the video and both disappear; no duplicate picture; at <=900px the row stays full width and the rail is a 32px tab. Timer above the timestrip; VOICE/SFX/MUSIC/VIDEO heads level with their lanes, empty lanes showing their volume and action icons.
Task log: 20261210-2 T4/T5 (clips as Mixer blocks, mixStore.js) DONE 0.2.256-beta; 20261210-2 T5 follow-up (save wiring, tests/mixerSaveSource.test.mjs) DONE 0.2.257-beta; 20261210-2 T5 review fix (saved pushed-clips scopeValue, tests/mixerSaveScopeSource.test.mjs) DONE 0.2.258-beta; 20261210-11 T1 (space with focused lane slider) DONE 0.2.259-beta; 20261210-11 T2 (click-away deselect + blur) DONE 0.2.260-beta; 20261211 T1 (video rail + restyle, 0.2.266-beta) and T2 (video blob URL revoke lifecycle, 0.2.267-beta); 20261211-2 tasks 1-5 (theme, three-zone head, Text drawer, Mixer track headers) DONE 0.2.268-beta, and the lanes-width follow-up confirmed live; 20261211 Mixer layout repair (full-width picture row above the lanes with footer controls, rail load/replace only, VIDEO head/lane last) DONE 0.2.276-beta; 20261211 Mixer chrome layout DONE 0.2.273-beta; 20261211 video layout (VIDEO track head last after MUSIC, full-width picture row above the lanes with footer controls, VIDEO lane last and conditional) DONE 0.2.272-beta.