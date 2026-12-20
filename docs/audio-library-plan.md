# Audio library plan (batch 20261220-2)

Status: pure modules DONE (task 2, 0.2.356-beta); the dock HALTED at task 3 before any edit.

## Built (task 2)

- src/audioLibrary.js: AUDIO_EXTENSIONS (.mp3/.wav/.m4a/.ogg), MAX_FILES 500, MAX_DEPTH 3, isAudioName, formatDuration (m:ss, rounded, "" for non-finite/negative), matchesFilter (case-insensitive path substring, trimmed), sortEntries (name numeric/base, newest lastModified descending, duration known ascending then unknown then name, fallback name), buildLibraryView (rows/shown/total/capped).
- src/audioLibraryScan.js: depth-first scan (root depth 0), audio-only, 500-file cap with capped, skipped { nonAudio, errors }, a child error never aborts, aborted signal stops early, the file handle is a non-enumerable property.
- src/peakQueue.js: createPeakQueue with bounded concurrency, one in-flight decode per id (shared callers), FIFO wait, cancel (a waiting id is dropped; a running id finishes without its callback), LRU capacity, clear/size.
- Tests: 23 hand-derived assertions across tests/audioLibrary.test.mjs (8), tests/audioLibraryScan.test.mjs (7) and tests/peakQueue.test.mjs (9); npm test 2569/0; node --check OK.

## Not built (task 3 halted)

- The docked AudioLibrary.jsx, the MixerPanel toggle and popup removal, the peak decode hook with waveformPeaks, the dock CSS and tests/audioLibraryDockSource.test.mjs. The batch cap is 20 existing test rewrites; removing src/MixerBrowser.jsx and its CSS breaks 30 tests in the six mixerBrowser* files plus 8 in tests/mixerVideoSource.test.mjs (38). No dock, no retargeting, no MixerPanel/App.css edit; the old popup stays.

## Limits

- 30 MB for waveforms, no video files, one folder per library, the handle is not persisted when the browser refuses (IndexedDB/quota), the scan stops at 500 audio files and depth 3.

## Ideas not built

- Several folders, tags or favourites, rename or delete files, a waveform scrub in the preview, auto-categorising by duration, a library for video files, search inside a file by waveform.