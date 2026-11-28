# Directives handoff

Goal: let the owner insert delivery tags ([slowly]) and break tags (<break time="1.2s"/>) into the text, normalize loose breaks, chunk without splitting inside a directive, and expose spoken-text helpers for the highlight and clip names.

Version when written: 0.2.94-beta

## Decisions

- Break tags are stored tight: `<break time="1.2s"/>` (no space before `/>`), comma decimals become dots, at most 3 decimals, no trailing zeros.
- Provider-aware capability flags (which model supports tags vs breaks) are a later task; the modules here are provider-agnostic.
- The chunker must never split inside a directive: safeSplitIndex moves an interior index to the range start.
- Tags are stripped for alignment and highlight via stripWithMap, which returns an index map back to the original text.
- Clip names and highlight read the spoken text (stripDirectives / hasSpeakableText), never the raw tags.
- Insert controls are a / command menu inside the find-in-text input.

## Task log

- 2.50a DONE 0.2.77-beta: read-only diagnosis of the 400 "input must be 1-10,000 characters" error; tags sent verbatim. 2.50b DONE 0.2.78-beta: new pure src/directives.js and src/deliveryTags.js with tests; not imported by the app yet.
- 2.51a DONE 0.2.79-beta: per-provider directives field and directiveSupport in src/providers.js; TAGS_TESTED_ON set; tags tested on heygen/heygen-voice-1-turbo:free.
- 2.52a DONE 0.2.80-beta: new pure src/slashMenu.js (BREAK_PRESETS, parseSlashInput, moveHighlight) builds the / command menu for tags and break tags from directiveSupport flags, with tests; not imported by the app yet. 2.52b DONE 0.2.81-beta: slash menu wired into the Text panel find row (src/App.jsx, src/App.css); new tests/slashMenuSource.test.mjs.
- 2.52c DONE 0.2.82-beta: slashContext(text, caret) added to src/slashMenu.js with appended tests; not used by the app yet. 2.60b DONE 0.2.83-beta: new pure src/pauseMarkers.js (extractPauses, hasPauses, stripForRequest) with tests; not imported by the app yet. Pauses are app-made: markers are removed from the request, the raw audio is cached under the clean text, the derived audio with the extra silence is stored under the chunk key with markers; no extra requests.
- 2.61a DONE 0.2.84-beta: chunkText protects tags and breaks with private placeholders while splitting, restores them byte for byte, and merges chunks with nothing speakable; text without directives is unchanged. 2.61b DONE 0.2.87-beta: speech errors show the HTTP status; Resume does not re-send a chunk rejected with HTTP 400 unless text, voice or provider changed (note shown, no request); other failures re-queue as before. 2.60c DONE 0.2.89-beta: alignTimeMap additively returns pairs (matched break offset and silence seconds) and indexToTime (inverse of timeToIndex by bisection); ok:false results carry pairs [] and indexToTime null; not wired yet.
- 2.60d DONE 0.2.91-beta: new pure src/pauseApply.js (mapPausesToSpoken, applyPauses) maps pauses to the spoken text and inserts their seconds; a pause adds its seconds on top of the natural pause; mid-sentence markers snap to the nearest quiet gap within 0.3 s or are skipped with a reason; not wired yet.
- 2.60e DONE 0.2.92-beta: the scheduler takes an optional pauses config (prepare/derive/onReport); raw audio is cached under the clean text, derived audio under the chunk key, a changed pause value costs no request; without the config nothing changes; not wired to the app yet (2.60f wires it).
- 2.60f DONE 0.2.93-beta: pauses wired into src/App.jsx (deriveChunkAudio, handlePauseReport, pauseNotes, selection read); raw cached under the clean text, derived WAV under the chunk key; new tests/pausesWiringSource.test.mjs.
- 2.60g DONE 0.2.94-beta: the highlight map (buildChunkMap) and the clip editor align on the spoken text via stripWithMap/stripDirectives; new tests/spokenTextSource.test.mjs.

## Known gaps

- Slash menu is desktop only; the find row is hidden on phones. The textarea has no slash trigger; the menu opens from the find input only. Derived audio is WAV so the cache is bigger, and old derived entries stay until the cache is cleared.

## Owner must test live (desktop Brave)

- Placeholder shows the new sentence; typing a word still finds and jumps; / opens the grouped menu; /slow filters; /break shows six presets and /break 1.2 offers 'Pause 1.2 s'; arrows/Enter insert at the last caret in tight form; caret lands after the insert; Esc closes; untested items show 'untested on this model'; inserting while playing shows the stop-playback reason; the log shows 'Inserted tag ...' with no document text; the find row is still hidden on a phone. Pauses: 'First sentence. <break time="2s"/> Second sentence.' makes exactly ONE request and plays a two-second gap; the status bar shows 'Chunk 1: 1 pause added: +2 s'; 2s to 3s then Start Reading makes NO request and the gap is longer; a mid-sentence marker lands on the nearest word gap or shows 'pause 1 skipped: No quiet spot within 0.3 s of the marker.'; the downloaded chunk, joined file and clip editor carry the longer pause; a text without markers behaves as before.

## Open questions

- Whether the provider accepts break decimals (wholeSeconds option exists for a whole-number fallback); after the live break tests, flip HeyGen breaks to 'confirmed' and set breakMode. Tag count is 56 (sum of category lengths 10+5+9+4+13+4+3+8); the owner's note said 55.
- HeyGen free (heygen/heygen-voice-1-turbo:free) ends November 30, 2026.