# Mixer handoff

Status: 2026-12-11, version 0.2.267-beta (Mixer video rail + restyle and the video blob URL revoke lifecycle fix; earlier batches 20261210-1/2 and the 20261210-2 Task 5 follow-up). Rules: AGENTS.md. Detail: docs/handoff.md.

## What is in this build
- Session survives a switch: MixerPanel snapshots its live refs at unmount (src/mixSession.js) and restores them through useState/useRef initialisers; cleared on new text and file drop; position/view still come from src/mixPositionStore.js.
- One-click switch: head buttons "Mixer" in the Clip editor and "Clip editor" in the Mixer, desktop only (hidden <=768px); openMixer(force) skips the library/editor guard for the switch only.
- Video reference: drop, folder "Use as video" or the rail's Load/Replace; one video at a time. The picture lives in the right rail (collapsed 32px tab when empty, dashed drop zone when expanded, picture + name/offset/duration + Replace when loaded, aspect width 200-420, 16:9 before metadata, lane-height cap so tall pictures scroll) plus a VIDEO AUDIO lane (waveform only; playback is the video element's own sound).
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
Task log: 20261210-2 T4/T5 - clips as Mixer blocks (Clips (n) source, MixerBlocks drag/reset/one commit per release, overlap message, 600 s cap, blockOffsets session field) and the voice-mix mix store (mixStore.js, commit-safe, fake-IDB tests) - DONE 0.2.256-beta; 20261210-2 T5 follow-up - MixerPanel/App save wiring (800 ms debounce, unmount flush, project-id read/restore, music Blob re-decode, clips/video/effects notices, forget removals) and tests/mixerSaveSource.test.mjs (7 tests) - DONE 0.2.257-beta.

Task log: 20261210-2 T5 review fix - the saved pushed-clips metadata (scopeValue) is carried and checked against the current scope; a stale or missing scope shows the exact unavailable-audio message and loads nothing; tests/mixerSaveScopeSource.test.mjs asserts the metadata path - DONE 0.2.258-beta.

Task log: 20261210-11 T1 - mixer space with focused lane slider - DONE 0.2.259-beta.

Task log: 20261210-11 T2 - click-away deselect + blur on lane slider - DONE 0.2.260-beta.

Task log: 20261211 T1 - Mixer video reference rail + restyle (right rail, tab/drop/offer/replace, aspect width, lane-remove collapse, 16px spacing, 900/560 breakpoints, videoRailWidth and rail source test, retargeted head/12px assertions) - DONE 0.2.266-beta.

Task log: 20261211 T2 - Mixer video blob URL revoke lifecycle: MixerVideo no longer revokes on unmount; MixerPanel owns the URL and revokes on replace/remove and a real unmount (StrictMode-safe mounted ref + setTimeout); the two video source tests retargeted - DONE 0.2.267-beta.
