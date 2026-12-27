export function ChunkSizeCard({ chunkInput, setChunkInput, lookInput, setLookInput }) {
  return (
    <>
      <div className="library-row settings-row stack">
        <div className="row-text"><span className="row-label">Chunk size</span></div>
        <input type="number" value={chunkInput} onChange={(e) => setChunkInput(e.target.value)} className="tiny-input" aria-label="Chunk size" />
      </div>
      <div className="library-row settings-row stack">
        <div className="row-text"><span className="row-label">Lookahead</span></div>
        <input type="number" value={lookInput} onChange={(e) => setLookInput(e.target.value)} className="tiny-input" aria-label="Lookahead" />
      </div>
    </>
  );
}