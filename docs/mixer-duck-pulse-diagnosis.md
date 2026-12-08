# Mixer duck pulsing diagnosis (batch 20261208-10 task 1, read-only)
Owner symptom: with Duck on, music volume goes up and down "for no reason", sometimes. Intended: music stays ducked across normal gaps between words and recovers gently after a longer pause. Audible behaviour cannot be proven in this sandbox; maths and call sequences only.

## Baseline
`npm test` (0.2.210-beta): tests 1623, suites 4, pass 1623, fail 0, cancelled 0, skipped 0, todo 0. Failing test names: none.

## D1 src/mixDuck.js (whole file :1-68; operative raw lines)
Constants: `export const DUCK_FRAME_MS = 10;` mixDuck.js:3 and `DEFAULT_DUCK = { amountDb: -12, thresholdDb: -45, attackMs: 30, releaseMs: 300, holdMs: 150 }` :5-11 (amountDb/target in dB converted at :34, thresholdDb in dB, times in ms). Frame size `Math.max(1, Math.round((rate * DUCK_FRAME_MS) / 1000))` :27 (441 samples at 44100 Hz).
Voice-active decision (absolute, not relative to peak/average): per frame RMS over that frame's window `const rms = Math.sqrt(sum / (end - start))` :45, then `const loud = rms > 0 && 20 * Math.log10(rms) > opts.thresholdDb` :46 — absolute -45 dBFS (RMS 0.00562). Hold exists: `if (loud) lastActive = i;` :47, `const active = loud || (lastActive >= 0 && i - lastActive <= holdFrames)` :48 with `holdFrames = Math.ceil(opts.holdMs / frameMs)` :33 (15 frames = 150 ms).
Smoothing exists (one-pole): `const target = active ? duckLinear : 1` :49, `const coef = target < prev ? attackCoef : releaseCoef` :50 with `attackCoef = Math.exp(-frameMs / opts.attackMs)` :35 / releaseCoef :36, `const gain = target + (prev - target) * coef` :51, starting prev=1 :39. Output: `frames[i] = gain` :52 in a Float32Array of one gain per frame :29, returned `{ frames, frameSize }` :55 (range duckLinear..1 sounding, 1 = no duck). gainAtSample interpolates: `const pos = sampleIndex / frameSize - 0.5` :62, linear between frames :67 (not nearest; frame k centred at (k+0.5)*frameSize), clamped at ends :63-64.

## D2 live engine
Graph: duckNode is a series GainNode, created `duckNode = ctx.createGain()` mixEngine.js:51, wired `musicGain.connect(fadeNode); fadeNode.connect(duckNode); duckNode.connect(master)` :55-57, so musicGain x fade x duck multiply. Automation is one value curve for the remaining frames: `duckNode.gain.setValueCurveAtTime(sched.duck.curve, now, sched.duck.durationSec)` mixEngine.js:158 (no per-frame setValueAtTime/ramps for duck; fades use ramps :152-154).
Rebuild during playback: setPlan stores the plan, sets gains, then `if (status !== 'playing') return; if (previous && sameStructure(previous, next)) return; scheduleMusic(getPosition());` mixEngine.js:112-116. scheduleMusic cancels duck automation `duckNode.gain.cancelScheduledValues(now)` :147 and reapplies the curve; the curve comes from duckSchedule `const k = Math.floor(position / (frameSize / plan.rate)); const curve = frames.subarray(k);` mixPlan.js:188-189, so the first value after a rebuild is the envelope value at frame k for the current position, NOT 1 (the `setValueAtTime(1, now)` at mixEngine.js:160 is only the no-duck branch; duckSchedule returns null only if `!plan.duck` or fewer than 2 frames remain, mixPlan.js:185-190 — the mix tail).
Plan comparison (sameStructure, mixEngine.js:11-21): every field by value/reference mix including `a.duck === b.duck` :20 — the duck envelope is compared BY REFERENCE, not by content.

## D3 measurement (real mixDuck.js, duckEnvelope + gainAtSample, DEFAULT_DUCK; temp script run then deleted)
A gains50ms: 0.7877,0.3726,0.2741,0.2555,0.2520,0.2513,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512
A min=0.2512 max=0.7877
A gapRises=0.0000,0.0000,0.0000,0.0000,0.0000 thresh=0.1872 bigRises=0
B gains50ms: 0.7877,0.3726,0.2741,0.2555,0.2520,0.2513,0.2512,0.2512,0.2635,0.3765,0.4722,0.5533,0.6218,0.6799,0.7290,0.7706,0.8059,0.7505,0.3455,0.2690,0.2546,0.2518,0.2513,0.2512,0.2512,0.2635,0.3765,0.4722,0.5533,0.6218,0.6799,0.7290,0.7706,0.8059,0.7505,0.3455,0.2690,0.2546,0.2518,0.2513
B min=0.2512 max=0.8059
B gapRises=0.5545,0.5545,0.0000 thresh=0.1872 bigRises=2
C gains50ms: 0.7877,0.3726,0.2741,0.2555,0.2520,0.2513,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512,0.2512
C min=0.2512 max=0.7877
C gapRises=0.0000 thresh=0.1872 bigRises=0
A answer: NO recovery inside a 0.15 s gap — rises 0.0000 in all 5 gaps, gain pinned at 0.2512; the 150 ms hold (15 frames) covers the 15-frame gap exactly, with no margin.
B answer: at a 0.6 s gap the gain recovers from 0.2512 to 0.8059 (rise 0.5545, about 74% of the way back to 1) after the 150 ms hold, then re-attacks to 0.2690 at the next burst — a swell-and-dip pump at every sentence pause over ~0.2 s.
C answer: the quiet word (sine amp 0.05, RMS 0.0354 = -29 dB) does NOT release the duck — gain stays 0.2512, rise 0.0000 — because -45 dB absolute threshold (mixDuck.js:46) still classifies it "loud"; only RMS below 0.00562 releases.

## D4 plan effect (MixerPanel.jsx)
Deps: `}, [params, voiceInfo, musicInfo]);` at the plan effect ending MixerPanel.jsx:488 (effect starts :460 with the "One params state drives the plan on every change." comment :459). Values that can change during playback/while dragging, zooming or hovering: params (volume sliders, fade/offset/trim commits, Loop/Duck toggles) and voiceInfo/musicInfo (voice/music load or reload); position/playhead, view/zoom, hover and selection are NOT in the deps, so zoom/hover/playhead movement never calls setPlan.
Music volume slider while playing: YES it calls setPlan (params.musicGain changes params), but a gain-only change is sameStructure-equal in mixEngine.js:115, so no source or duck automation rebuild — only the two gain setValueAtTime calls :111-112.

## D5 export from the UI
No button or handler in MixerPanel.jsx creates a file from the mix: grep for renderMix|mixExport|encodeWav|download in src/MixerPanel.jsx exits 1 (no hits); renderMix in src/mixExport.js still has no app caller.

## Root causes
A. PROVEN (pauses longer than a word gap, not the exact 0.15 s fixture): holdMs 150 / releaseMs 300 (mixDuck.js:9-10, hold at :33/:48, release coef :36/:50) recover 0.5545 of gain inside a 0.6 s pause (D3 fixture B) and re-attack fast (attackMs 30, :8), pumping at sentence pauses; the 0.15 s word gap is held only exactly at the boundary (D3 fixture A, rise 0.0000).
B. UNPROVEN: setPlan rebuilds do not restart the duck from 1 during playback — scheduleMusic reapplies frames.subarray(k) from the current position (mixPlan.js:188-189, mixEngine.js:158) and gain-only setPlan does not rebuild at all (mixEngine.js:115); duck is compared by reference (mixEngine.js:20) but the app keeps that reference stable across param changes via the duckEnvRef cache (MixerPanel.jsx:47, :469-474). Only the <2-frames-remain tail falls back to gain 1 (mixPlan.js:190, mixEngine.js:160).
C. UNPROVEN as a separate cause: the absolute -45 dB threshold (mixDuck.js:46) does not release on the fixture-C quiet word (D3, rise 0.0000), so quiet-word release at that level is not the pump; no other code-proven cause found. Audible pumping itself is UNPROVEN here (no browser/audio).

## Proposal
1. mixDuck.js only: first-pass defaults attackMs 40, holdMs 400, releaseMs 500 (owner tunes by ear); hold ORs rawActive over the previous holdFrames; one-pole smoothing g[f] = g[f-1] + (target-g[f-1])*(1-exp(-10/tau)); options accept the three fields, 0 disables (tau 0 = stepwise). Exports, output shape and threshold logic unchanged.
2. Retarget the mixDuck tests that pin the old defaults/instant recovery to explicit 0 overrides; add hand-derived hold/release fixtures (0.15 s gap stays down; n=50 release frames recover 1-exp(-1)).
3. No mixEngine/mixPlan change: B is unproven and the current rebuild already starts at the current envelope frame.
4. Owner live-tests: duck stays down across word gaps, swells gently after longer pauses, no pumping; volume/zoom while playing does not jump.
