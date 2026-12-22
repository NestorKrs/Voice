# Models panel diagnosis — batch 20261222-2 Task 1 (read-only)

Only file created: docs/models-panel-diagnosis-2.md. Nothing else changed.
npm test baseline (unfiltered): pass 2658, fail 0, suites 10, version 0.2.367-beta.

Owner symptom (live on 0.2.366-beta): clicking in the model selector does nothing, and a
read failed with "HTTP 400: Reference not found" while the button said "Fish Audio ·
Custom ID" and the HeyGen tab was open.

## Browser check
Built with `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` (exit 0)
and drove the app at http://127.0.0.1:4173/voice/app/ with the OpenRouter speech route
mocked to 400 {"error":{"code":"not_found","message":"Reference not found"}}. Idle state was
reached; playing/paused/failed could not be driven headlessly (the mocked audio does not
decode through the engine), so those state rows are NOT RUN below and are proven from code
instead.

Observed: tab labels Fish 2.1, Fish 3, HeyGen, Kokoro; row counts Fish 3 / Fish 3 / HeyGen
10 / Kokoro 0; picking Selene saved {"provider":"fish","voice":"b347...","voices":{"fish":"b347..."}}
at once and the button label became "Fish 2.1 · Selene ▾"; a typed Custom ID entered via
Enter was saved at once ("Fish 2.1 · Custom ID ▾"); an empty ID via Enter was not saved;
there is no Confirm button. After Narrate with a mocked 400 the panel showed "Stop playback
to change the voice." and its rows were disabled. Picking "vincent" on the HeyGen tab saved
{"provider":"fish","voice":"vincent"} — a HeyGen voice under the Fish provider — and the
"In use" mark never appeared for any row.

## Causes
C1 PROVEN — rows disabled while paused too. App.jsx:2723 passes
isBusy={playerState.status === 'playing' || playerState.status === 'paused'} and
ModelsPanel.jsx:17-18 set disabled = isBusy, so paused rows never answer clicks.
Point 1: disabled only while playing.
C2 PROVEN — provider tabs disabled while busy. ModelsPanel.jsx:42 renders
disabled={disabled} on each tab with an !disabled guard; point 2: tabs always clickable.
C3 PROVEN — Custom ID confirms on Enter only, no confirm button. ModelsPanel.jsx:55-57;
point 5: a text box with a confirm button, nothing saved until a non-empty ID is confirmed.
C4 PROVEN — no invalid-pair repair on load. settingsStore.js:12-13,22 copy any stored
voice string into voices[provider] and settings.voice; a label text or another provider's
named voice is kept and later sent -> HTTP 400 "Reference not found". Point 6: replace on
load by the provider's default, keep a typed custom ID.
C5 PROVEN — the provider id sent on pick is always undefined. ModelsPanel.jsx:26 passes
tab.id but tab is the provider id string (line 5), so tab.id is undefined; handleProviderChange
(App.jsx:508) then falls back to providers[0] (Fish). Every pick saves under Fish whatever
tab is open (matches the live "vincent saved under fish" observation), and modelInUse at
ModelsPanel.jsx:34-35 never matches, so the "In use" mark never appears (observed).
C6 UNPROVEN — click blocked by an overlay. No pointer-events block or overlay element was
found in App.jsx or ModelsPanel.jsx; only the browser can prove it, and idle clicks were
observed to work once the provider id is fixed.

## Files to change
- src/App.jsx — pass playing-only as isBusy (C1); repair invalid stored (provider, voice)
  pairs on load using a modelsModel.js validator (C4).
- src/ModelsPanel.jsx — tabs always clickable (C2); onPick(tab, ...) not tab.id (C5);
  modelInUse(tab, ...) so the In use mark appears (C5); Custom ID text box with a Confirm
  button that saves only a non-empty typed ID (C3).
- src/modelsModel.js — voice-validity and stored-pair repair helpers (C4).
- tests/modelsModel.test.mjs — validity/repair tests per point 6 (new).
- tests/modelsPanelSource.test.mjs — source-scan tests for C1-C5 wiring; retarget the
  empty-Custom-ID assertion to the confirm-button shape.
