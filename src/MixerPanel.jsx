import { useRef, useState } from 'react';
import { loadMusicFile, musicFileRejection, MUSIC_EXTENSIONS } from './mixLoad.js';
import { formatTime } from './clipCuts.js';

export default function MixerPanel({ onClose, scopeOptions, loadVoice, logEvent, reading }) {
  const [scope, setScope] = useState(scopeOptions[0]?.value || '');
  const [voiceText, setVoiceText] = useState('');
  const [musicText, setMusicText] = useState('');
  const [busy, setBusy] = useState(false);
  const voiceRef = useRef(null);
  const musicRef = useRef(null);
  const fileRef = useRef(null);

  const loadVoiceInto = async (scopeId) => {
    setBusy(true);
    setVoiceText('Loading voice...');
    try {
      const v = await loadVoice(scopeId);
      voiceRef.current = v;
      setVoiceText('Voice: ' + formatTime(v.samples.length, v.rate));
    } catch (e) {
      voiceRef.current = null;
      setVoiceText(e.message);
      logEvent('Mixer voice failed: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  const onScopeChange = (value) => {
    setScope(value);
    loadVoiceInto(value);
  };

  const onMusicChosen = async (file) => {
    if (!file) return;
    const reason = musicFileRejection(file.name, file.size);
    if (reason) {
      musicRef.current = null;
      setMusicText(reason);
      logEvent('Mixer music rejected: ' + reason);
      return;
    }
    if (!voiceRef.current) {
      const wait = 'Choose a voice source first.';
      setMusicText(wait);
      logEvent('Mixer music rejected: ' + wait);
      return;
    }
    setBusy(true);
    setMusicText('Loading music...');
    try {
      const bytes = await file.arrayBuffer();
      const music = await loadMusicFile({
        name: file.name,
        size: file.size,
        readBytes: async () => bytes,
        decode: decodeAudio,
        rate: voiceRef.current.rate,
      });
      musicRef.current = music;
      setMusicText('Music: ' + music.name + ', ' + formatTime(music.channels[0].length, music.sampleRate));
      logEvent('Mixer music loaded: ' + music.name);
    } catch (e) {
      musicRef.current = null;
      setMusicText(e.message);
      logEvent('Mixer music failed: ' + e.message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="mixer-panel">
      <div className="mixer-head">
        <span className="mixer-title">Mixer</span>
        <button type="button" className="close-editor-btn" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="Close mixer" title="Close mixer">Close</button>
      </div>
      <div className="mixer-body">
        <select aria-label="Voice source" value={scope} disabled={busy || reading} onChange={(e) => onScopeChange(e.target.value)}>
          {scopeOptions.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
        <div className="mixer-line">{voiceText}</div>
        <div className="mixer-line">
          <button type="button" className="btn-secondary" disabled={busy || reading} onClick={() => fileRef.current?.click()}>Choose music file</button>
          <button type="button" className="btn-secondary" disabled={!musicRef.current} onClick={() => { musicRef.current = null; setMusicText(''); }}>Remove</button>
          <input ref={fileRef} type="file" accept={MUSIC_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={(e) => onMusicChosen(e.target.files && e.target.files[0])} />
        </div>
        <div className="mixer-line">{musicText}</div>
      </div>
    </div>
  );
}

async function decodeAudio(bytes) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) throw new Error('This browser cannot decode audio.');
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    const channels = [];
    for (let c = 0; c < decoded.numberOfChannels; c += 1) channels.push(decoded.getChannelData(c));
    return { channels, sampleRate: decoded.sampleRate };
  } finally {
    if (typeof ctx.close === 'function') ctx.close().catch(() => {});
  }
}