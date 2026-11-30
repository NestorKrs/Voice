// Buffer-backed playback over an AudioContext-like object. No DOM.
import { fadePlan } from './clipFadePlan.js';
import { hasAnyFade } from './clipFades.js';

function clampSample(value, total) {
  return Math.min(Math.max(value, 0), total);
}

export function createClipPlayer({ createContext }) {
  let ctx = null;
  let buffer = null;
  let total = 0;
  let rate = 0;
  let status = 'idle';
  let position = 0;
  let currentSource = null;
  let startedAt = 0;
  let startSample = 0;
  let endSample = 0;
  let onEnd = null;
  let rangeStart = null;
  let rangeEnd = null;
  let looping = false;
  let volume = 1;
  let speed = 1;
  let master = null;
  let fade = null;
  let fadesInput = null;
  let fadeTimer = null;

  function clearFadeTimer() {
    if (fadeTimer === null) return;
    clearTimeout(fadeTimer);
    fadeTimer = null;
  }

  // AudioContext-like objects may expose only gain.value; plain playback must
  // still work there, while a recording param gets every automation call.
  function cancelGain(time) {
    if (typeof fade.gain.cancelScheduledValues === 'function') fade.gain.cancelScheduledValues(time);
  }

  function setGain(value, time) {
    if (typeof fade.gain.setValueAtTime === 'function') fade.gain.setValueAtTime(value, time);
    else fade.gain.value = value;
  }

  function rampGain(value, time) {
    if (typeof fade.gain.linearRampToValueAtTime === 'function') fade.gain.linearRampToValueAtTime(value, time);
  }

  function resetFade() {
    clearFadeTimer();
    if (!ctx || !fade) return;
    const now = ctx.currentTime;
    cancelGain(now);
    setGain(1, now);
  }

  function schedulePass(from, offset, now) {
    const to = rangeEnd === null ? total : rangeEnd;
    const points = fadePlan(fadesInput.segments, fadesInput.fades, from, to);
    let previous = null;
    for (const point of points) {
      const time = now + offset + (point.sample - from) / rate / speed;
      if (previous && point.sample === previous.sample) setGain(point.gain, time);
      else if (previous) rampGain(point.gain, time);
      else setGain(point.gain, time);
      previous = point;
    }
  }

  function scheduleFades() {
    clearFadeTimer();
    if (!ctx || !fade) return;
    const now = ctx.currentTime;
    cancelGain(now);
    if (!fadesInput || !fadesInput.fades || !hasAnyFade(fadesInput.fades)) {
      setGain(1, now);
      return;
    }
    const to = rangeEnd === null ? total : rangeEnd;
    const p = getPosition();
    if (p >= to) {
      setGain(1, now);
      return;
    }
    schedulePass(p, 0, now);
    if (looping && rangeStart !== null && rangeEnd !== null && rangeEnd > rangeStart) {
      const loopSeconds = (rangeEnd - rangeStart) / rate / speed;
      if (loopSeconds > 0) {
        const firstWrap = (rangeEnd - p) / rate / speed;
        // Keep about two minutes ahead: enough time for a slow tab to refresh,
        // without queueing fade automation for the loop's whole lifetime.
        const repeats = Math.max(1, Math.min(300, Math.ceil(120 / loopSeconds)));
        for (let k = 1; k <= repeats; k += 1) {
          schedulePass(rangeStart, firstWrap + (k - 1) * loopSeconds, now);
        }
        fadeTimer = setTimeout(() => scheduleFades(), 60000);
        if (fadeTimer && typeof fadeTimer.unref === 'function') fadeTimer.unref();
      }
    }
  }

  function stopCurrent() {
    if (!currentSource) return;
    const source = currentSource;
    currentSource = null;
    resetFade();
    source.onended = null;
    source.stop();
  }

  function begin(start, end, loop) {
    if (ctx.state === 'suspended') ctx.resume();
    stopCurrent();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(fade);
    source.loop = loop;
    if (loop) {
      source.loopStart = start / rate;
      source.loopEnd = end / rate;
      source.start(0, start / rate);
    } else {
      source.start(0, start / rate, (end - start) / rate);
    }
    currentSource = source;
    startedAt = ctx.currentTime;
    startSample = start;
    endSample = end;
    status = 'playing';
    source.onended = () => {
      if (currentSource !== source) return;
      if (looping) return;
      currentSource = null;
      status = 'idle';
      position = endSample;
      rangeStart = null;
      rangeEnd = null;
      resetFade();
      if (typeof onEnd === 'function') onEnd();
    };
  }

  function getPosition() {
    if (status !== 'playing') return position;
    const latency = Number.isFinite(ctx.outputLatency) && ctx.outputLatency >= 0
      ? ctx.outputLatency
      : 0;
    const e = Math.max(0, Math.round((ctx.currentTime - startedAt - latency) * rate * speed));
    if (looping) {
      const offset = startSample - rangeStart;
      return rangeStart + ((offset + e) % (rangeEnd - rangeStart));
    }
    return Math.min(endSample, Math.max(startSample, startSample + e));
  }

  function play(from, to, opts = {}) {
    if (!buffer || total === 0) return false;
    const at = getPosition();
    const resumeLoop = from === undefined && to === undefined && status === 'paused' && looping && rangeStart !== null;
    const start = clampSample(from === undefined ? (resumeLoop ? at : (at >= total ? 0 : at)) : from, total);
    const end = clampSample(to === undefined ? (resumeLoop ? rangeEnd : total) : to, total);
    if (end <= start) return false;

    if (resumeLoop || (opts && opts.loop)) {
      if (!resumeLoop) {
        rangeStart = start;
        rangeEnd = end;
      }
      looping = true;
    } else {
      looping = false;
      if (from === undefined && to === undefined) {
        rangeStart = null;
        rangeEnd = null;
      } else {
        rangeStart = start;
        rangeEnd = end;
      }
    }
    begin(start, end, looping);
    scheduleFades();
    return true;
  }

  function pause() {
    if (status !== 'playing') return;
    position = getPosition();
    stopCurrent();
    status = 'paused';
  }

  function seek(sample) {
    const at = clampSample(sample, total);
    const insideRange = looping && rangeStart !== null && at >= rangeStart && at < rangeEnd;
    if (status === 'playing') {
      if (insideRange) {
        begin(at, rangeEnd, true);
        scheduleFades();
        return;
      }
      if (looping) {
        looping = false;
        rangeStart = null;
        rangeEnd = null;
        begin(at, total, false);
        scheduleFades();
        return;
      }
      if (endSample > at) {
        begin(at, endSample, false);
        scheduleFades();
      }
      return;
    }
    if (!insideRange && looping) {
      looping = false;
      rangeStart = null;
      rangeEnd = null;
    }
    position = at;
  }

  function setLoop(on) {
    if (rangeStart === null || rangeEnd === null) return;
    const next = Boolean(on);
    if (status !== 'playing') {
      looping = next;
      if (!next) clearFadeTimer();
      return;
    }
    const from = getPosition();
    looping = next;
    begin(from, rangeEnd, looping);
    scheduleFades();
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (master) master.gain.value = volume;
  }

  function setRate(r) {
    const next = r > 0 ? r : 1;
    if (next === speed) return;
    const wasPlaying = status === 'playing';
    const from = wasPlaying ? getPosition() : position;
    speed = next;
    if (!wasPlaying) return;
    if (rangeStart !== null && rangeEnd !== null) begin(from, rangeEnd, looping);
    else begin(from, total, false);
    scheduleFades();
  }

  function setFades(input) {
    fadesInput = input || null;
    if (status === 'playing') scheduleFades();
  }

  function getState() {
    return { status, position: getPosition(), total, rate, looping, rangeStart, rangeEnd };
  }

  function setOnEnd(fn) {
    onEnd = fn;
  }

  function close() {
    clearFadeTimer();
    stopCurrent();
    if (ctx) ctx.close();
    ctx = null;
    buffer = null;
    master = null;
    fade = null;
    total = 0;
    rate = 0;
    status = 'idle';
    position = 0;
    startedAt = 0;
    startSample = 0;
    endSample = 0;
    rangeStart = null;
    rangeEnd = null;
    looping = false;
  }

  function load(audio, sampleRate) {
    stopCurrent();
    if (!ctx) ctx = createContext();
    const channels = Array.isArray(audio) ? audio.slice(0, 2) : [audio];
    const length = channels.length > 0 ? channels[0].length : 0;
    buffer = ctx.createBuffer(Math.max(1, channels.length), length, sampleRate);
    for (let index = 0; index < channels.length; index += 1) {
      buffer.copyToChannel(channels[index], index);
    }
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    fade = ctx.createGain();
    fade.connect(master);
    total = length;
    rate = sampleRate;
    position = 0;
    status = 'idle';
    startedAt = 0;
    startSample = 0;
    endSample = 0;
    rangeStart = null;
    rangeEnd = null;
    looping = false;
  }

  return {
    load, play, pause, seek, getPosition, getState, setOnEnd, setLoop, setVolume, setRate, setFades, close,
  };
}
