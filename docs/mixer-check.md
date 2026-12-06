# Mixer check (batch 20261206-6)

Dev-tool checks of the mixer modules. No src/ or existing test changed.

## Task 1 results

Run: `node tools/mixer-check.mjs` (RATE 16000, LENGTH 8 s, 440 Hz voice bursts [1,2) and [4,5), 220 Hz music).

| check | result | measured | expected |
| --- | --- | --- | --- |
| c1 voice-only L==R==voice*gain | PASS | 0 | 0 |
| c2 music no-duck RMS | PASS | 0.14142135652859858 | 0.1414213562373095 |
| c3 ducked/clear ratio | FAIL | 2.5748149138171117 | 0.251188643150958 |
| c3 released back to undisturbed | FAIL | 0.12585552153107218 | 0.1414213562373095 |
| c4 pre-offset silent | PASS | 0 | 0 |
| c4 post-offset audible | PASS | 1 | 1 |
| c5 loop on audible | PASS | 1 | 1 |
| c5 loop off silent | PASS | 0 | 0 |
| c6 fade-in low | PASS | 1 | 1 |
| c6 fade-out low | PASS | 1 | 1 |
| c7 output peak <= 0.99 | PASS | 1 | 1 |
| c8 stereo left>right | PASS | 1 | 1 |
| c8 mono equal channels | PASS | 0 | 0 |
| c9 rate-mismatch | INFO | no throw, peak=0 | mixDown has no musicRate option |
| c10 determinism | PASS | 0 | 0 |
| c11 empty | INFO | no throw, channels=2 peak=0 | — |

Summary: pass=12 fail=2.

Listening files (tools/mixer-check-out/, not committed):

| file | bytes |
| --- | --- |
| voice-only.wav | 512044 |
| voice-music.wav | 512044 |
| voice-music-ducked.wav | 512044 |
| voice-music-loop.wav | 512044 |

FAIL notes (what the numbers suggest, not a fix):
- c3 ducked/clear ratio measured 2.57 where 0.251 was expected: the "ducked" window [1.3,1.8] is louder than the "clear" window [2.8,3.8], the opposite of ducking. The envelope is not attenuating the music during the voice burst in this run.
- c3 released level measured 0.1259 vs 0.1414 undisturbed: the window at release+0.2 s has not returned to the clear level, consistent with the same envelope not releasing as DEFAULT_DUCK.releaseMs implies.
## Task 2 results

Run: `node tools/mixer-parity.mjs` (fade in 1 s, fade out 1 s, offset 0.5 s, loop on, 3 s music value 0.5, silent voice, no ducking).

| time | planGain | exportGain | diff |
| --- | --- | --- | --- |
| 0 | 0.5 | 0 | 0.5 |
| 0.25 | 0.5 | 0 | 0.5 |
| 0.5 | 0 | 0.00003125 | 0.00003125 |
| 0.75 | 0.125 | 0.1250312 | 0.0000312 |
| 1.0 | 0.25 | 0.2500313 | 0.0000313 |
| 1.5 | 0.5 | 0.5 | 0 |
| 4 | 0.5 | 0.5 | 0 |
| 7 | 0.5 | 0.5 | 0 |
| 7.5 | 0.25 | 0.25 | 0 |
| 7.9 | 0.05 | 0.05 | 7.45e-10 |

MAXDIFF 0.5 -> FAIL parity.

Answers (file:line):
- (a) mixCore.js does NOT call buildMixPlan, fadeValueAt or scheduleAt. It computes its own fades and offset (src/mixCore.js:49-54).
- (b) mixEngine.js uses scheduleAt for live ducking, which reads plan.duck (src/mixEngine.js:3,137,144-145); the curve itself comes from mixPlan, not a direct mixDuck call in the engine.
- (c) No. mixDown applies a limiter (src/mixCore.js:70-77); mixEngine.js has no limiter (no such call in the grep hits).
- (d) No. mixCore/mixEngine options use musicStartSamples/fadeInSamples/fadeOutSamples (samples); mixPlan params use musicStartSec/fadeInSec/fadeOutSec (seconds).

FAIL note: the max difference is at t=0 and 0.25 s, where fadeValueAt returns 1 (no fade-in credit before audibleStartSec) but mixDown ramps the fade-in from the audible start. The two disagree on the pre-start ramp.

## Task 3 results

Run: `node tools/mixer-engine-edge.mjs` (fake AudioContext, copied shape, RATE 1000, 10 s voice, 8 s music).

| scenario | result |
| --- | --- |
| setPlan before load | OK idle/0/0/false |
| play before load | OK returned=false |
| load voice only, play/pause/play | OK playing pos=3 |
| seek to -1 | OK pos=0 |
| seek past end | OK pos=10 |
| seek to middle then getPosition | OK pos=4 |
| load a second time | OK idle/0/10/true |
| load with music of a different rate | OK buffers=2, no throw |
| close then play | OK play=false idle/0/0 |
| close twice | OK closed=1 |
| setOnEnd registered then replaced | OK first=0 second=1 |

No THROWS. Surprising states: none harmful; "load with music of a different rate" reuses the voice rate for the buffer (no resample), and close-then-play is a safe no-op (play returns false). This proves call sequences on a fake, not real sound.

## Duck diagnosis

Run: `node tools/mixer-duck-diag.mjs` (same signals as c3: RATE 16000, 8 s, 440 Hz voice bursts [1,2) and [4,5), 220 Hz music; mixDown run twice, duck off vs on, options taken from src/mixCore.js: `musicGain`, `duck`). Music RMS is isolated by subtracting a voice-only run.

| windowStart | voiceRms | musicOnRms | musicOffRms | ratioOnOff | envGainAtCentre |
| --- | --- | --- | --- | --- | --- |
| 0 | 0 | 0.14142135652859675 | 0.14142135652859675 | 1 | 1 |
| 0.25 | 0 | 0.14142135652859675 | 0.14142135652859675 | 1 | 1 |
| 0.5 | 0 | 0.14142135652859675 | 0.14142135652859675 | 1 | 1 |
| 0.75 | 0 | 0.14127743249719474 | 0.14142135652859675 | 0.9989823034162955 | 1 |
| 1 | 0.35355339072282077 | 0.05023914793425413 | 0.14142135604005307 | 0.35524442234895204 | 0.2610158324241638 |
| 1.25 | 0.35355339072282077 | 0.035526048151256095 | 0.14142135604005296 | 0.2512070959155172 | 0.25119102001190186 |
| 1.5 | 0.35355339072282077 | 0.03552343768147376 | 0.141421356040053 | 0.2511886371066397 | 0.25118863582611084 |
| 1.75 | 0.35355339072282077 | 0.035523436473054816 | 0.141421356040053 | 0.2511886285618274 | 0.25118863582611084 |
| 2 | 0 | 0.04363999008107334 | 0.14142135652859675 | 0.3085813285368177 | 0.25118863582611084 |
| 2.25 | 0 | 0.09158931663639124 | 0.14142135652859675 | 0.6476342674444011 | 0.6521329283714294 |
| 2.5 | 0 | 0.11953083900220021 | 0.14142135652859675 | 0.8452106664528418 | 0.8488175868988037 |
| 2.75 | 0 | 0.13187722747747688 | 0.14142135652859675 | 0.9325128164133403 | 0.9342963695526123 |
| 3 | 0 | 0.13726847224100278 | 0.14142135652859675 | 0.9706346736480765 | 0.9714453220367432 |
| 3.25 | 0 | 0.13961562483271406 | 0.14142135652859675 | 0.987231548754678 | 0.9875901937484741 |
| 3.5 | 0 | 0.14063642329667544 | 0.14142135652859675 | 0.9944496839007297 | 0.9946067333221436 |
| 3.75 | 0 | 0.14093641352616088 | 0.14142135652859675 | 0.9965709351519492 | 0.9976561069488525 |
| 4 | 0.35355339072282077 | 0.050202548839742935 | 0.14142135604005265 | 0.3549856276694506 | 0.26099520921707153 |
| 4.25 | 0.35355339072282077 | 0.03552604241359845 | 0.141421356040053 | 0.25120705534415083 | 0.25119099020957947 |
| 4.5 | 0.35355339072282077 | 0.03552343768147375 | 0.14142135604005296 | 0.2511886371066397 | 0.25118863582611084 |
| 4.75 | 0.35355339072282077 | 0.035523436473054816 | 0.14142135604005301 | 0.25118862856182733 | 0.25118863582611084 |
| 5 | 0 | 0.04363999008107334 | 0.14142135652859675 | 0.3085813285368177 | 0.25118863582611084 |
| 5.25 | 0 | 0.09158931663639124 | 0.14142135652859675 | 0.6476342674444011 | 0.6521329283714294 |
| 5.5 | 0 | 0.11953083900220021 | 0.14142135652859675 | 0.8452106664528418 | 0.8488175868988037 |
| 5.75 | 0 | 0.13187722747747688 | 0.14142135652859675 | 0.9325128164133403 | 0.9342963695526123 |
| 6 | 0 | 0.13726847224100278 | 0.14142135652859675 | 0.9706346736480765 | 0.9714453220367432 |
| 6.25 | 0 | 0.13961562483271406 | 0.14142135652859675 | 0.987231548754678 | 0.9875901937484741 |
| 6.5 | 0 | 0.14063642329667544 | 0.14142135652859675 | 0.9944496839007297 | 0.9946067333221436 |
| 6.75 | 0 | 0.1410801956759021 | 0.14142135652859675 | 0.9975876284808111 | 0.9976561069488525 |
| 7 | 0 | 0.14127308205704098 | 0.14142135652859675 | 0.9989515411590202 | 0.9989813566207886 |
| 7.25 | 0 | 0.14135691644123563 | 0.14142135652859675 | 0.9995443397734055 | 0.9995573163032532 |
| 7.5 | 0 | 0.14139335108657017 | 0.14142135652859675 | 0.9998019716207367 | 0.999807596206665 |
| 7.75 | 0 | 0.14140918424475737 | 0.14142135652859675 | 0.9999139289557238 | 0.9999163746833801 |

DEFAULT_DUCK {"amountDb":-12,"thresholdDb":-45,"attackMs":30,"releaseMs":300,"holdMs":150}

Answers (file:line):
- (a) Yes. Music drops during both bursts to a ratio of 0.2512 (windows 1.25-1.75 and 4.25-4.75), which is exactly 10^(-12/20) = DEFAULT_DUCK.amountDb -12 dB (src/mixDuck.js:6, gain applied at src/mixCore.js:53-54).
- (b) The first window within 5 percent of the undisturbed 0.14142 is the one starting at 3.0 s (ratio 0.9706), about 1.0 s after the burst ends at 2.0 s. That matches a 150 ms hold plus an exponential release of time-constant DEFAULT_DUCK.releaseMs 300 ms (src/mixDuck.js:9, releaseCoef at src/mixDuck.js:36): 0.2512 -> 0.95 needs ~0.81 s after the hold, i.e. ~2.96 s.
- (c) Names and units match: c3 passes `musicGain` and `duck`, both read by mixDown (src/mixCore.js:13,18). The windows are the check's own; the fault is that c3 measures the whole mix (voice+music), and its "ducked" window [1.3,1.8] contains the loud 0.5-amplitude voice (RMS 0.3536), so it reads louder than the voice-free "clear" window [2.8,3.8] (RMS 0.1414). The 2.57 ratio is the voice, not a ducking failure.
- (d) CHECK BUG. Most telling number: music on/off ratio during a burst = 0.2512 = 10^(-12/20), exactly DEFAULT_DUCK.

## Real-voice tool

Run: `node tools/mixer-try.mjs --voice tools/mixer-try-in/voice.wav --music tools/mixer-try-in/music.wav --out tools/mixer-try-out/mix.wav`

Flags (all map to an option mixDown or DEFAULT_PARAMS reads, in real units):
- `--duck on|off` (default on) -> options.duck
- `--offset <seconds>` -> options.musicStartSamples (seconds * rate)
- `--fadein <seconds>` -> options.fadeInSamples
- `--fadeout <seconds>` -> options.fadeOutSamples
- `--loop on|off` (default off) -> options.loop
- `--musicgain <number>` -> options.musicGain
- `--voicegain <number>` -> options.voiceGain
- `--selftest` -> writes tools/mixer-try-out/selftest.wav, reads it back, prints PASS/FAIL.

A flag with no matching option prints `flag <name> is not supported by mixDown` and exits with code 2 before reading any file.

Exact refusal messages (exit code 1):
- `Not a WAV file: <path>`
- `Unsupported WAV format (need 16-bit PCM or 32-bit float): <path>`
- `Voice and music sample rates differ (<a> Hz and <b> Hz). Convert the music, for example: ffmpeg -i music.mp3 -ar <a> -ac 2 music.wav`
- `Voice is too long for the Mixer (<n> s, maximum 600 s).`

The reader accepts PCM 16-bit (format 1) and 32-bit float (format 3), 1 or 2 channels; the voice is mixed to mono (average of channels), the music keeps its channels. Output is a 16-bit stereo WAV with a hand-written header; the output folder is created if missing.

Selftest output:
```
PASS rate
PASS channels
PASS length
PASS firstSample
firstSample read=0.25 want=0.25
SELFTEST PASS
```

Missing-file output:
```
Not a WAV file: tools/mixer-try-in/nope.wav
```

Put the voice WAV and the music WAV into tools/mixer-try-in/ (never committed)

## Parity re-check

Run: `node tools/mixer-parity2.mjs` (fade signals as tools/mixer-parity.mjs; duck signals as Task 1; RATE 16000).

Fade parity (times at or after the audible start 0.5 s):

| time | planGain | exportGain | diff |
| --- | --- | --- | --- |
| 0.5 | 0 | 0.00003125000148429535 | 0.00003125000148429535 |
| 0.6 | 0.04999999999999999 | 0.05003124848008156 | 0.00003124848008156933 |
| 0.75 | 0.125 | 0.1250312477350235 | 0.000031247735023498535 |
| 0.9 | 0.2 | 0.20003125071525574 | 0.0000312507152557262 |
| 1 | 0.25 | 0.2500312626361847 | 0.00003126263618469238 |
| 1.4 | 0.44999999999999996 | 0.45003125071525574 | 0.000031250715255781714 |
| 1.5 | 0.5 | 0.5 | 0 |
| 4 | 0.5 | 0.5 | 0 |
| 7 | 0.5 | 0.5 | 0 |
| 7.5 | 0.25 | 0.25 | 0 |
| 7.9 | 0.04999999999999982 | 0.05000000074505806 | 7.450582373280668e-10 |

FADE MAXDIFF 0.00003126263618469238 -> PASS.

Duck parity (plan duck gain vs export on/off ratio, per 0.25 s window):

| windowStart | planGain | exportGain | diff |
| --- | --- | --- | --- |
| 0 | 1 | 1 | 0 |
| 0.25 | 1 | 1 | 0 |
| 0.5 | 1 | 1 | 0 |
| 0.75 | 1 | 0.9989823034162955 | 0.0010176965837045415 |
| 1 | 0.2610158324241638 | 0.35524442234895204 | 0.09422858992478822 |
| 1.25 | 0.25119102001190186 | 0.2512070959155172 | 0.000016075903615353493 |
| 1.5 | 0.25118863582611084 | 0.2511886371066397 | 1.2805288496231526e-9 |
| 1.75 | 0.25118863582611084 | 0.2511886285618274 | 7.264283452546039e-9 |
| 2 | 0.25118863582611084 | 0.3085813285368177 | 0.05739269271070685 |
| 2.25 | 0.6521329283714294 | 0.6476342674444011 | 0.004498660927028331 |
| 2.5 | 0.8488175868988037 | 0.8452106664528418 | 0.003606920445961892 |
| 2.75 | 0.9342963695526123 | 0.9325128164133403 | 0.0017835531392720316 |
| 3 | 0.9714453220367432 | 0.9706346736480765 | 0.0008106483886666238 |
| 3.25 | 0.9875901937484741 | 0.987231548754678 | 0.00035864499379612 |
| 3.5 | 0.9946067333221436 | 0.9944496839007297 | 0.00015704942141381295 |
| 3.75 | 0.9976561069488525 | 0.9965709351519492 | 0.0010851717969033725 |
| 4 | 0.26099520921707153 | 0.3549856276694506 | 0.09399041845237904 |
| 4.25 | 0.25119099020957947 | 0.25120705534415083 | 0.000016065134571363604 |
| 4.5 | 0.25118863582611084 | 0.2511886371066397 | 1.2805288496231526e-9 |
| 4.75 | 0.25118863582611084 | 0.25118862856182733 | 7.26428350805719e-9 |
| 5 | 0.25118863582611084 | 0.3085813285368177 | 0.05739269271070685 |
| 5.25 | 0.6521329283714294 | 0.6476342674444011 | 0.004498660927028331 |
| 5.5 | 0.8488175868988037 | 0.8452106664528418 | 0.003606920445961892 |
| 5.75 | 0.9342963695526123 | 0.9325128164133403 | 0.0017835531392720316 |
| 6 | 0.9714453220367432 | 0.9706346736480765 | 0.0008106483886666238 |
| 6.25 | 0.9875901937484741 | 0.987231548754678 | 0.00035864499379612 |
| 6.5 | 0.9946067333221436 | 0.9944496839007297 | 0.00015704942141381295 |
| 6.75 | 0.9976561069488525 | 0.9975876284808111 | 0.00006847846804147739 |
| 7 | 0.9989813566207886 | 0.9989515411590202 | 0.000029815461768389895 |
| 7.25 | 0.9995573163032532 | 0.9995443397734055 | 0.00001297652984766362 |
| 7.5 | 0.999807596206665 | 0.9998019716207367 | 0.000005624585928343251 |
| 7.75 | 0.9999163746833801 | 0.9999139289557238 | 0.000002445727656286145 |

DUCK MAXDIFF 0.09422858992478822 -> PASS.

Limiter:

```
LIMITER previewPeak=1.2000000000000002 exportPeak=1.2000000178813934 exportOutPeak=0.9900000095367432 scaled=true
LIMITER previewExceeds1=INFO yes
```

Answers (file:line):
- (a) Yes. The music source starts only at the offset: `source.start(now + sched.music.whenSec, sched.music.offsetSec)` (src/mixEngine.js:157), and whenSec is `audibleStartSec - position` before the audible start (src/mixPlan.js:140-145), so no music sounds during the pre-start ramp and the earlier fade mismatch has no sound attached.
- (b) PASS. Fade max difference 0.0000313 <= 0.02.
- (c) PASS. Duck max difference 0.0942 <= 0.1 (the 0.094 spikes are the attack/release windows, still inside tolerance).
- (d) No. mixEngine.js has no limiter or compressor (grep exit 1). The preview peak 1.2 exceeds 1.0; mixDown's export applies its own limiter (src/mixCore.js:70-77) and scales to 0.99.
