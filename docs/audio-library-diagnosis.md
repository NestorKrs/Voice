# Audio library diagnosis — batch 20261220-2, task 1 (read-only)

Version read from package.json: 0.2.355-beta. No source file was changed; only this new file was written. No npm test was run.

## a) The popup (found)

- Popup markup: one file, src/MixerBrowser.jsx (506 lines), default export MixerBrowser; no other component renders it.
- Trigger: src/MixerPanel.jsx:3646-3653, .mixer-folder-rail-btn (aria-label "Folder panel", aria-pressed={browserOpen}, title Show/Hide the folder panel, onClick toggles browserOpen); the popup itself: MixerPanel.jsx:4116-4130, a createPortal into .mixer-folder-overlay.
- State: MixerPanel browserOpen (110, restored from restoredSnapshot.browserOpen); popup state rootName/loaded/expanded/query/selected/focusId/remembered/playingId/recents/sizes (20-45), handles Map (32), audio/previewUrl refs (30-31), dragRef prop (4120).
- Strings: "Change folder" 476; filter aria-label and placeholder "Filter files" 481-482; row play/music/plus with title "Add as sound effect" 416-418; dimline "Drag a file onto SFX or MUSIC." 503.
- Raw grep (`grep -rIn "Drag a file onto\|Filter files\|Change folder\|Add as sound effect\|showDirectoryPicker\|webkitdirectory\|FileSystemDirectoryHandle\|getDirectoryHandle\|queryPermission\|requestPermission" src tests tools`) hits MixerBrowser.jsx:45,101,123,139,162,418,476,481-482,503 and tests/mixerBrowser*.test.mjs. No webkitdirectory, FileSystemDirectoryHandle or getDirectoryHandle hits, so the old popup never used a hidden directory input.

## b) How the popup works

- Change folder: MixerBrowser.jsx:99-118 openFolder calls window.showDirectoryPicker({ mode: 'read' }) in the click handler before any await (101), then loadRoot (84) reads the root with handle.values() and stores each handle in handlesRef.
- Persist: getBrowseStore (40-43) uses src/mixBrowseStore.js — IndexedDB DB 'voice-mixer-browser' (4), store 'roots' (6), key 'root' for the folder and 'recents' (87) for up to 5 recent folders; openFolder does put + addRecent (105-106); a failure shows the message through fail (59-62), never silent.
- Permission: the mount effect (154-176) reads recents and root and calls queryPermission({ mode: 'read' }); granted loads, prompt sets remembered (167); reconnectFolder (120-135) calls requestPermission on click; reconnectRecent (137-152) calls queryPermission and sets remembered on prompt.
- Listing: flat per folder, lazy subfolders — readDirectory (75) uses handle.values(), readSubfolder (178) loads one level on expand; no upfront recursion, no depth cap, no file cap. Extensions: src/mixBrowse.js:13-17 isAudioName (mp3/wav/m4a/ogg), 31-40 filterEntries shows directories and audio files, 42-46 capEntries caps 500 per directory and reports "N more not shown".
- Play: runPreviewToggle (266-286) reads the File, makes a blob URL, and one HTMLAudioElement (audioRef, 253-265) plays; the next click or unmount stops and revokes it (251-252, 301).
- Music button: useAsMusic (224-230) -> onUseAsMusic(file) -> MixerPanel.jsx:1540 -> applyMusicFile (1128).
- Plus: addAsEffect (240-249) -> onAddEffect(files) -> 1541 -> applyEffectFiles (1606).
- Drag: onFileDragStart (205-218) sets 'application/x-voice-browser' to a sequence number, dragRef.current={handles,at}, a hidden ghost and setDragImage; the lanes accept it via isBrowserDrag (1455) and browserDragRef; onSfxDrop (2001-2015) and onDrop (1567-1601) resolve the handles and call applyEffectFiles/applyMusicFile (applyVideoFile for a video name). The popup itself does not implement the drop; the lanes do.

## c) Mixer add paths

- SFX from File: applyEffectFiles(files) at MixerPanel.jsx:1606 takes files only, no offset; loads each with loadSfxFile(file, rate, { readBytes, decode }) (1629), checks sfxFileRejection then checkEffectAdd (1625-1632), builds the record at 1637 (id sfx-N, name, seconds, offsetSec 0, trimStart 0, trimEnd seconds, gain 1, fades 0, loop/duck false) and places with placeEffects(..., startSec: position) at 1641, i.e. the playhead.
- Music: applyMusicFile(file) at 1128, one file and no offset; loads with loadMusicFile (1152), stores musicRef/musicFileRef/musicInfo, and pauses the engine first (1146-1147).
- OS lane drops: SFX onSfxDrop (2001-2015) -> applyEffectFiles(event.dataTransfer.files); root onDrop (1567-1601) -> applyMusicFile or applyVideoFile for a video name. Neither reads the drop x; placement is the playhead via placeEffects.
- View mapping used by drags: timeFromX in src/mixerTime.js:5-9 (sec = startSec + (clientX-left)/width*span, clamped to the box); mixerGestures.js:33 uses it; drops do not.
- Limits and messages: MAX_SFX_BYTES 10 MB, MAX_SFX_CLIP_SECONDS 60, MAX_SFX_CLIPS 16, MAX_SFX_TOTAL_SECONDS 120, SFX_MAX_ROWS 2 in src/mixSfxLane.js:9-12; sfxFileRejection 27-38, checkEffectAdd 47-60, loadSfxFile 109-157. Music: MAX_MUSIC_BYTES 30 MB, MAX_MUSIC_SECONDS 600, MUSIC_EXTENSIONS in src/mixLoad.js:3-5; musicFileRejection 14-29, loadMusicFile 31-61. They are shown in the lane warnings (.mixer-warning at 3797 and 3932) and the bottom status (.mixer-message 4131) through setSfxWarning/setMusicWarning + showStatus + logEvent ("Mixer effect rejected: " / "Mixer music rejected: ").

## d) Usage state

- Music name: musicInfo.name passed at MixerPanel.jsx:4125; SFX names: sfxClips.map((c) => c.name) at 4126.
- SFX record shape: src/mixSfxState.js:11-31 RECORD_KEYS id,name,offsetSec,trimStartSec,trimEndSec,gain,fadeInSec,fadeOutSec,loop,duck; decoded buffers in sfxBuffersRef keyed by id: { name, file, channels, rate, seconds, peaks } (1635).
- Playhead: position (seconds) state and engineRef.getPosition(); voice length: voiceInfo.total / voiceInfo.rate; mixSec is the music loop horizon.
- Engine playing: `playing` state (true at 2199/3302, false at 1035/1147/1188/2176/2208/2226/3293/3317) with engineRef created by createMixEngine (2183) and onEnd (2200+); applyMusicFile/applyVideoFile/removeMusic call engineRef.current.pause() and setPlaying(false) (1146-1147, 1187-1188, 1035).
- Bottom bar: App.jsx panelTransport state (147) is fed by MixerPanel onTransport (2745; MixerPanel calls it at 2347 and resets at 2378); PlayerBar.jsx:29 shows panelTransport while mixerOpen/editorOpen, so the bottom bar follows the Mixer engine.

## e) Layout

- .mixer-panel (App.css:381): flex column, gap 4, flex 1, min-height 0, overflow-y auto, padding 16 20.
- Children order: .mixer-body (384, block) > .mixer-folder-rail (386, 40px flex none) + .mixer-stage-row (389, flex 1 1 0, min-height 0) > .mixer-lanes-block (424, flex column flex 1) > .mixer-rows-area (390, row gap 16) > .mixer-timeline-rows (427, column gap 16, flex 1) > .mixer-chip-row (timecode .edit-timecode, margin-bottom 20) + .mixer-lanes-wrap (gap 6) > .mixer-ruler-row (grid var(--lane-head-w) + 1fr) + .mixer-lanes (grid rows repeat(--mixer-lane-count, minmax(123.2px,1fr)), gap 16, height 100%, overflow hidden); each .mixer-track-row (grid same columns) holds .mixer-track-head/.edit-lane-head (stretch) then .mixer-lane (border, overflow hidden).
- The tool row is .mixer-mix-row (App.css:581; MixerPanel.jsx:4015-4036: loop playback and toggle range). Below it: the box-select portal (4037), then either the video strip (4042, only without video; 32px .video-strip beside the lanes) or the video dock (4045, only with video; .mixer-video-dock sticky, width var(--mixer-video-w), height var(--mixer-dock-height), App.css:540-541), then .mixer-message (4131).
- The lane header column is the left grid track var(--lane-head-w) in .mixer-ruler-row and .mixer-track-row; the ruler spacer is the same width. The video strip is a 32px flex sibling in .mixer-rows-area; the dock is a sticky flex sibling of width var(--mixer-video-w) and height var(--mixer-dock-height), and at <=1100px it becomes static order -1 above the lanes (App.css:831-832).

## f) Existing preview audio

- One HTMLAudioElement per MixerBrowser (audioRef, 31 and 253-265) with a blob URL (created 273, revoked 251/301); no AudioContext for preview.
- Decode: decodeAudio(bytes) at MixerPanel.jsx:4138 creates a new AudioContext per call and closes it; used for voice/music/SFX (1086, 1156, 1629). Peaks: buildPeaks(channels) in the same functions (1086, 1167, 1635); buffers are cached by sfx id in sfxBuffersRef (1635), music in musicRef (1160) and the voice in voiceRef/voiceInfo. There is no peak queue or duration cache module.

## g) The harness

- tools/editor-measure.cjs opens the Mixer by clicking the "Mixer" tab (191) after starting TTS (openAudio), and mocks the speech URL with a 6 s 16 kHz mono PCM WAV (wav 58-78). It does not inject showDirectoryPicker. A page.addInitScript before app load can override window.showDirectoryPicker with a fake handle (values() async iterator plus getFile() returning { size, lastModified }); the harness's wav() shows the RIFF/fmt/data byte layout.
- Flags: --outDir, --port, --build/--no-build, --viewports, --repo, --help; default viewports 1920x1080,1600x900,1366x768,1280x720,1024x768; it spawns vite preview on --port and builds only with --build.

## h) Tests that pin the popup, add paths or Mixer layout

- Popup: tests/mixerBrowserSource.test.mjs (8), mixerBrowserTreeSource.test.mjs (7), mixerBrowserRememberSource.test.mjs (3), mixerBrowserPreviewSource.test.mjs (4), mixerBrowserFiveIdeasSource.test.mjs (5), mixerBrowserErrorIconsSource.test.mjs (3) = 30.
- Mixer layout: mixerLookSource.test.mjs (7), mixerLayoutSource.test.mjs (8), mixerChromeLayoutSource.test.mjs (5), mixerFullWidthSource.test.mjs (7), mixerLaneHeightSource.test.mjs (6), mixerLayoutFixSource.test.mjs (6), mixerLayoutLikeEditorSource.test.mjs (5), mixerVideoLayoutSource.test.mjs (9), mixerKeysSource.test.mjs (5), mixerEscapeSource.test.mjs (4), mixerDragKindGuardSource.test.mjs (9), mixerLayoutWiringSource.test.mjs (7) = 73.
- Library panel (not the popup): libraryPanelSource.test.mjs (10), libraryLayoutSource.test.mjs (13), libraryCompactSource.test.mjs (5), libraryOrderCompact.test.mjs (3), libraryRootSaveSource.test.mjs (1), libraryOpenStopsPlayback.test.mjs (3) = 35.
- Named total: 138 tests across 22 files; no other test names the popup strings.

## Risks

- The dock replaces a fixed-position portal: the popup overlays and scrolls independently, the dock must be in flow or sticky, and the 768px rule that hides editors on phones must not hide it.
- The popup also loads video (onUseAsVideo -> applyVideoFile) and recent folders; the new dock is audio-only, so video picking must keep the lane/dock path.
- The popup's 500-per-folder cap and audio-only filter are mixBrowse helpers; the new scan has different caps (500 total, depth 3) and must not silently change existing behaviour.
- The peak queue decodes with an AudioContext; the Mixer already creates one per decode and closes it, so a long-lived context changes the browser audio graph and must be documented.
- Library drag needs a dataTransfer MIME the lanes already accept; the OS drop path must stay byte-identical.
- Tests pin the popup strings and lane drop handlers; more than 20 rewrites would hit the batch cap.
- Browser proof cannot test real folder permissions or OS drags; those stay UNPROVEN.
- Handoff and docs must be updated in the same bookkeeping as the code, or the good-night check sees a stale version.

## Proposal

- Task 2: new pure src/audioLibrary.js, src/audioLibraryScan.js and src/peakQueue.js; no app import until task 3.
- Task 3: new src/AudioLibrary.jsx; remove the portal MixerPanel.jsx:4116-4130, browserOpen state (110), the F handler (2053-2061), the rail button (3646-3653) and the .mixer-browser* / .mixer-folder-overlay / .mixer-folder-rail CSS; render <AudioLibrary/> as the last child of .mixer-body after .mixer-stage-row; add the folder toggle to .mixer-mix-row beside loop/range with the shared edit-tool class.
- Task 4: new src/libraryDrop.js (pure dropTime); lane handlers accept 'application/x-voice-audio' beside the existing MIME; the dock exposes resolve(entryId) -> File and usage; the SFX drop calls applyEffectFiles then commits the new clip offset with the existing commitSfxRecord; preview uses one Audio element and api.onPreview.
- Popup removal: src/MixerBrowser.jsx and the .mixer-browser* / .mixer-folder-overlay / .mixer-folder-rail CSS in App.css. Leave mixBrowse.js, mixBrowseTree.js and mixBrowseStore.js: they have their own tests and no app user after the removal, and deleting them would break two test files; the owner can drop them later.
- The dock must be the only audio picker; the lanes keep their hidden OS inputs and the video dock path untouched.