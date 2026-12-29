export function ApiKeyCard({ keyInput, setKeyInput, handleSaveKey, handleClearKey }) {
  return (
    <div className="settings-row api-key-row">
      <div className="row-text"><span className="row-label">API key</span></div>
      <input className="api-key-input" type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="••••••••" aria-label="API key" />
      <button className="btn-secondary" onClick={handleSaveKey}>Save</button>
      <button className="btn-danger" onClick={handleClearKey}>Clear</button>
    </div>
  );
}