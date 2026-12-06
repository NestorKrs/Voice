# Provider groundwork (read-only, batch 20261206-2 task 1)

Answers a–i, each with file:line and the raw grep. Nothing else changed.

## a) every "openrouter" (case-insensitive) and "ENDPOINT" hit
```
src/speechClient.js:5:export const ENDPOINT = 'https://openrouter.ai/api/v1/audio/speech';
src/App.jsx:2606:  <div className="footnote">1000 needs $10 of lifetime credit purchases on OpenRouter. The app cannot check this.</div>
README.md:3,34,36,38 name OpenRouter (intro, key, privacy, limits).
tests/speechClient.test.mjs:3 imports ENDPOINT; :31 asserts captured.url === ENDPOINT.
ENDPOINT also used at src/speechClient.js:76 (the only fetch call).
```
Only one real endpoint constant; everything else is docs/UI copy.

## b) request body (requestSpeech)
`src/speechClient.js:69` builds `{ model, input, response_format }` (format `pcm` or `mp3`);
`:70-72` adds `voice` when non-empty. POST at `:76` with `Authorization: Bearer <key>`.

## c) API key storage
One slot, not per provider: `voice.apiKey` in `src/settingsStore.js:65-101`
(readKey/saveKey/hasKey/clearKey); read only through `src/wiring.js:1,10`.

## d) isFreeModel enforcement
`src/providers.js:15-16` regex `.../:free$`; enforced in `src/speechClient.js:65-67`
(rejects with `bad_provider`), so only `:free` model ids can be requested.

## e) classifyError OpenRouter dependencies
`src/speechClient.js:8-49`: status codes 400/401/402/403/404/429/5xx and the
`free-models-per-day` substring (`:20`) are OpenRouter-specific; the
`X-RateLimit-Reset` header read at `:110` is OpenRouter-specific too.

## f) daily 50/1000, 20/min, requestCounter
Options at `src/settingsStore.js:1,15` (dailyLimit 50 or 1000) and the buttons at
`src/App.jsx:2586-2606`. `src/requestCounter.js` counts per UTC day only; it assumes
nothing OpenRouter-specific (no per-minute counter exists in code).

## g) provider entry shape
`src/providers.js:9-13` builtin entries: `{id,label,name,model,format,voiceHint,voices,builtin,directives}`;
`normalizeProvider` (`:23-32`) accepts only model+format and rebuilds the rest, so a
custom provider carries NO own URL — every provider uses the single ENDPOINT.

## h) UI texts naming OpenRouter
`src/App.jsx:2606` footnote; `README.md:3,34,36,38`.

## i) optional per-request "instructions" + cache key
Add to settings (`settingsStore.js`), to the body (`speechClient.js:69`), and a
provider flag (`providers.js`). `makeCacheKey` (`src/audioCache.js:1-8`) hashes
`model\nvoice\ntext` via `keyArgs` (`src/wiring.js:17-19`); instructions MUST join
that string or a changed instruction would serve stale cached audio.

## PROPOSAL (max 15 lines)
A provider entry for another API needs: `baseUrl`, `authHeader` (scheme+key),
`bodyMap` (model/input/voice/format field names), `responseType` (bytes vs json),
`errorMap`. Smallest first step: add optional `baseUrl`/`authHeader`/`bodyMap`
fields to the provider object, thread `provider.baseUrl` into `requestSpeech`'s
single fetch, and keep the OpenRouter defaults when the fields are absent. No UI
change, no new dependency; cache key already includes the model, so a new base URL
with the same model would still collide — include baseUrl in the key in that step.