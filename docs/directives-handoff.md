# Directives handoff

Goal: let the owner insert delivery tags ([slowly]) and break tags (<break time="1.2s"/>) into the text, normalize loose breaks, chunk without splitting inside a directive, and expose spoken-text helpers for the highlight and clip names.

Version when written: 0.2.161-beta

## Decisions

- Break tags are stored tight: `<break time="1.2s"/>` (no space before `/>`), comma decimals become dots, at most 3 decimals, no trailing zeros.
- Provider-aware capability flags (which model supports tags vs breaks) are a later task; the modules here are provider-agnostic.
- The chunker must never split inside a directive: safeSplitIndex moves an interior index to the range start.
- Tags are stripped for alignment and highlight via stripWithMap, which returns an index map back to the original text.
- Clip names and highlight read the spoken text (stripDirectives / hasSpeakableText), never the raw tags.
- Insert controls are a / command menu inside the find-in-text input.
- pauses are app-made: the marker is removed from the request, the raw audio is cached under the clean text, the derived audio is cached under the chunk key; a pause adds its seconds on top of the natural pause; a mid-sentence marker snaps to the nearest quiet gap within 0.3 s or is skipped with a reason; no extra requests.

## Task log

- 2.50b DONE 0.2.78-beta: new pure src/directives.js and src/deliveryTags.js with tests; not imported by the app yet.
- 2.51a DONE 0.2.79-beta: per-provider directives field and directiveSupport in src/providers.js; TAGS_TESTED_ON set; tags tested on heygen/heygen-voice-1-turbo:free.
- 2.52a DONE 0.2.80-beta: new pure src/slashMenu.js (BREAK_PRESETS, parseSlashInput, moveHighlight) builds the / command menu from directiveSupport flags, with tests; not imported by the app yet.
- 2.52b DONE 0.2.81-beta: slash menu wired into the Text panel find row (src/App.jsx, src/App.css); new tests/slashMenuSource.test.mjs.
- 2.52c DONE 0.2.82-beta: slashContext(text, caret) added to src/slashMenu.js with appended tests; not used by the app yet.
- 2.60b DONE 0.2.83-beta: new pure src/pauseMarkers.js (extractPauses, hasPauses, stripForRequest) with tests; not imported by the app yet.
- 2.61a DONE 0.2.84-beta: chunkText protects tags and breaks with private placeholders while splitting, restores them byte for byte, and merges chunks with nothing speakable; text without directives is unchanged.
- 0.2.85-beta: the / menu renders inside the Text panel find row, so its absolute CSS anchor is the row; placement regression test added.
- 0.2.86-beta: the / menu starts with category buttons; clicking one shows that category's tags as a grid, typing filters across categories, arrows/Enter work on tabs and buttons.
- 2.61b DONE 0.2.87-beta: speech errors show the HTTP status; Resume does not re-send a chunk rejected with HTTP 400 unless text, voice or provider changed (note shown, no request).
- 0.2.88-beta: typing / at a line start in the Text editor opens the same menu and replaces the command in place; inserted tags scroll into view and flash teal for 3 s.
- 2.60c DONE 0.2.89-beta: alignTimeMap additively returns pairs (matched break offset and silence seconds) and indexToTime (inverse of timeToIndex by bisection); ok:false results carry pairs [] and indexToTime null.
- 0.2.90-beta: the / menu opens wherever a slash is typed in the Text editor, stays visible in fullscreen and on phones, and sizes tag buttons to their own text.
- 2.60d DONE 0.2.91-beta: new pure src/pauseApply.js (mapPausesToSpoken, applyPauses) maps pauses to the spoken text and inserts their seconds; a pause adds its seconds on top of the natural pause; mid-sentence markers snap to the nearest quiet gap within 0.3 s or are skipped with a reason; not wired yet.
- 2.60e DONE 0.2.92-beta: the scheduler takes an optional pauses config (prepare/derive/onReport); raw audio is cached under the clean text, derived audio under the chunk key, a changed pause value costs no request; without the config nothing changes.
- 2.60f DONE 0.2.93-beta: pauses wired into src/App.jsx (deriveChunkAudio, handlePauseReport, pauseNotes, selection read); raw cached under the clean text, derived WAV under the chunk key; new tests/pausesWiringSource.test.mjs.
- 2.60g DONE 0.2.94-beta: the highlight map (buildChunkMap) and the clip editor align on the spoken text via stripWithMap/stripDirectives; new tests/spokenTextSource.test.mjs.
- 2.84a DONE 0.2.154-beta: a derived-key miss with the raw audio cached under the clean key derives from those bytes (zero requests) and caches under the chunk key, and handleStart resets the player and pause state when the chunk texts changed; new tests/startResetSource.test.mjs and one appended scheduler test.
- 2.85b DONE 0.2.155-beta: the delivery tag list in src/deliveryTags.js replaced with HeyGen's official tags (Emotion, Delivery, Acoustic event, Scenario, Tone; 58 tags); RETEST_TAGS emptied; deliveryTags and slashMenu tests updated for the new list and count.
- 2.86a DONE 0.2.156-beta: slashContext returns null for a slash inside a break tag (a "<" before it with no ">" between), a slash followed by ">", a slash glued to a word or URL, or a query with "<", ">", '"'; Enter in the Text editor passes through when the menu has no highlighted entry (App.jsx); appended slashMenu tests.
- 2.92a DONE 0.2.161-beta: Stop keeps the chunk (player index unchanged, position 0); the Text panel returns to the editor scrolled to that chunk with the caret set and no focus, so tags and breaks can be inserted in any chunk after Stop; Start Reading begins at the first chunk whose text changed since the last run, or the stopped chunk when nothing changed, via a new scheduler playhead option, so earlier unchanged chunks are never requested.

## Known gaps

- Derived audio is WAV so the cache is bigger, and old derived entries stay until the cache is cleared.
- A derived-key miss now derives from the raw bytes cached under the clean key (zero requests); untested live in Brave (2.84a).
- The tag list is data only; the request path is unchanged and still sends any [tag] verbatim.
- npm test: 1019 pass, 0 fail (2026-12-01, 0.2.161-beta).
- After Stop the Text panel scrolls to the stopped chunk only when the chunk is found in the raw text; otherwise it logs 'Could not locate chunk n in the text' and leaves the view (2.92a), untested live in Brave.
- The / menu no longer opens on a break tag's "/" or a slash inside a word/URL; untested live in Brave (2.86a).

## Owner must test live (desktop Brave)

- Placeholder shows the new sentence; typing a word still finds and jumps; / opens the grouped menu; /slow filters; /break shows six presets and /break 1.2 offers 'Pause 1.2 s'; arrows/Enter insert at the last caret in tight form; caret lands after the insert; Esc closes; untested items show 'untested on this model'; inserting while playing shows the stop-playback reason; the log shows 'Inserted tag ...' with no document text. Pauses: 'First sentence. <break time="2s"/> Second sentence.' makes exactly ONE request and plays a two-second gap; the status bar shows 'Chunk 1: 1 pause added: +2 s'; 2s to 3s then Start Reading makes NO request and the gap is longer; a mid-sentence marker lands on the nearest word gap or shows 'pause 1 skipped: No quiet spot within 0.3 s of the marker.'; the downloaded chunk, joined file and clip editor carry the longer pause; a text without markers behaves as before.
- Tags: type / and see five categories with the new tags; insert [firm]; Start Reading; a tag with a comma such as [deadpan, dry humor] is sent in the request and does not break pauses.

## Open questions

- Tag count is 58 (sum of category lengths 15+20+12+3+8), HeyGen's official list.
- HeyGen free (heygen/heygen-voice-1-turbo:free) ends November 30, 2026.
- tags were tested on heygen/heygen-voice-1-turbo:free.