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
