Batch ID: 20261210-1
Status: READY

Keep the Mixer session, one-click switch between Clip editor and Mixer, video timing reference in the Mixer, local-model plan. Six tasks in order. Dependencies: 2 needs 1; 3 needs 2; 4 needs 1; 5 needs 2 and 4. Every design decision is made below. Do not ask. Halt on the first failure (Batch mode halt rule).
Read package.json first; one PATCH bump at the end if any code task finished. Line numbers are stale: use grep.
.jsx and .css cannot be compiled here: print 6 context lines before and after each edit. Layout, drag and drop, video playback, sync, decode and sound cannot be proven here: say so wherever it applies.
No new dependency. ZERO speech requests from the Mixer or video code. Do not edit speechClient.js, scheduler.js, providers.js, mixEngine.js, mixCore.js, mixExport.js, AGENTS.md. With no video loaded and no switch pressed, behaviour and exported files are identical to now. Video is never uploaded and never part of Download mix.

## Task 1: diagnosis and local-model plan (read-only)
Creates only: docs/switch-video-local-diagnosis.md (max 100 lines), docs/local-models-plan.md (max 60 lines). npm test once; record failing names or "none" and the total under "## Baseline".
Step 0: ls src/MixerPanel.jsx src/MixerBrowser.jsx src/mixTimeline.js src/mixBrowse.js (all must exist, else halt); grep -rn "mixSession\|mixVideo\|MixerVideo" src tests (nothing allowed).
Answer each with file:line and raw evidence; write UNPROVEN where not proven.
A1) Every useState and useRef in MixerPanel.jsx: name, what it holds, and whether it is lost on close. Mark which are user work (voice scope, params, music file and buffer, trim, history, effects and buffers, range, loop, view, folder panel open).
A2) Every effect in MixerPanel.jsx that runs on mount and would overwrite a restored value.
A3) openClipEditor, closeClipEditor, openMixer, closeMixer: bodies, disabled reasons, and whether either open handler reads the other's open state (stale value if called right after a close).
A4) Clip editor marker, name and fade save: is it debounced, and does unmount flush or drop a pending save?
A5) Reader head: markup of the editor head actions, the Mixer head group and both Close buttons.
A6) What loadMixerVoice returns (offsets, indexes, chunk texts?), the createClipTextMapper signature, and findSilences. Can a caption "text at the playhead" be built without editing clipText.js?
A7) Where mixSec is computed and every consumer; which of them affect export length; whether engine position accounts for output latency.
A8) Panel drop, folder panel buttons and filterEntries: where a video file would currently end up.
docs/local-models-plan.md, record these decisions and map each to a code line:
 - First engine: Kokoro-FastAPI, CPU image, on the GL75, bound to 127.0.0.1:8880, reached from the P75 with ssh -N -L 8880:127.0.0.1:8880. OpenAI-style POST /v1/audio/speech and GET /v1/audio/voices.
 - Code seams: the single ENDPOINT, the Authorization header (the OpenRouter key must NEVER be sent to a local server), the :free check, cache key (must include the base URL), request counter and daily cap (local requests must not count), OpenRouter-only error handling, delivery tags (mark unsupported; <break> pauses stay app-made).
 - Owner decision needed before any code: AGENTS.md allows only :free models; a local provider needs an explicit exception.
 - Not proven: CORS headers of the server, browser permission from the hosted site, voice quality, speed on the GL75.
 - Proposed later tasks, max 4, each with named files.

## Task 2: keep the Mixer session (Depends on: 1)
Files: src/mixSession.js (new), tests/mixSession.test.mjs (new), src/MixerPanel.jsx, src/App.jsx, tests/mixerSessionSource.test.mjs (new).
Design: in memory only, never localStorage or IndexedDB.
a) mixSession.js (pure): SESSION_FIELDS = the user-work names from A1. takeSnapshot(values) returns a new object with only those fields. readSnapshot(snapshot) returns null for a non-object, else a copy; missing fields are absent, never invented.
b) App.jsx: const mixerSessionRef = useRef(null), passed to MixerPanel as sessionRef. Set it to null in resetForNewText and in handleDropFile (a new text must not inherit old music).
c) MixerPanel: restore through useState/useRef INITIAL values, not through an effect. Keep a liveRef assigned in the render body with current values; the unmount cleanup writes takeSnapshot(liveRef.current) to sessionRef. Never read state from the cleanup closure. Guard each mount effect from A2 so it does not overwrite restored values. If the voice rate differs on restore, use the existing re-decode path. Playback is stopped and the playhead restored.
Tests: pure (fields kept, extras dropped, inputs unchanged, null cases); source scan (each A1 user-work field appears in the restore and in liveRef; both null assignments exist; no localStorage/indexedDB in mixSession.js). Halt if more than 90 added lines in MixerPanel.jsx are needed.

## Task 3: switch button (Depends on: 2)
Files: src/App.jsx, src/App.css, tests/editorMixerSwitchSource.test.mjs (new); src/ClipEditor.jsx only if A4 says a pending save is dropped (then flush it on unmount, nothing else).
Design: one text button in the Reader head, directly left of Close, same class family and hover as Close. In the clip editor its label is "Mixer"; in the Mixer it is "Clip editor". One click closes the current view and opens the other, calling the existing close and open handlers (no copied logic). If an open handler refuses because it reads the stale open state (A3), give it an explicit argument that skips only that one check. The button copies the target's disabled condition and exact reason as its title. Desktop only. Not shown in the normal Reader.
Tests: both labels, order before Close, existing handlers called, disabled reasons reused.

## Task 4: pure video rules (Depends on: 1)
Files: src/mixVideo.js (new), tests/mixVideo.test.mjs (new), src/mixBrowse.js, tests/mixBrowse.test.mjs.
a) VIDEO_EXTENSIONS ['.mp4','.m4v','.mov','.webm']; MAX_VIDEO_BYTES 314572800; MAX_VIDEO_SECONDS 600; isVideoName(name), case-insensitive.
b) videoRejection(name, size) returns '' or exactly "Video must be MP4, M4V, MOV or WebM.", "Video is larger than 300 MB." or "Video file is empty."
c) videoTargetSec(positionSec, offsetSec, durationSec) returns { sec, visible }: t = position - offset; visible when 0 <= t < duration; sec = t clamped to [0, duration].
d) needsResync(currentSec, targetSec) true when the difference is above 0.1.
e) mixBrowse filterEntries keeps video files as well as audio files.
Tests hand-derived, including boundaries. Retarget only the mixBrowse assertion that said non-audio video files are removed, if any.

## Task 5: video reference in the Mixer (Depends on: 2, 4)
Files: src/MixerVideo.jsx (new), src/MixerPanel.jsx, src/MixerBrowser.jsx, src/App.css, src/App.jsx (only to forward voice offsets, indexes and chunk texts if A6 requires), tests/mixerVideoSource.test.mjs (new). Halt if MixerPanel.jsx needs more than 220 added lines.
a) Loading: video files go to the video path BEFORE the music path in panel drop and folder-panel drop; the folder panel rows for video show "Use as video"; a "Load video" button sits in the Mixer toolbar. One video at a time.
b) Picture: a video element above the timeline, max-height 240px, no native controls, object URL revoked on replace, remove and unmount. If it cannot play, show "This browser cannot show this video. Export it as H.264 MP4." and keep the rest working.
c) Split audio: decode the file's sound with decodeAudioData for a VIDEO AUDIO lane (waveform only). Playback comes from the video element's own sound. Row controls: speaker mute, volume, X "Remove video audio" (drops the waveform, element stays muted, picture stays). A separate "Remove video" button removes everything. If decode fails, show the exact reason; the picture still loads.
d) Sync: use the existing transport and position loop; no second timer. Playing: element plays, currentTime corrected only when needsResync. Paused or seeked: element paused at the target. Hidden when videoTargetSec says not visible. Log a play() rejection with its reason.
e) Offset: drag the video audio lane (or the picture's strip when audio is removed) to move video start; double-click resets to 0. Same 4 px threshold as music.
f) Length: the timeline includes the video end (cap 660 s as now). Export length must NOT: compute a separate exportSec without the video and use it for Download mix and its range slice. A test must fail if totalSec uses the video length.
g) Caption: one line under the picture with the text at the playhead. Segments = voice split at findSilences pauses, text per segment from createClipTextMapper, computed once per voice load, "~" prefix when estimated. If A6 says this needs a clipText.js edit, skip the caption and report it.
h) Session: add video file, offset, mute, volume and audio-removed to SESSION_FIELDS.
Tests (source scan, each able to fail): drop order, URL revoke, exportSec rule, remove-audio keeps the element, no fetch/requestSpeech/counter, session fields.

## Task 6: handoff [ALWAYS] (docs only)
Files: docs/handoff.md (max 80 lines), docs/mixer-handoff.md (max 40 lines). Re-read first, prove with wc -l.
Live-test list: load music, trim, fade, add an effect, switch to Clip editor and back: all still there, undo still works; make a cut and switch at once: the cut is still there; Load or Clear text then open Mixer: old music is gone; load an H.264 MP4: picture follows play, seek and drag; remove video audio; check lip timing on speakers AND on the Bluetooth headset; load a video longer than the voice and Download mix: file length is unchanged; load a ProRes or HEVC MOV: exact message or it plays; test once in Firefox.
