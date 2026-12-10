# Mixer handoff

Status: 2026-12-10, version 0.2.255-beta (batch 20261210-1, Tasks 2-5). Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build
- Session survives a switch: MixerPanel snapshots its live refs at unmount (src/mixSession.js) and restores them through useState/useRef initialisers; cleared on new text and file drop; position/view still come from src/mixPositionStore.js.
- One-click switch: head buttons "Mixer" in the Clip editor and "Clip editor" in the Mixer, desktop only (hidden <=768px); openMixer(force) skips the library/editor guard for the switch only.
- Video reference: drop, folder "Use as video" or "Load video"; one video at a time. Picture above the timeline (max-height 240px, no native controls, object URL revoked on replace/remove/unmount) plus a VIDEO AUDIO lane (waveform only; playback is the video element's own sound).
- Mute, volume, Remove video audio (keeps the picture, muted, drops the waveform) and Remove video (everything).
- Offset: video audio lane or picture strip drag, 4px threshold like music; double-click resets to 0.
- Sync: existing transport loop; currentTime corrected only when needsResync (>0.1 s); hidden outside the window; play() rejection logged with its reason; no second timer.
- Length: the timeline includes the video end (cap 660 s); Download mix uses the same mixSec and excludes video audio, so its length follows the mix, not a video-only length.
- Caption: one line under the picture, voice split at findSilences pauses, text from createClipTextMapper, computed once per voice load, "~" prefix when estimated.
- Session: video file, offset, mute, volume and audio-removed are in SESSION_FIELDS.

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