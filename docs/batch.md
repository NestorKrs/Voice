Batch ID: 20261213-7
Status: DONE 0.2.296-beta 2026-12-13

Speed only: the Mixer during playback, zoom and drag. Three tasks in order. Read docs/refactor-plan.md first and verify each claim in the code. Do not ask. No file splitting, moving or cleanup. Behaviour and looks stay identical.

## Task 1: Mixer playback without per-frame React renders
Files: src/MixerPanel.jsx, src/MixerVideo.jsx, a new pure helper if needed, tests.
a) While playing, the animation frame updates the playhead line, handle and timer directly through refs (reuse the existing playhead-drag painting). React position state updates at most every 250 ms, and at once on play, pause, stop and seek.
b) Loop, range end and follow-when-zoomed still check the engine position every frame.
c) Video sync and subtitles must not slow to 250 ms: MixerVideo reads the live position itself and sets state only when the subtitle cue changes.
d) The animation frame stops on pause and unmount.

## Task 2: one update per frame for zoom and music drag (Depends on: 1)
Files: src/MixerPanel.jsx, tests.
Wheel zoom and music drag apply at most one state update per animation frame, keeping the latest value. No wheel movement is lost. Pointer up commits the final position exactly. Pending frames are cancelled on unmount.

## Task 3: handoff [ALWAYS] (docs only)
Update docs/handoff.md (max 80 lines). Live list: smooth playhead, timer, loop and range, video in sync, subtitles on time, full screen, zoom, zoomed follow, music drag and undo.

RULES: every identifier declared before use; tests retargeted only when they break, each named; say that speed is UNPROVEN in the sandbox. Bookkeeping once: one PATCH bump, CHANGELOG lines, backup counter +1, Status line.
End with the vship line "Mixer: fewer redraws during playback, zoom and drag".
