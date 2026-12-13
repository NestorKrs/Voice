Batch ID: 20261213-1
Status: DONE 0.2.281-beta 2026-12-13

Mixer video: stop the crash on Load video, keep the video in the right side panel, add full screen, bring back SRT. Five tasks in order. Tasks 2, 3 and 4 depend on 1. Every design decision is made below. Do not ask.

OWNER OBSERVATION (v0.2.280-beta, Brave, Linux): in the Mixer, loading a video through the right side panel makes it go full screen and the app crashes. The app must be restarted. Wanted: the video loads and plays inside that panel, full screen only when the owner asks, and an SRT for the video (the owner says there was one and it is now missing).
OWNER EVIDENCE (console errors, video format, size, length; may be empty):

uncaught ReferenceError: VIDEO_EXTENSIONS is not defined
    at MixerPanel (MixerPanel.jsx:4068:65)

react-dom-client.development.js:9748 An error occurred in the <MixerPanel> component.



RULES FOR ALL TASKS
- The docs may be older than the code. Trust src and package.json. Find code with grep, never by remembered line numbers.
- Zero speech requests. No new dependency. Never log pasted text, chunk text or subtitle text.
- Everything that works now keeps working. With no video loaded, behaviour and exported audio are identical.
- Browser behaviour (video, full screen, memory, codecs, layout) cannot be proven in the sandbox. Say so in every report line about it.
- "Video files" below means the files that task 1 answer V1 names.
- For every .jsx and .css edit, print 6 lines before and after and re-read the braces.

## Task 1: diagnosis (read-only)
Only file created: docs/mixer-video-diagnosis.md (max 100 lines). Change nothing else. Run npm test once and record the baseline. Answer each with file:line and raw evidence; write UNPROVEN where the code does not prove it.
V1) Every file and function that touches video: the Load video button, file input, drop target, panel, player element, collapse tab, and audio split.
V2) Every requestFullscreen, fullscreen CSS rule, fullscreen key handler, autoPlay and playsInline. Can any of them run on load?
V3) The video element markup and CSS. Can its natural size (for example 1920x1080) cover the app?
V4) The load path step by step: object URL, arrayBuffer, decodeAudioData, OfflineAudioContext, waveform peaks. What holds the whole file or decoded audio in memory, how many copies, and is there a size or length limit?
V5) Can a dropped or picked video also reach the music, effects or text file handlers (event bubbling)?
V6) What could throw during render or in an effect once video state is set (undefined name, effect dependency declared below the effect, null ref)? Is there an error boundary?
V7) Is the video or its audio saved with the Mixer state or project, and restored on startup?
V8) grep -rniE "srt|subtitle|caption" src tests docs CHANGELOG.md. Did an SRT export exist, where is it now, and why is it not visible?
End with "## Root causes" (each PROVEN or UNPROVEN) and "## Proposal" (max 10 lines).

## Task 2: crash safety (Depends on: 1)
Files: the video files, src/MixerPanel.jsx, src/App.css, one new error boundary component, new tests.
a) Fix every cause task 1 marked PROVEN. Do not fix UNPROVEN ones by guessing.
b) The picture plays from URL.createObjectURL(file) only. Never read the whole file just to show it. Revoke the URL on remove, replace and close.
c) Audio split runs only for files up to 200 MB and 660 s. Over either limit the video still loads and the panel shows the exact reason the audio was not split. A failed split shows its exact error and keeps the picture.
d) A format the browser cannot play shows "This browser cannot play this video format." plus the media error code. No crash.
e) Wrap only the video panel in an error boundary that shows the error message and a "Remove video" button, so a render error there cannot take down the app.
f) Log each load step (name of step, size, duration, result) to the status log, so a crash names its last step.
g) The load event never calls requestFullscreen.
h) Never auto-restore a video file on startup.
Tests: pure helper for the limits and messages with exact cases; source checks for b, e, g. Each assertion must be able to fail.

## Task 3: video in the side panel, full screen on demand (Depends on: 1, 2)
Files: the video files, src/MixerPanel.jsx, src/App.css, new tests.
a) The video stays inside the right side panel: width 100%, height auto, max-height limited to the panel, object-fit contain, playsInline, no autoPlay. Loading it opens the panel. The timeline keeps drawing correctly when the panel opens, collapses or closes.
b) A "Full screen" button under the video calls requestFullscreen directly in its click handler. "Exit full screen" and Esc leave it. A refused request shows its exact message.
c) While document.fullscreenElement is set, the Mixer's Escape handler must not close the Mixer.
d) Keep the existing play, pause and seek sync with the Mixer transport. If none exists, the video follows the transport: play, pause, stop, seek, and re-sync when drift is over 0.15 s. Seeking past the video end holds the last frame.
e) When the split audio is on the timeline the video element is muted, so nothing plays twice.
f) "Remove video" removes picture and split audio together. The split audio can also still be removed on its own.

## Task 4: SRT download (Depends on: 1)
Files: src/srt.js (new, or the existing SRT module), src/MixerPanel.jsx, src/App.jsx only if the cue data must be passed in, src/App.css, new tests.
a) If V8 found an existing SRT export, make that one reachable again and reuse it. Do not write a second one.
b) Otherwise build it. A "Download SRT" button next to the Mixer's Download button. Cues come from the spoken text of the current source (delivery tags and break tags removed), timed to the voice track: chunk start from the joined audio, sentence times from the existing alignment map, and proportional by character count when a chunk has no map. Cues: max 2 lines of 42 characters, 1 to 7 s, never overlapping. Time format HH:MM:SS,mmm. UTF-8. File name: same base name as the mix, .srt.
c) The status log says how many cues were saved and how many chunks used estimated timing.
d) Disabled with the exact reason when there is no voice audio or text. The save dialog opens before the first await.
Tests: hand-derived fixtures for timestamps (including past 1 hour), line wrapping, tag removal, no overlap, empty text.

## Task 5: handoff [ALWAYS] (docs only)
Update docs/handoff.md (max 80 lines) and docs/mixer-handoff.md (max 40 lines). Prove with wc -l. List UNPROVEN items and this live test list: load a small MP4; load a large one; load a MOV; video stays in the side panel; Full screen and Esc leave the Mixer open; play, pause and seek stay in sync; no doubled audio; Remove video; Download SRT and open it in a video editor; restart the app after loading a video.

Bookkeeping once at the end: one PATCH bump, one CHANGELOG entry with one line per finished code task, backup counter +1, set the Status line of this file.
End with the vship line "Mixer video: crash fix, side panel player, full screen, SRT".
