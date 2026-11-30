# Projects handoff

Version when written: 0.2.145-beta (2026-11-30).

## Goal
Pure, local-only project history for Voice: stable id and title, at most 15 records with eviction, and a Settings drawer card that recalls a project without re-requesting cached audio.

## Decisions
- `projectId` is FNV-1a 32-bit over `cleanText(text)` (the same normalisation as chunking), padded to 8 lowercase hex chars, then `-` and `clean.length.toString(36)`.
- `projectTitle` splits clean text on whitespace, takes the first 8 words, joins with single spaces and caps at 60 characters (59 characters plus `…`).
- `makeRecord.chars` is `text.length` of the stored original text, matching `computeStats`; id and title use cleaned text. `now` is injected and `makeRecord` never calls `Date`.
- Provider and voice are stored as strings (empty for non-strings); a non-positive-integer `chunkSize` is stored as 0.
- `upsertRecord(list, record, forcedId)` has an optional third parameter used only by the collision test to force the same id with a different text. Collision ids get `-2`, then `-3`, and so on.
- A replacement keeps the old `savedAt` and takes the new provider, voice, chunkSize, lastUsedAt, title and chars. Eviction returns `{ id, title }` objects, oldest first.
- Sorting is `lastUsedAt` descending with stable ties; `touchRecord` returns the same array for an unknown id.
- `normalizeList` keeps only records with string id/title/text/provider/voice and finite numeric chars/savedAt/lastUsedAt/chunkSize, then truncates to 15.
- `formatDate` uses local `Date` getters with zero padding; non-finite, out-of-range or non-number input gives `-`.
- Row meta uses `providerLabel(getProvider(providers, record.provider))` and `record.voice || 'default voice'`, joined with middle dots after the local date and `record.chars` count.
- `audio cached n/N` counts derived-key hits, with the clean-text key as a fallback for chunks with pauses; unknown shows `checking...`, an error shows the caught message verbatim. The scheduler derives pauses locally and checks the raw key before speaking (scheduler.js:82-101).
- Recall's prompt uses `total - hit`; an unknown count shows `Cached audio unknown.`, a zero count shows `All audio is cached.`
- `Forget all` with an empty list is disabled with the visible reason `No saved projects to forget.`; the card uses the drawer's `segmented-text-button` family only.
- `newProject()` saves the current text, calls the existing `resetForNewText()`, empties the text and saves the empty text, then notices `New project started. The previous one is in Settings > Projects.` and logs `New project`. It reuses `recallWorkBlocked` for its disabled reason, with new-project wording.
- Clear keeps every reset it had and now saves the current text first when it is not empty. Neither path clears the audio cache.

## Task log
- 2.80b — new pure `src/projectHistory.js`, `tests/projectHistory.test.mjs` and this handoff — DONE — 0.2.140-beta. Not imported by the app; the test import is the wiring proof.
- 2.80c — new `src/projectStore.js` and `tests/projectStore.test.mjs` — DONE — 0.2.141-beta. Separate IndexedDB store; App.jsx untouched, not wired until 2.80d.
- 2.80d — `src/App.jsx` saves on Start Reading, lazy store ref, `projectList`/`refreshProjectList`, plus `tests/projectsWiringSource.test.mjs` — DONE — 0.2.142-beta. No UI, cache, scheduler or settings changes.
- 2.80e — Projects card in the Settings drawer, lazy cached counts, inline confirm for Recall/Forget/Forget all, `resetForNewText`, plus `tests/projectsUiSource.test.mjs` — DONE — 0.2.144-beta. One old import assertion in `tests/projectsWiringSource.test.mjs` updated for the wider import. No cache clear, marker-store change or clip-editor change.
- 2.80f — `newProject()`, a Text panel + icon and a Projects card button, Clear saves the current text first, six appended source tests — DONE — 0.2.145-beta. `resetForNewText` and the shortcuts panel untouched; no CSS rule needed (existing `.icon-btn` and `.project-btn` styles reused).

## Known gaps
- `chars` uses raw text length while the id uses cleaned length; no rule said which, so both are recorded here.
- The `-2` collision suffix is reached only through the test hook, not a found FNV collision.
- `saveCurrentProject` puts the `makeRecord` result; the collision id from `upsertRecord` is not persisted to the store.
- The store caps rows on `put` by `lastUsedAt`; on mount the list is empty until the first save opens the store.
- Real IndexedDB, DOM and audio are still untested here; the card is proved by source scans, not by a running browser.
- `resetForNewText` adds `setChunkNotes({})`: no existing handler reset that state, so this is new behavior.
- `getProvider` falls back to the first provider for an unknown id; the row detects that by id comparison and shows the first provider's label alongside `provider not available`.
- The task text says the + icon is 18px, but the neighbouring icon-row buttons are 16px; the real markup was copied so the button matches, and the mismatch is reported.

## Verified
- `npm test`: 943 pass, 0 fail (2026-11-30, 0.2.145-beta), 6.80 s. Full raw run in the task report.
- `node --check` on `tests/projectsUiSource.test.mjs`: no output, exit 0.
- Dup check prints only the two known false positives (`const chunks`, `const commit`). `handleProviderChange` 34, `handleClearText` 16, `handleDropFile` 37 and `handleSaveSettings` 29 lines; only Clear changed, by the one save line.
- 24 source-scan tests: the original 18 plus six proving both entry points call `newProject`, save-before-clear ordering, no cache calls, the new Clear line, the disabled reasons and the copied icon markup. The test file was appended to only; no existing test was edited.
- Wiring proof: definitions and uses of `newProject` and `newProjectReason` are in `src/App.jsx`; no CSS rule was needed.
- `docs/handoff.md` is stale (names 0.2.140-beta while package.json is 0.2.145-beta); reported, not edited.

## Owner must test live
1. The card lists projects after a Start Reading, newest first, with local date, characters, provider label and voice.
2. `audio cached n/N` matches reality and drops to 0 after Settings Clear cache.
3. Recall with an intact cache starts with zero requests (the Requests counter stays unchanged) and Start Reading plays from the cache; recall after a cache clear warns about the request count.
4. Recall is blocked while playing and while the clip editor is open, with the visible reason; Esc, Keep and an outside click cancel the inline confirm.
5. The lookahead and daily limit stay as they were; Forget keeps audio; markers reappear in the clip editor for a fully cached recalled project.
6. Phone layout: rows wrap, buttons keep the 44px tap target, nothing overflows; the drawer does not lag with 15 projects.
7. Press Start Reading with a text, then check in DevTools Application that `voice-projects` holds one record. Press Start Reading again with the same text; the count stays 1. Empty text or no key saves nothing. The status bar shows `Saved project: n characters`.
8. The + button saves the current text and leaves the editor empty; the old text is in Projects and recallable with zero requests. Clear also saves. Both New project buttons are disabled with the exact reason while playing and while the editor is open. The Requests counter never changes during recall or New project.
