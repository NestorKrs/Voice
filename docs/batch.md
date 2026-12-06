Batch ID: 20261206-2
Status: DONE 0.2.183-beta 2026-12-06

## Task 1: provider groundwork (read-only)
Only file created: docs/provider-groundwork.md (max 60 lines). Change nothing else.
Answer a to i, one line each with file:line, paste the raw grep for each:
a) every hit of "openrouter" (case-insensitive) and "ENDPOINT" in src, tests, index.html, README.md.
b) where the request body is built (requestSpeech) and which fields it sends.
c) how the API key is stored and read (wiring.js, settingsStore.js): one slot or per provider?
d) where isFreeModel is enforced and exactly what it blocks.
e) which parts of classifyError depend on OpenRouter-specific strings or status codes.
f) where the 50/1000 daily options and the 20 per minute limit are defined; what in requestCounter assumes OpenRouter.
g) the provider entry shape in providers.js; what loadCustomProviders/saveCustomProviders already allow (does a custom provider carry its own URL?).
h) which UI texts name OpenRouter.
i) where an optional per-request "instructions" string would have to be added (settings, request body, provider flag) and which inputs makeCacheKey uses. The instruction must be part of the cache key, or cached audio would ignore a changed instruction.
Then write the file with the answers and a section marked PROPOSAL (max 15 lines): what a provider entry needs for another API (base URL, auth header, body mapping, response type) and the smallest first step.

## Task 2: mixer orient (read-only)
Only file created: docs/mixer-plan.md (max 60 lines). Change nothing else.
a) exports of src/mixCore.js, mixDuck.js, mixEngine.js, mixLoad.js, mixPlan.js; prove none is imported by the app (grep the module path, not the bare name).
b) how the clip editor opens in the Reader: the App.jsx state, handlers and JSX names (grep).
c) what a Mixer panel needs in App.jsx: state, open/close, which audio it takes, which save/export path to reuse.
d) a split into at most 6 later tasks, each at most 2 files and about 100 added lines; mark pure module + tests versus UI wiring; give the order.
e) risks: MAX_MIX_VOICE_SECONDS versus MAX_EDIT_SECONDS, memory, and which editor-mode CSS rules a Mixer panel must reuse or exclude.
f) src/clipTime.js: is it imported by src now? Typed cut times were removed from the editor in 0.2.124 (check CHANGELOG). One line.

## Task 3: audit leftovers (code)
Files: src/App.jsx, src/playerEngine.js, src/speechClient.js, tests/auditLeftoversSource.test.mjs (new).
Grep each item first. If its end state already holds, mark it SKIPPED with the raw grep.
3a) handleReadSelection: the blob URL made with createObjectURL must also be revoked when audio.play() throws. Add the revoke in the catch only if missing.
3b) grep "saveText(" in App.jsx. When it returns false, call logEvent and setNotice with: Could not save the text in this browser (storage full or blocked). Use a ref so this fires only when the result changes from success to failure; clear it on success.
3c) add aria-label="API key" to the input with class api-key-input; add aria-label="Load file" and aria-label="Clear text" to the two icon buttons in the Text panel. Leave their title attributes unchanged.
3d) src/playerEngine.js: collapse the if/else whose two branches both reduce PLAY, and delete the empty if block and its leftover "fix" comment. Behaviour must not change; the existing playerEngine tests must still pass.
3e) src/speechClient.js: replace the triple ternary that returns resetAt in every branch with plain resetAt.
Test: tests/auditLeftoversSource.test.mjs, source scans for each item that was changed. Each assertion must be able to fail.

## Task 4: memoize chunks and stats (code)
Files: src/App.jsx, tests/perfMemoSource.test.mjs (new).
Step 0: grep "chunkText(" and "computeStats(" in App.jsx; grep the lines that mutate chunks (push, splice, sort, reverse). If chunks is mutated anywhere, STOP.
Wrap each call in useMemo. The deps are exactly the text and chunk-size values the call already reads. Every dep must be declared above the useMemo; if one is declared below, STOP.
Do NOT debounce the find box and do NOT defer the text (measured cost is under 1 ms at 1,000,000 characters).
Test: scan that both calls sit inside useMemo with array deps containing the text value.

## Task 5: README (docs only)
File: README.md.
5a) The bullet "the selection speaker icon is off on phones": grep CHANGELOG.md and the 768px block in src/App.css for sel-speaker. Rewrite the bullet to say only what is true.
5b) Under Limits add one line: About 100,000 characters (50 pages) fit in one free 50-request day at the default 2000-character chunk size; the chunk size maximum is 5000 and the app enforces no per-request character limit.
Verify 5b with grep: chunk max in settingsStore.js, no 10000 check in speechClient/scheduler/textPipeline/wiring.

## Task 6: handoff [ALWAYS] (docs only)
File: docs/handoff.md, rewritten whole, max 80 lines, every AGENTS.md heading. Prove the limit with wc -l.
Include: the real npm test count; this batch's tasks marked DONE, SKIPPED or NOT RUN; the CHANGELOG version-range check from 0.2.176 to package.json (a gap in the middle counts as a finding, report it, do not fix it); pointers to docs/provider-groundwork.md and docs/mixer-plan.md; known gaps; the owner's live-test list.
Live-test list for this batch: paste 150,000 characters and play a few chunks (no lag on the progress ticks); a failed selection read leaves no leaked URL; Load, Clear and the API key field have accessible names; the text-save notice cannot be tested easily, so list it as unverified.
READY TO COMMIT must give a separate git add line for docs/batch.md, docs/handoff.md, docs/provider-groundwork.md and docs/mixer-plan.md, because vship does not stage them.
