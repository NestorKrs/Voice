# Mixer Loop and Duck diagnosis (batch 20261208-9 task 1, read-only)
Intended: LOOP ON cropped music repeats seamlessly from its start until the mix end (negative offset starts inside the clip, repeat uses modulo); LOOP OFF plays once. DUCK ON reduces music gain while the voice speaks (mixDuck.js defaults); OFF none. Live and export must agree; a toggle changed while playing takes effect from the current position. Owner symptom: Loop and Duck "do not work at all". Audible behaviour cannot be proven in this sandbox; code/call proof only.

## Baseline
`npm test` (0.2.209-beta): tests 1595, pass 1595, fail 0, cancelled 0, skipped 0. Failing test names: none.

## L1 toggles (MixerPanel.jsx)
Duck: `<label className="switch" title={params.duck ? 'Not available in the live preview yet.' : 'Duck the music under the voice'}>` MixerPanel.jsx:1472 and `<input type={'checkbox'} checked={params.duck} disabled={params.duck} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, duck: e.target.checked }))} aria-label="Duck" />` MixerPanel.jsx:1473 — `disabled={params.duck}` is literal: once ON the input is disabled, so it cannot be switched off in the UI. Loop: `<input type={'checkbox'} checked={params.loop} onChange={(e) => setParams((prev) => normalizeParams({ ...prev, loop: e.target.checked }))} aria-label="Loop" />` MixerPanel.jsx:1478, title "Loop the music" :1477, no disabled. No code resets loop/duck: initial state `normalizeParams(DEFAULT_PARAMS)` :40 (both false, mixPlan.js:10,13); the only other setParams spreads preserve them (:118 trim/fades, :319 musicStartSec only).

## L2 param flow
normalizeParams coerces `loop = Boolean(src.loop)` / `duck = Boolean(src.duck)` mixPlan.js:32-33. The plan effect builds the plan on every params change and hands it over immediately: `const plan = buildMixPlan({ voiceLength: voiceInfo.total, musicLength: ..., rate: voiceInfo.rate, params, duck: null })` MixerPanel.jsx:462-468, `engine.setPlan(plan)` :470, deps `[params, voiceInfo, musicInfo]` :475. buildMixPlan carries `loop: p.loop` mixPlan.js:115 and `duck: p.duck && musicMode === 'play' ? duck : null` :121 — with the hardcoded `duck: null` argument the live plan's duck is always null. WHEN: every param change (not only at load/stopped); setPlan itself only reschedules while playing (mixEngine.js:114).

## L3 live engine, loop
scheduleMusic creates the source at mixEngine.js:163-171: `source.loop = sched.music.loop; source.loopStart = 0; source.loopEnd = musicSec; ... source.start(now + sched.music.whenSec, sched.music.offsetSec)`. musicSec is the loaded (cropped, via getMixMusic sliceTrim MixerPanel.jsx:157-168) buffer length/rate, mixEngine.js:96. scheduleAt/musicSchedule (mixPlan.js:141-159) gives whenSec/offsetSec before the audible start, and after it `m = position - audibleStartSec + offsetIntoMusicSec`, `if (plan.loop) { m %= plan.musicSec }` :153-154, returning `{ whenSec: 0, offsetSec: m, loop }` :158 — negative offsets start inside and repeats wrap modulo. A changed loop reaches a playing source: setPlan compares structure incl. `a.loop === b.loop` mixEngine.js:15 and on difference calls `scheduleMusic(getPosition())` :116, which stops the old source and builds a new one at the current position; when stopped, the stored plan is used at the next play (:183). Audible seamlessness: UNPROVEN here (no browser/audio).

## L4 live engine, duck
Graph: `musicGain.connect(fadeNode); fadeNode.connect(duckNode); duckNode.connect(master)` mixEngine.js:55-57, so music gain x fade x duck multiply in series; voiceGain bypasses duck (:54). scheduleMusic cancels duckNode then `duckNode.gain.setValueCurveAtTime(sched.duck.curve, now, sched.duck.durationSec)` :157-158, else `setValueAtTime(1, now)` :160. duckSchedule returns null when `!plan.duck` mixPlan.js:185. No voice data feeds duckEnvelope in the live path: MixerPanel.jsx never imports mixDuck (grep exit 1) and always passes `duck: null` :467, so plan.duck is null and the duck gain is pinned at 1. Toggle while playing: even ignored that, sameStructure compares `a.duck === b.duck` mixEngine.js:20 (null===null, no rebuild), and the disabled input (L1) blocks switching off.

## L5 export
renderMix receives params, not the live plan: `const p = normalizeParams(params)` mixExport.js:13, then mixDown options `loop: p.loop, ..., duck: p.duck` :22-25. mixDown builds its own envelope from the raw voice: `const env = duck && hasMusic ? duckEnvelope(voice, rate, duckOptions) : null` mixCore.js:33 (duckOptions {} here, so DEFAULT_DUCK mixDuck.js:5-11), applies `gainAtSample(env, i)` in the music scale mixCore.js:58-59, and loop wraps `m = loop ? m % musicLength : -1` :50 with clip-relative fades :53-57. Not the same object as live: live gets a precomputed envelope via buildMixPlan's duck argument; export recomputes from params. No src file imports renderMix/mixExport (grep: only the definition, mixExport.js:7), so a UI exported file is UNPROVEN; the pure export maths are code-proven.

## L6 tests
mixCore.test.mjs: 'with loop the music wraps (two wraps)' asserts output samples [0.5,0.25,...] :63-66; 'duck: loud first half pushes the music well down' asserts loud<0.25, quiet>0.45 with voiceGain 0 :86-100; 'duck false leaves the music untouched' :102-105 — pure only. mixPlan.test.mjs: normalize booleans :60-64; negative-beyond-length play with loop :142-145; duck pass-through identity/null :167-174; scheduleAt loop wrap offsetSec 2 :206-209; duck subarray length 75/duration 0.74/first 0.5 :250-256. mixEngine.test.mjs: looping source loop/loopEnd 8/loopStart 0 :208-217 (properties only, not audible repeat); duck curve call + duration 9.99 :233-245; no-duck sets 1 :247-255 — planFor injects a duck object directly (:100-107, :238), bypassing MixerPanel's duck:null. mixDuck.test.mjs asserts envelope values/thresholds only. mixerEffectsWiringSource.test.mjs asserts the loop handler text + setPlan presence and the 'Not available in the live preview yet.' string, never that duck is passed non-null or that the toggle stays enabled. Yes — the pure/engine tests pass while the live feature is broken, because none exercises the MixerPanel plan-effect argument.

## Behaviour table
| Row | Live engine | Export |
| Loop on | OK (code) mixEngine.js:166-170, mixPlan.js:153-154; audible UNPROVEN here | OK (pure) mixCore.js:50, mixExport.js:22; UI export UNPROVEN (no caller) |
| Loop off | OK (code) mixPlan.js:155-157 returns null past the end; source.loop false mixEngine.js:166 | OK (pure) mixCore.js:50 (m=-1 past end) |
| Duck on | BROKEN MixerPanel.jsx:467 duck:null -> mixPlan.js:121 null -> mixEngine.js:160 gain 1 | OK (pure) mixCore.js:33,58; mixExport.js:25 |
| Duck off | OK from fresh (gain 1) mixEngine.js:160; switching OFF once on BROKEN MixerPanel.jsx:1473 disabled | OK (pure) mixCore.js:33 env null |
| Toggle while playing (loop) | OK (code) mixEngine.js:15,116 rebuilds at getPosition() | OK (pure) params read at render mixExport.js:13,22 |
| Toggle while playing (duck) | BROKEN MixerPanel.jsx:467 (null never changes) + :1473 (cannot switch off) | OK (pure) params read at render mixExport.js:13,25 |

## Root causes
1. PROVEN MixerPanel.jsx:467 hardcodes `duck: null` in buildMixPlan, so the live plan never carries an envelope and the duck gain stays 1 (mixPlan.js:121,185; mixEngine.js:160).
2. PROVEN MixerPanel.jsx:1473 `disabled={params.duck}` (literal) disables the Duck input exactly when ON, so Duck cannot be switched off; title :1472 also claims "Not available in the live preview yet." even though the pure/engine path exists.
3. UNPROVEN Loop audibility: the live loop code path is complete (mixEngine.js:166-170, mixPlan.js:153-154) but no browser/audio here proves a seamless audible repeat — left for the owner's live test.
4. UNPROVEN export-from-UI: renderMix has no caller in src (mixExport.js:7 definition only), so no UI exported file proves loop/duck; pure maths OK (mixCore.js:33,50).

## Proposal
1. In the plan effect, pass a real envelope: import duckEnvelope from mixDuck.js and compute it from voiceRef.current.samples at voiceInfo.rate (cache it keyed by the samples identity so slider ticks do not recompute or rebuild the source).
2. Remove `disabled={params.duck}`; make the Duck title constant "Duck the music under the voice".
3. No loop code change is proven necessary; add pure characterization tests (mixCore loop on/off with modulo, duck on) and a fake-engine toggle-while-playing test.
4. Retarget mixerEffectsWiringSource.test.mjs: it pins the "Not available" string that cause 2 removes.
5. Wiring a Mixer export button to renderMix is a separate task (no UI exists); owner live-tests audible loop/duck after the fix.
