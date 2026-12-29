import { useState } from 'react';
import { modelDisabledReason, modelInUse, modelVoiceChoices, modelVoiceName, modelShortLabel } from './modelsModel.js';

export default function ModelsPanel({ providers, providerId, voice, kokoroVoices, isBusy, onPick }) {
  const [tab, setTab] = useState(providerId);
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceCustom, setVoiceCustom] = useState(false);

  // Open on the provider in use. Switching provider tabs also clears any
  // custom ID typed for another provider, so a voice from one provider is
  // never saved under a different one.
  const [seenProvider, setSeenProvider] = useState(providerId);
  if (seenProvider !== providerId) {
    setSeenProvider(providerId);
    setTab(providerId);
  }
  const [seenTab, setSeenTab] = useState(tab);
  if (seenTab !== tab) {
    setSeenTab(tab);
    setVoiceCustom(false);
    setVoiceInput('');
  }

  const provider = providers.find((p) => p.id === tab) || providers[0];
  const { named, plain } = modelVoiceChoices(provider, kokoroVoices);
  const disabled = isBusy;
  const reason = modelDisabledReason(isBusy);

  // Picking a row commits provider and voice at once; clicking a tab alone
  // changes nothing, and the custom ID input only sends on Enter.
  const confirmCustom = () => {
    const id = voiceInput.trim();
    if (id === '') return;
    setVoiceCustom(false);
    pick(id);
  };

  const pick = (rowVoice) => {
    if (rowVoice === '__custom__') { setVoiceCustom(true); return; }
    setVoiceCustom(false);
    onPick(tab, rowVoice);
  };

  const rows = [];
  // Random and Custom ID are offered only where the old Settings offered them
  // (providers with named voices: Fish). Plain-voice providers (HeyGen) and
  // Kokoro never had Random or Custom ID in Settings.
  if (named.length > 0) rows.push({ id: 'random', label: 'Random', voice: '', inUse: modelInUse(tab, '', providerId, voice) });
  for (const v of named) rows.push({ id: v.id, label: modelVoiceName(provider, v.id), voice: v.id, inUse: modelInUse(tab, v.id, providerId, voice) });
  for (const v of plain) rows.push({ id: v, label: modelVoiceName(provider, v), voice: v, inUse: modelInUse(tab, v, providerId, voice) });
  if (named.length > 0) rows.push({ id: '__custom__', label: 'Custom ID...', voice: '__custom__', inUse: false });

  return (
    <div className="library-inline" role="region" aria-label="Models">
      <div className="slash-tabs library-tabs" role="tablist" aria-label="Provider">
        {providers.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={tab === p.id} className={tab === p.id ? 'active' : ''} onClick={() => setTab(p.id)}>{modelShortLabel(p)}</button>
        ))}
      </div>
      {disabled ? <div className="models-reason">{reason}</div> : null}
      <div className="models-list" role="list" aria-label="Voices">
        {rows.map((row) => (
          <div key={row.id} role="button" tabIndex={0} aria-disabled={disabled ? 'true' : undefined} title={disabled ? reason : (row.inUse ? 'In use' : row.label)} onClick={disabled ? undefined : () => pick(row.voice)} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) { e.preventDefault(); pick(row.voice); } }} className={'models-row' + (row.inUse ? ' in-use' : '') + (disabled ? ' disabled' : '')}>
            <span className="models-row-name">{row.label}</span>
            {row.inUse ? <span className="models-in-use" title="In use">In use</span> : null}
          </div>
        ))}
        {rows.length === 0 && <div className="models-empty">No voices for this provider.</div>}
      </div>
      {voiceCustom ? (
        <div style={{ display: 'flex', gap: 6 }}>
          <input type="text" value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} aria-label="Voice ID" className="models-custom" placeholder="Paste a voice ID" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmCustom(); } }} />
          <button type="button" onClick={confirmCustom} disabled={voiceInput.trim() === ''}>Confirm</button>
        </div>
      ) : null}
    </div>
  );
}
