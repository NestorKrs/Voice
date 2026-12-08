# Mixer duck alignment diagnosis (batch 20261208-11 task 1, read-only)
Owner symptom: with Duck on, music gets LOUDER when voice gets louder. Intended: music sits at reduced level where voice speaks, never louder than Duck off at any sample, live and export; Duck off changes nothing. Audible behaviour cannot be proven here; maths and call sequences only. FAILING TESTS baseline below.

## Baseline
`npm test` (0.2.211-beta): tests 1638, suites 4, pass 1638, fail 0, cancelled 0, skipped 0. Failing test names: none.

## K1 plan effect and duckEnvRef
Raw: `import { duckEnvelope } from './mixDuck.js';` MixerPanel.jsx:8; `const duckEnvRef = useRef(null);` :47; `duck = duckEnvelope(voice.samples, voiceInfo.rate);` :473; cache `{ samples: voice.samples, rate: voiceInfo.rate, env: duck }` :474; passed `duck,` to buildMixPlan :482, `engine.setPlan(plan)` :485.
Answer: voice.samples is the mono Float32Array from loadMixerVoice (App.jsx loadEditorAudio toMono, samples/rate returned) at voiceInfo.rate — the same buffer the engine loads at MixerPanel.jsx:438 and plays; raw voice BEFORE voiceGain (gain is only a graph node, mixEngine.js:54,111) and before any other processing found in code. Mono (toMono), same length and rate as played voice: PROVEN by App.jsx:2064ff + :473.

## K2 pure module (real mixDuck.js, /tmp script run then deleted; rate 44100, 8 s, sine amp 0.5 in [2,3) and [5,5.5))
Raw output: frameSize 441 frames 800 DUCK_FRAME_MS 10; t0=1, t1=1, t1.9=1, t2=0.8343635201454163, t2.1=0.29905855655670166, t2.5=0.25119081139564514, t3=0.25118863582611084, t3.1=0.25118863582611084, t3.5=0.3990648090839386, t4=0.778928279876709, t4.9=0.9634571075439453, t5=0.810591995716095, t5.25=0.25226855278015137, t5.5=0.251190721988678, t5.6=0.25118881464004517, t6.5=0.778928279876709, t7=0.9186722636222839; min gain 0.25118863582611084 at frame 273 (inside first burst); env length 800*10=8000 ms vs 8000 ms.
Polarity correct? YES — burst gain 0.2512 < silence 1 (mixDuck.js:52 `target = active ? duckLinear : 1`, duckLinear 10^(-12/20)). Time alignment correct? YES — minimum inside first burst, second burst at 5.25 also 0.2523. Length drift? None at 44100 (8000 vs 8000); frameSize = round(rate*10/1000) mixDuck.js:33 so at other rates live scheduling uses frameSize/rate (mixPlan.js:188,192), not the nominal 10 ms.

## K3 live engine (real mixPlan+mixEngine, local fake recording AudioParam calls, /tmp run then deleted)
Raw code: `duckNode.gain.setValueCurveAtTime(sched.duck.curve, now, sched.duck.durationSec)` mixEngine.js:158; `const k = Math.floor(position / (frameSize / plan.rate)); const curve = frames.subarray(k);` mixPlan.js:188-189; duration `((curve.length - 1) * frameSize) / plan.rate` :192.
Raw run play@ctx10: duck calls = cancel@10, setValueCurveAtTime t=10 d=7.99 curveLen 800 first 1; mix2.5 -> curveIdx250 value 0.25119081139564514 impliedCtx 12.5000 = expected 12.5000; mix4 -> 0.778928279876709 @14.0000; mix5 -> 0.810591995716095 @15.0000; mix5.25 -> 0.25226855278015137 @15.2500.
Raw run seek5 play@ctx20: setValueCurveAtTime t=20 d=2.99 curveLen 300 first 0.810591995716095 (the K2 value at mix 5.0); mix5.25 -> curveIdx25 value 0.25226855278015137 impliedCtx 20.2500 = expected.
Answer: YES for a call at mix time m the scheduled ctx time is ctxStart + (m - position) (to the 10 ms frame grid, first point is frames[floor(position/frame)]); engine gain at mix2.5 = 0.25119 and at mix4.0 = 0.77893, both equal K2. Music offset never enters (mixPlan duckSchedule :184-193 has no musicStart term).

## K4 audio graph
Raw: `duckNode = ctx.createGain()` mixEngine.js:51; `musicGain.connect(fadeNode); fadeNode.connect(duckNode); duckNode.connect(master);` :55-57; fades cancel/schedule only fadeNode.gain :146,152-154; music volume only musicGain.gain :112; duck cancel/curve only duckNode.gain :147,158,160.
Answer: duck automation is on its OWN node (gain3 of 5 created :48-52); no other automation shares its AudioParam; chain is source -> musicGain -> fade -> duck -> master, so values MULTIPLY (series GainNodes), duck never replaces fades/musicGain. Master -> limiter compressor :59-67 is after the sum.

## K5 export (mixCore.js)
Raw: `const env = duck && hasMusic ? duckEnvelope(voice, rate, duckOptions) : null;` :33; `const duckGain = env ? gainAtSample(env, i) : 1;` :58 with i the OUTPUT/voice-timeline index; `const scale = musicGain * fadeInGain * fadeOutGain * duckGain;` :59; music index m from `clipPos = i - musicStartSamples` :45, loop wrap :50.
Answer: per-sample via gainAtSample(env, i) (interpolated, mixDuck.js:63-73) in VOICE timeline — musicStartSec shifts only the music sample m, never the duck index i; trimmed music is simply the buffer passed in (length follows musicChannels :28), loop wraps m only. Same alignment as live.

## K6 pure invariant (real mixCore, /tmp run then deleted; voiceGain 0, music 0.3 const, burst [200,400) at rate 1000)
Raw: max |ducked|-|unducked| = 0 at sample 0; ducked[300]=0.09175700694322586 unducked[300]=0.30000001192092896; ducked[100]=unducked[100]=0.30000001192092896.
Answer: invariant holds (max diff <= 0) and ducked is strictly smaller inside the burst.

## Root causes
A polarity inverted: NOT THE CAUSE — K2 burst 0.2512 < silence 1 (mixDuck.js:52), K6 ducked 0.0918 < unducked 0.3 in burst.
B envelope time-shifted/stretched: NOT THE CAUSE — K2 min inside burst and 8000=8000 ms; K3 curve point for mix m at ctxStart+(m-position) for play@0 and seek@5.0 (mixPlan.js:188-192, mixEngine.js:158).
C automation conflicts on one node: NOT THE CAUSE — duck has own GainNode in series (mixEngine.js:51,55-57); fades on fadeNode :146-154, music volume on musicGain :112, duck curve only :158.
D envelope from wrong buffer: NOT THE CAUSE — K1: duckEnvelope(voice.samples, voiceInfo.rate) MixerPanel.jsx:473, the mono played buffer at its rate, raw before voiceGain, cached by identity :469-474.
E anything else the code proves: UNPROVEN — no code path found that raises music gain with voice level; audible/live behaviour (incl. the master DynamicsCompressor limiter mixEngine.js:59-67, which acts on voice+music sum after ducking) cannot be proven in this sandbox. UNPROVEN here, owner live test decides.

## Proposal
1. No code change proven necessary: A-D are NOT THE CAUSE in code, measurements and fake-context call sequences.
2. Task 2 therefore SKIPPED for code; add the pure invariant tests (mixDuckAlign) that pin K2/K6 so a future regression fails loudly.
3. Owner live-tests Duck on/off A/B from the same start (and from mid-play/seek): if music still rises with voice in the browser, capture the exact moment/position and settings — the cause is then browser-side UNPROVEN E, not any line above.
</content>
