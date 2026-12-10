# Mixer/clip studio diagnosis (read-only, 2026-12-10)

Batch 20261210-2 Task 1. No file changed except this one. Baseline: `npm test` 1954 pass, 0 fail, no failing names.

## B1) How the clip editor holds clips
- Cut markers: `src/clipCuts.js:21 createCuts(total, rate)` returns `{ total, rate, markers, past, future }`; `addMarker` (`:41`) and `segments` (`:108`) read them. `ClipEditor.jsx:59` holds the state, `:43` a mirror ref, `:165 applyCuts` commits one history step.
- Names: `ClipEditor.jsx:61` state, `:34` ref, `:169 realignNames` (in `clipNames.js`) to keep them aligned to markers.
- Fades: `ClipEditor.jsx:62` state + `:35` ref; `clipFades.js:104 toExportFades`, `:49 realignFades` for edits.
- Text list: `clipTextList` is not stored. `ClipEditor.jsx:115-131` builds it by `createClipTextMapper` (`src/clipText.js:61`) over `chunkTexts`, then `textForRange(segment.start, segment.end)` per segment; it is derived from cuts + audio + chunk text.
- Scope id: `ClipEditor.jsx:22` prop `scopeValue`, shown in the head select at `:1241`. It is a plain id string.

Can App read them with one prop callback? Only through one new callback: `scopeValue` already arrives (`:22`), but markers, names, fades and the text list are internal refs/derived values. A single `onClipData(next)` callback returning `{ scopeValue, markers, names, fades, texts, total, rate }`, built from the refs at call time, gives App everything. Without it App has no clip data.

## B2) loadMixerVoice and one mono voice buffer
- `src/App.jsx:2069 loadMixerVoice(scopeId)` loads the scope's audio and returns a voice object. It is wired to the Mixer at `src/App.jsx:2608` (`loadVoice={loadMixerVoiceEntry}`).
- `src/MixerPanel.jsx:133 voiceRef`, `:134 duckEnvRef`; the voice object is `{ samples, rate, offsets, indexes }` (`:1885 liveVoice`).
- The plan effect reads `voiceRef.current`; the duck cache is keyed by `samples` identity (`:1627-1630`, `:579-584`); export/render read the same ref.
- Replacing `voiceRef.current.samples` with another mono Float32Array of the same rate: engine, duck, strip and export follow with no engine edit, because every consumer reads the ref and the duck cache is invalidated by the new samples identity. The offsets/indexes must stay null or match (they are used for playback chunking, `audio.offsets`). UNPROVEN here: real playback; the wiring is source-verified.

## B3) clipSlices and clipFades can slice with fades, no encoding
- `src/clipSlices.js:20 sliceClip(samples, start, end, fade)` returns a Float32Array; `:7 fadeSamples(ms, rate)` converts ms to samples; `:47 sliceAll` applies per clip.
- `src/clipFades.js:104 toExportFades(fades)` -> `[{ inN, outN }]`; `:93 fadeGain`.
- So: `sliceClip` with `{ inN, outN }` produces the faded clip samples directly; encoding (mp3/wav) is a separate step (`chunkDownload.encodeWav`, `mp3Encoder.encodeMp3`). Yes, without encoding.

## B4) SRT: where samples/names/text live, cut-list build, save helpers
- Start/end samples: `clipCuts.segments(state)` (`src/clipCuts.js:108`), each `{ index, start, end }` in samples.
- Names: `ClipEditor.jsx:61` state (`names`); text: the derived `clipTextList` (`:128-131`) from `clipText.js:61`.
- `src/clipExport.js:72 buildCutListFile({ names, segments, rate, texts, only })` writes `cut-list.csv` with name/start/end; `:85 buildZipEntries` adds it to the ZIP.
- Save helper: `buildClipFiles` (`:35`) + `buildZipEntries` (`:85`), then the caller's zip save (`saveZip` path in App).
- File-name helpers: `clipFileNames` (`:31`), `defaultClipName`/`safeBaseName`/`uniqueNames`/`nameFromText` in `src/clipSlices.js:47-90`.

## B5) Cut at sentences inputs and one-undo-step API
- `alignTimeMap(text, silenceResult, options)` (`src/alignMap.js:65`) returns `{ ok, reason, pairs, timeToIndex, indexToTime }`; `indexToTime(index)` is a returned closure, not an export.
- `sentenceRanges(text)` (`src/highlight.js:9`); `findSilences(samples, sampleRate, options)` (`src/silenceMap.js:36`).
- `createClipTextMapper({ audio, chunkTexts, deps })` (`src/clipText.js:61`), deps `{ findSilences, alignTimeMap, charWeights, sentenceRanges }`; it does not export a standalone sentence-cut builder.
- Clip cuts API: `createCuts(total, rate)`, `addMarker(state, sample)` (`:41`), `segments`, `undo`, `redo`. `withHistory` (`:13`) is private, so one undo step means build the new markers with `addMarker` from one base and call `applyCuts` once (`ClipEditor.jsx:165`), not once per marker.

## B6) Saving: project store, second store, resets
- `src/projectStore.js:3` DB `voice-projects`, version 1, store `projects`; `:67 createProjectStore(idbFactory)`; `putRecord` (`:51`) commits on transaction complete and rejects on error/abort.
- `src/projectHistory.js:5 MAX_PROJECTS = 15`; `:22 makeRecord`, `:51 upsertRecord`, `:70 removeRecord`.
- A second store `voice-mix` in the same database would need a version bump and a new object store; a separate database `voice-mix` is the cleaner route and cannot collide with `voice-projects`.
- `recallProject`/`newProject` reset the current project to a fresh record and drop the old selection; a saved mix is keyed by the project id, so new text/file drops change the key and the old mix is simply not loaded.

## B7) SESSION_FIELDS and JSON safety
`src/mixSession.js:9-33`: scope, voiceInfo, musicInfo, musicTrim, params, history, sfxClips, sfxBuffers, voice, music, musicFile, range, loopPlay, browserOpen, mixView, sfxMasterGain, sfxDuck, videoFile, videoName, videoDuration, videoOffset, videoMuted, videoVolume, videoAudioRemoved, position.
- Plain JSON: scope, voiceInfo (peaks/samples/total/rate — but `samples` is a Float32Array, so not JSON), musicInfo, musicTrim, params, sfxClips, range, loopPlay, browserOpen, mixView, sfxMasterGain, sfxDuck, videoName, videoDuration, videoOffset, videoMuted, videoVolume, videoAudioRemoved, position.
- Not plain JSON: `voice.samples` (Float32Array), `sfxBuffers` (Map of AudioBuffers), `musicFile`/`videoFile` (File/Blob). `music` holds channels/sampleRate/name/seconds, plain.

UNPROVEN here: live IndexedDB writes, playback, encoding and the Mixer UI. All answers are source reads with the line numbers above.