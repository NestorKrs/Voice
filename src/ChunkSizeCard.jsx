import { TextToggle } from './DisplayControls.jsx';

export function ChunkSizeCard({ chunkInput, setChunkInput, lookInput, setLookInput, dailyInput, setDailyInput }) {
  return (
          <section className="settings-card">
            <div className="settings-row duo">
              <div className="row-text"><span className="row-label">Chunk size</span></div>
              <input type="number" value={chunkInput} onChange={(e) => setChunkInput(e.target.value)} className="tiny-input" aria-label="Chunk size" />
              <div className="row-text"><span className="row-label">Lookahead</span></div>
              <input type="number" value={lookInput} onChange={(e) => setLookInput(e.target.value)} className="tiny-input" aria-label="Lookahead" />
            </div>
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Daily limit</span></div>
              <div className="segmented-text-picker">
                <TextToggle
                  onClick={() => setDailyInput(50)}
                  selected={dailyInput === 50}
                  title="50 requests per day"
                  ariaLabel="50 requests per day"
                >
                  50
                </TextToggle>
                <TextToggle
                  onClick={() => setDailyInput(1000)}
                  selected={dailyInput === 1000}
                  title="1000 requests per day (needs $10 lifetime credit)"
                  ariaLabel="1000 requests per day"
                >
                  1000
                </TextToggle>
              </div>
            </div>
            <div className="footnote">1000 needs $10 of lifetime credit purchases on OpenRouter. The app cannot check this.</div>
          </section>
  );
}
