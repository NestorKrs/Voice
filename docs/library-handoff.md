# Tag library handoff

Goal: a top-bar "Tag library" button opens a panel to hear a pre-recorded sample of every delivery tag, per voice, and insert a tag into the text. Samples are static audio, so playing them makes NO speech request and never touches the Requests counter.

## Decisions

- Static inputs live in `public/library/` (not in git): `manifest.json` and `<voiceId>/<slug>.mp3`, served at the library root.
- The library root is computed by `libraryRoot({ baseUrl, origin, override })` in `libraryModel.js`: default `new URL("../library/", origin + baseUrl)`; override is a path starting with "/" (resolved against origin) or an absolute http(s) URL; trailing slash added; rejects credentials, non-http(s) schemes, and http on an https origin. `libraryRoot()` is the single source of truth; `loadManifest(root)` and `sampleUrl(root, ...)` both take it.
- `manifest.json` category is a category ID from `TAG_CATEGORIES` (e.g. "emotion"), never the display label. The panel maps each id to a short tab label (Emotion, Delivery, Sounds, Scenes, Tone) and falls back to the `TAG_CATEGORIES` label for an id without a short name.
- `src/libraryModel.js` is pure (parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState). `src/libraryClient.js` is the only network code: one fetch of `<root>manifest.json`, no key, no headers, no credentials, cached per page load.
- `resolveVoiceId(manifest, prefs)` returns prefs.voiceId when visible under prefs.gender, else the first visible voice id, else "" only when no voices for that gender.
- `rowState({ tag, voiceId, root, playing, reading })` returns { playDisabled, playReason, insertDisabled, insertReason }. Play is disabled ONLY when voiceId is empty ("Choose a voice.") or the tag has no file for voiceId ("No sample for this voice."); Play is NEVER disabled by reading or another sample playing. Insert is disabled only while reading ("Stop playback to edit the text.").
- `normalizeLibraryPrefs` never throws and never drops a valid voiceId/gender/category because root is invalid.
- `src/LibraryPanel.jsx` owns ONE shared `Audio` element (no `crossOrigin`); Insert reuses the slash-menu path (`insertSlashItem`) at the caret with the teal flash. Prefs persist in localStorage key `voice.library`.
- **Layout (2.94e, supersedes 2.94c placement details):** the library renders inline inside the Reader, replacing the chunk list, Download card and Editor card while `library-open`. Width: Text panel two thirds, Reader one third (desktop only; the swapped-order variant mirrors it; phone block untouched). Toolbar never shrinks: row 1 voice select + search, row 2 gender and category text tabs (flex-wrap, no overflow-x, no fixed height; active tab teal with a 2px underline). The list is the only scrolling element; the footer never shrinks. Close is right-aligned in the Reader head with the same class/hover as the clip editor's Close. Row: the whole row is the click/Enter/Space target calling `playTag`; a decorative aria-hidden 28px play/stop span (not a button) plus Insert sit in one right group; Insert stops propagation; the sentence wraps and stays selectable; a no-file row is aria-disabled with its reason. Footer: "Samples: <url>" and a folder icon button (aria-label "Change samples location") replacing the Change text button; the edit mode stays.
- Panel-level state under the toolbar: loading ("Loading samples..."), manifest failure (its reason), no voices after the gender filter ("No voices match this filter.").
- Exact failure messages (panel and status bar): manifest HTTP "Samples not found (HTTP <status>) at <root>manifest.json."; fetch "Could not reach <root>. If the library is on another domain, that server must allow this page (CORS)."; play "Sample failed to play (<MediaError message or code>) from <url>."

## Manifest shape

`{ version: 1, provider, generated, voices: [{ id, label, gender, clips }], tags: [{ id, category, tag, sentence, note?, files: { [voiceId]: "<voiceId>/<slug>.mp3" }, durationMs: { [voiceId]: n } }] }`. Tags are in sample order.

## How the owner builds the library

```
node tools/library/build-manifest.mjs --src ~/Work/Voice-library/zips --samples ~/Work/Voice-library/samples.txt --voices ~/Work/Voice-library/voices.json --notes ~/Work/Voice-library/notes.json --out ~/Work/Voice-library/out
```
Then copy `out/` into `public/library/` (manifest.json plus the per-voice folders).

## Task log

- 2.94a DONE 0.2.162-beta: new libraryModel, libraryClient, LibraryPanel; top-bar button; App.jsx/App.css wiring; tests.
- 2.94b DONE 0.2.163-beta: fixed library root; configurable override; exact failure messages; libraryRoot single source of truth; tests.
- 2.94d DONE 0.2.164-beta: fixed Play buttons grayed out (resolveVoiceId, rowState); panel-level blocking messages; tests.
- 2.94c DONE 0.2.165-beta: moved library into the Reader section (inline, library-open width override, no fixed positioning/click-away).
- 2.94e DONE 0.2.166-beta: layout polish — Text 2/3 + Reader 1/3 (swapped-order variant), right-aligned Close, two-row wrapping text-tab toolbar with short category names, whole-row play target with a decorative play icon, folder-icon footer; tests/libraryLayoutSource.test.mjs.

## Known gaps

- Samples are untested live in Brave until the owner copies the library into public/library.
- The manifest is fetched once per page load; a rebuild needs a reload.
- Cross-origin library override requires CORS headers on the remote server.

## Verified

- All 1115 tests pass (npm test).
- node --check passes on the changed .mjs test; .jsx/.css cannot be compiled here, so the owner's vship build is the real check.
- Duplicate const check: only the known false positives (chunks, commit).
- Wiring proof: every new control is defined and used in the same file (playTag row handler, insertTag stopPropagation, folder-icon edit toggle); the library Close is in the Reader panel-head with close-editor-btn.

## Version when written

0.2.166-beta (2026-12-02)

## Owner must test live

1. Library open: the Text panel takes two thirds, the library one third; swapped order mirrors it; the text stays usable.
2. Close sits at the right edge of the Reader head and closes it.
3. Voice select and search on one row; gender and category tabs below, subtle, wrapping onto a second line when narrow, nothing clipped; active tab has a teal underline.
4. A click anywhere on a row plays (Requests unchanged), a second click stops, another row switches; Enter and Space on a focused row do the same; a no-sample row does nothing and shows its reason.
5. Insert puts the tag at the caret and flashes it, never plays, disabled with its reason while reading.
6. Play/stop icon and Insert sit together at the right; the sentence wraps; the note shows in the accent colour.
7. Footer: "Samples: <url>" with the folder icon next to it; the icon opens the edit mode with Save and Reset; a long URL truncates before the icon moves.
8. Phone width 360px: no overflow, 44px targets, tabs wrap.
9. Clip editor, slash menu, selection speaker, shortcuts panel unchanged; vship prints Found 0 warnings.
