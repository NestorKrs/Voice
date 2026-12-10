# Local model plan (first engine: Kokoro-FastAPI)

## Decisions and the code line each one touches
- First engine: Kokoro-FastAPI, CPU image, on the GL75, bound to 127.0.0.1:8880, reached from the P75 with `ssh -N -L 8880:127.0.0.1:8880`. OpenAI-style POST /v1/audio/speech and GET /v1/audio/voices.
- One endpoint: src/speechClient.js:5 ENDPOINT is the only URL the speech path uses (the request at :76). A local engine replaces that constant, not the call sites.
- Authorization: src/speechClient.js:79 sends `Authorization: Bearer ${key}`. That key is the OpenRouter key from Settings and must never be sent to the local server; a local request sends no Authorization (or a local dummy) and never reads the OpenRouter key.
- :free check: src/providers.js:16 requires the model ID to end in :free. A local provider has no OpenRouter model ID, so it needs an explicit exception; AGENTS.md allows only :free models and the owner must approve it before any code.
- Cache key: App.jsx builds it from text/voice/provider in the getBytes closure (around 2031-2037). A local engine must include its base URL and voice/model so a cached OpenRouter clip is never served as a local one.
- Request counter and daily cap: the "Requests: x / y" pill and cap live with services (App.jsx:2463-2465). Local requests must not count; only OpenRouter calls increment it.
- OpenRouter-only error handling: speechClient.js:66 and the retry rules in AGENTS.md assume OpenRouter statuses. A local server needs its own status/message mapping and no OpenRouter retry.
- Delivery tags: providers.js:10-12 mark tags/breaks unknown or confirmed. A local engine is unsupported for tags; <break> pauses stay app-made (pauseApply.js / scheduler) and are never sent as engine breaks.

## Owner decision needed before any code
AGENTS.md allows only :free models. A local provider needs an explicit exception (one line in AGENTS.md or a setting that bypasses the :free rule). Nothing here changes that yet.

## Not proven
CORS headers of the Kokoro server; browser permission from the hosted site (mixed content if the app is served over https); voice quality; speed on the GL75 (CPU, quantisation, batch size); whether Kokoro-FastAPI exposes /v1/audio/voices in the shape the app expects.

## Proposed later tasks (max 4, named files)
1. src/speechClient.js + src/providers.js: local endpoint/provider path, no OpenRouter key, :free exception behind one owner-approved flag.
2. src/App.jsx + src/speechClient.js: cache key and counter split so local requests are uncounted, delivery tags marked unsupported.
3. src/MixerPanel.jsx + src/App.jsx: load the voice from the local engine through the same loadMixerVoice path, so the Mixer adds no speech code.
4. tests/speechLocalSource.test.mjs + tests/speechLocal.test.mjs: pure tests for URL/key/counter rules with mocked fetch; no live requests.