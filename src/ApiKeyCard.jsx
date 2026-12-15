export function ApiKeyCard({ keyInput, setKeyInput, handleSaveKey, handleClearKey }) {
  return (
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">API key</span></div>
              <input className="api-key-input" type="password" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="••••••••" aria-label="API key" />
            </div>
            <div className="settings-row buttons-row">
              <div className="row">
                <button className="btn-primary" onClick={handleSaveKey}>Save</button>
                <button className="btn-danger" onClick={handleClearKey}>Clear</button>
              </div>
            </div>
          </section>
  );
}
