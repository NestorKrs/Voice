# Mixer effects engine diagnosis (batch 20261208-12, task 1)

## Baseline
npm test: tests 1659, pass 1659, fail 0. Failing tests: none.

## S1 src/mixEngine.js createMixEngine node creation and music scheduling
- Creation order in buildGraph (src/mixEngine.js:48): `voiceGain=ctx.createGain()` :49 `musicGain` :50 `fadeNode` :51 `duckNode` :52 `master` (`master.gain.value=1` :53); then only if present :60 `limiter=ctx.createDynamicsCompressor()` with threshold/knee/ratio/attack/release :61-:65.
- Connections: :54 `voiceGain.connect(master)` :55 `musicGain.connect(fadeNode)` :56 `fadeNode.connect(duckNode)` :57 `duckNode.connect(master)` :66 `master.connect(limiter)` :67 `limiter.connect(ctx.destination)`, else :69 `master.connect(ctx.destination)`.
- Later per-play creations: voice source :121 `ctx.createBufferSource()` in startVoice; music source :164 in scheduleMusic. An effects bus must be created after all of these existing creations, i.e. lazily, and per-clip sources at schedule time.
- scheduleMusic(p) (src/mixEngine.js:140) stops then reschedules music; callers: play :183 `scheduleMusic(p)`, seek while playing :204 `scheduleMusic(at)`, setPlan while playing and structure changed :116 `scheduleMusic(getPosition())` (sameStructure check :115, status check :114). Effects: scheduleSfx(position) must restart at exactly these three places.
- Music stop sites (stopSource at :5): scheduleMusic start :141, pause :192, load :76, close :235, voice onended :131. Effects: stop+disconnect effect sources at all of these; onended must also stop effects.

## S2 buffer building and stopping
- Voice: :84 `voiceBuffer=ctx.createBuffer(1,voiceLength,sampleRate)`, :85 `copyToChannel(voiceArray,0)` if length>0. Music: :90 `channels=music.channels.slice(0,2)`, :92 `createBuffer(channels.length,musicLength,sampleRate)`, :94 `copyToChannel(channels[index],index)` per channel, :96 `musicSec=musicLength/sampleRate`. Sample rate is the `rate` arg of load (:73), used for both.
- Stopping: stopSource (:5-:9) `source.onended=null; source.stop();`. No source.disconnect() anywhere in this file; only `limiter.disconnect()` at :237 in close. Pause :187-:198 and close :232-:256 stop voice+music sources and cancel fade/duck params (pause), close disconnects limiter and closes ctx.

## S3 src/mixSfx.js, src/mixSfxRender.js, src/mixTrim.js
- Exports mixSfx.js: MAX_SFX_CLIPS=16 (:6), MAX_SFX_CLIP_SECONDS=60 (:7), sfxClipLength(clip) (:21), normalizeSfxClip(raw) (:26), addSfxClip(list,raw) (:54), removeSfxClip(list,id) (:70), updateSfxClip(list,id,patch) (:75), totalSfxSeconds(list) (:83), packRows(list) (:87).
- normalizeSfxClip (:26-:52): fullSec finite>=0 else 0 (:28); trim via clampTrim then length=trimmedSeconds (:29-:30); fadeInSec round100, >=0 else 0, clamped <=length (:31-:34); fadeOutSec round100, clamped <=length-fadeInSec (:35-:38) so overlapping fades are PREVENTED here; gain clamp(finiteOr(gain,1),0,2) (:46); offsetSec clamp finiteOr(...,0) to [-3600,3600] (:43); loop/duck Boolean (:49-:50); id String(id||'') (:40), name String trimmed sliced 80 (:41).
- renderSfxBus clip shape read (src/mixSfxRender.js:26-:39): clip.buffer (Float32Array mono or [L,R] array, channelsOf :7), offsetSec, trimStartSec, trimEndSec, gain, fadeInSec, fadeOutSec, loop. duck not read. It re-normalizes with fullSec=channels[0].length/rate (:30-:31), slices both channels with sliceTrim (:32), offsetSamples=Math.round(norm.offsetSec*rate) (:36), fade samples Math.round(sec*rate) (:38-:39), loop endIdx=n-offsetSamples else len (:37), fade factor j/fadeInSamples and (endIdx-j)/fadeOutSamples (:48-:51).
- sliceTrim (src/mixTrim.js:29): `sliceTrim(samples,rate,startSec,endSec)`; from=Math.round(startSec*rate) clamped (:31), to=Math.round(endSec*rate) clamped (:32), returns source.slice(from,to) (:34), empty Float32Array if to<=from (:33).

## S4 src/mixHistory.js
- createHistory(initial) (:5) `{present:initial,past:[],future:[]}`; push(history,next) (:9); undo (:19); redo (:29); canUndo (:39) `past.length>0`; canRedo (:43).
- Equality: :10 `JSON.stringify(next)===JSON.stringify(history.present)` returns history unchanged if equal. MAX_PAST=100 (:3), past trimmed by slice (:14). undo returns a NEW history whose present is the last past entry (:21-:26); redo returns new history with present=first future entry (:31-:36).
- Yes: a present carrying a plain-number-record array works unchanged, because records are JSON-serializable values and only history.present is stringified; no buffer objects may be stored in a present.

## S5 src/mixCore.js mixDown and src/mixExport.js renderMix
- Options parsing mixCore.js:11-:20 (voiceGain/musicGain default 1, musicStartSamples 0, loop/dub Boolean, fade samples, duckOptions, limit default true); LIMIT_CEILING=0.99 (:4).
- Per-sample loop :36-:72: voiceSample :37, music sample with fades/duck :52-:62, sum :64 `l=voiceSample+musicLeftSample`, :65 `r=voiceSample+musicRightSample`, assign :66-:67, peak tracking :68-:71. Limiter :75-:82 scales all samples by 0.99/peak if limit && peak>0.99.
- Exact insertion line for an effects pair: after :65 and before :66, i.e. `l`/`r` become voice+music+sfx, so peak/limiter at :68-:82 sees the sum.
- renderMix (src/mixExport.js:7-:29) whole body: throws 'No voice audio.' if empty (:8), throws over MAX_MIX_VOICE_SECONDS (:10-:12), `p=normalizeParams(params)` (:13), calls mixDown with voice/music/rate and options {voiceGain,musicGain,musicStartSamples:Math.round(...),loop,fadeInSamples,fadeOutSamples,duck} (:14-:27), returns {left,right,rate} (:28).

## S6 tests/mixEngine.test.mjs fake and pinned counts/order
- Factory makeFakeContext (:31-:98): ctx fields state/destination/outputLatency/currentTime get/set (:35-:43); resume/close counters (:44-:49); createGain (:50) node {kind,gain:makeParam(),connectedTo,connect} — NO disconnect; makeParam (:10-:29) value + setValueAtTime/linearRampToValueAtTime/setValueCurveAtTime/cancelScheduledValues recording events; createBuffer (:55) {channels,length,sampleRate,copies,copyToChannel}; createBufferSource (:68) {buffer,loop,loopStart,loopEnd,onended,connects,starts,stops(start(...args),stop()++}; createDynamicsCompressor (:92) with disconnect.
- Assertions pinning count/order: buffers length/identity :122-:127; sources[0]=voice,sources[1]=music starts :137-:140 and :149; sources[0].stops/sources[1].stops :174-:175; resume adds exactly 2 sources :190-:192; seek adds 2 :203-:204; gains[2]=fade events :226-:230; gains[3]=duck curve :240-:244 and duck set :253-:255; gains[0]/gains[1] setPlan gains :265-:272; structural setPlan adds exactly 1 source :284; voice-only sources.length==1 :330; master=gains[4] comment :373-:377 and :385-:389; gains.length==0 before load :396.

## S7 runtime check (/tmp script, deleted after run)
Script printed renderSfxBus for mono [1,1,1,1,1], offsetSec 0.2, rate 10, totalSec 1 (N=10):
left [0,0,1,1,1,1,1,0,0,0], right [0,0,1,1,1,1,1,0,0,0]. offsetSamples=Math.round(0.2*10)=2, first audible index 2.
Raw output was that array printed twice (left, right); script deleted, `ls /tmp/s7.mjs` reported No such file.

## Proposal
- Engine: add sfxClips/sfxBus/sfxSources state; create sfxBus lazily on first accepted setSfx (or first schedule), gain 1, connect to master (the node duckNode connects to, :57) — bypasses fade/duck/musicGain. Per clip at schedule: BufferSource->clip GainNode->sfxBus, envelope points from the new pure sfxSchedule.
- Hooks: play :183, seek :204, structural setPlan :116 call scheduleSfx(pos) beside scheduleMusic; pause :192, load :76, close :235, onended :131 stop+disconnect effect sources; close also disconnects sfxBus (guarded, fake gains have no disconnect). Buffer per clip via createBuffer+copyToChannel exactly as music :92-:95.
- mixHistory: no change (S4 yes).
- mixDown/renderMix: add sfx pair after mixCore.js:65; renderMix passes renderSfxBus output as options.sfx when sfx non-empty.

## Stop conditions
- None found that block a lazy bus: existing gains are created only in buildGraph (:48-:60), so a bus created after buildGraph on first accepted clip preserves every pinned count/order when no clips are passed.
- Caveats to handle in task 3: load() rebuilds the graph (:80), so the bus must be (re)connected to the CURRENT master; the old fake gain has no disconnect (:51), so engine disconnect calls on gains must be guarded or only exercised via the new wrapper fake. Audio sound itself is UNPROVEN by any code here.
