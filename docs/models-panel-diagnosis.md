# Models panel diagnosis — batch 20261222-1 Task 1 (read-only)

Only file created: docs/models-panel-diagnosis.md. Nothing else changed.

## M1 — Top bar model dropdown and voice name
- Markup: src/App.jsx:2532 `<select className="provider-select" ...>` with providers mapped; :2535 `<span className="topbar-voice" title="Voice">{voiceLabel(provider, settings.voice)}</span>`.
- Classes: provider-select (CSS src/App.css:275-277), topbar-voice.
- Handler: handleProviderChange at src/App.jsx:516-547 — saves provider + voice:undefined immediately via saveSettings, reloads settings, cancels the scheduler, resets to idle, stops the player engine, clears the highlight map, pause/chunk notes, the selIcon and selection audio, sets the provider notice.
- Disabled: switchLocked (schedState.state === 'generating', App.jsx:434); title 'Wait for Stop'; the select's disabled prop at :2532.
- Tests pinning it: tests/readerIdleSource.test.mjs:57-60 (topbar-voice once, voice name in top bar); tests/quietMessagesSource.test.mjs:57 (`.provider-select:focus-visible`); tests/mixerVideoDockSource.test.mjs:217 (`.topbar` presence).

## M2 — Settings Provider and Voice controls
- Card: src/App.jsx:2781-2844 (settings-card): Provider segmented picker (TextToggle ×4: fish/fish-s3/heygen/kokoro at :2785-2820) and the Voice row (:2824-2844: select with Random (chunk) + named voices + Custom ID..., custom text input, plain-name select branch).
- State: voiceInput :159, voiceCustom :160, kokoroVoices :161; providers :411, provider :412, kokoroVoiceList :416, voiceList :417, namedVoices :418, plainVoices :419, voiceIsNamed :420, voiceIsCustom :423, voiceSelectValue :424.
- Apply at once: provider change via handleProviderChange (:516) saves immediately and resets the player/scheduler. Voice: handleVoiceSelect :991-998 only flips custom mode / stores the value; the voice id is committed by handleSaveSettings :965-988 together with chunkSize, lookahead, dailyLimit.
- Random = empty stored voice (voiceLabel returns 'Random', providers.js:97); Custom ID = id matching no listed voice (providers.js:101); plain names (HeyGen strings) keep a select bound to voiceInput.
- Kokoro voices are fetched from the local server when Kokoro is selected (App.jsx:437-452, fetchKokoroVoices); errors set jobError.

## M3 — Provider/voice change: loaded audio, player, scheduler, highlight
- handleProviderChange (:516-547): cancelScheduler(), resetSchedToIdle(), playerEngineRef.current.stop(), mapRef.current.clear(), setPauseNotes({}), setChunkNotes({}), setSelIcon(null), stopSelectionAudio(), notice 'Provider: ... Press Narrate to continue.'
- handleSaveSettings (:965-988): when not generating, cancelScheduler() + resetSchedToIdle() + cleared notes; when generating, 'Settings saved. They apply on the next Narrate.'
- The audio cache is NOT cleared by either path (no cache.clear in either body). The cache key includes provider+voice (wiring.js makeKey), so old audio simply stops being requested.

## M4 — Voice list source per provider
- src/providers.js:9-14 BUILTIN_PROVIDERS: fish voices [{name:'Selene', id:'b347...'}], fish-s3 [{name:'Selene', id:'b347...'}], heygen 10 plain names (nadine...vincent), kokoro voices:[] with local: true and baseUrl http://127.0.0.1:8880.
- Kokoro list comes from fetchKokoroVoices() (src/kokoro.js) into the kokoroVoices state when provider.id === 'kokoro' (App.jsx:437-452).
- Custom providers via allProviders(customProviders) (providers.js:58-61), loaded/saved under voice.customProviders (settingsStore).
- No status check is needed for the static lists; the kokoro fetch reports failure through jobError/logEvent. UNPROVEN: nothing else gates the list on a status.

## M5 — Right panel head ("Reader", voice name, "Tag Library" subtitle)
- src/App.jsx:2710-2738: panel-head studio-head; reader-head-titles holds <span className="panel-title">Reader</span> (:2719) and the voice name <span className="now" style={{color:"var(--accent)"}}>{voiceLabel(provider, settings.voice)}</span> (:2720); libraryOpen renders <span className="editor-subtitle">Tag Library</span> (:2722).
- libraryOpen state: App.jsx:145, setLibraryOpen. editorOpen/mixerOpen show the edit-title 'Clip editor'/'Mixer' (:2714-2715).
- Close button: :2732-2738 (libraryOpen && !editorOpen).

## M6 — Script panel head markup
- src/App.jsx:2594-2638: section text-panel, panel-head with panel-title 'Script' (:2609), stats (:2610-2614), text-head-right with find controls and the library button (:2615-2638).

## M7 — Tests asserting any of the above
- tests/readerIdleSource.test.mjs:57-60 topbar-voice once + position vs text-head.
- tests/fishVoiceRowSource.test.mjs:25-81 settings voice row (Random (chunk), Custom ID..., custom input, handleVoiceSelect, plain-name select), :73-77 reader header voiceLabel, :80-81 App.css voice-row rules.
- tests/editorHeadSource.test.mjs:23-39 reader-head-titles: edit-title choice, Tag Library subtitle retained, Reader word + reader-head-line kept for the library head.
- tests/clipEditorSource.test.mjs:432-439 editor-subtitle Tag Library + CSS rules.
- tests/quietMessagesSource.test.mjs:57 .provider-select:focus-visible.
- tests/mixerVideoDockSource.test.mjs:217 .topbar presence.
- tests/providers.test.mjs:139-161 voiceLabel unit tests (behaviour unchanged by this batch).

## Baseline
npm test unfiltered: pass 2633, fail 0, suites 10. No failing tests.

## Files to change (exact list for tasks 2 and 3)
- src/App.jsx — remove top bar provider-select and topbar-voice (point 3); remove the settings Provider card and Voice card (point 3); add the teal voice-name button in the Script panel head (point 2); right panel head shows Tag library / Models instead of Reader, no subtitle and no voice name while either is open, unchanged with nothing open (point 1); add modelsOpen state, import and render ModelsPanel (points 4, 7).
- src/App.css — delete CSS that only serves removed markup (.provider-select block, topbar-voice-dependent rules, .drawer .voice-row rules) once grep proves no other use; add styles for the teal head button and the Models panel shell, reusing the Tag library's existing rules where the design says to (point 4).
- src/ModelsPanel.jsx — new component (points 4-9).
- src/modelsModel.js — new pure module: row list, selected row, disabled reason (points 5-7).
- tests/modelsPanelSource.test.mjs — new source test (point 37).
- tests/modelsModel.test.mjs — new behaviour test (point 36).
- Retarget the M7 tests above whose assertions pin removed markup/mechanisms: readerIdleSource.test.mjs, fishVoiceRowSource.test.mjs, editorHeadSource.test.mjs, clipEditorSource.test.mjs, quietMessagesSource.test.mjs, mixerVideoDockSource.test.mjs (name each changed test in the task 3 report).

## Stop conditions
- HALT if the design cannot be met without changing speechClient, scheduler or the audio cache, or without a new dependency: NOT triggered — picking reuses the existing provider/voice reset path (handleProviderChange's cancelScheduler + stop + clears), never clears the cache, makes zero speech requests on open/pick, and needs no new dependency.
- HALT if ModelsPanel already exists in src or tests: NOT triggered — grep found ModelsPanel only in docs/batch.md.
- HALT if any M-anchor is not found exactly once: all anchors found exactly once; no halt.
