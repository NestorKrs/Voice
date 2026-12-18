export default function ChunkStrip({ segments, progress, selected, detailText, actions, onSelect, total }) {
  if (!segments || segments.length === 0) return null;
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const selectedSegment = segments.find((s) => selected >= s.from && selected <= s.to);
  const failed = Boolean(selectedSegment && selectedSegment.state === 'failed');
  return (
    <div className="chunk-strip" role="group" aria-label="Chunks">
      {segments.map((segment) => {
        const label = segment.count > 1
          ? `Chunks ${segment.from + 1} to ${segment.to + 1} of ${total}, ${segment.state}`
          : `Chunk ${segment.from + 1} of ${total}, ${segment.state}`;
        const style = segment.state === 'playing' ? { '--fill': `${clamped}%` } : undefined;
        return (
          <button
            key={segment.from}
            type="button"
            className={`chunk-seg chunk-seg-${segment.state}${selected >= segment.from && selected <= segment.to ? ' chunk-seg-selected' : ''}`}
            aria-label={label}
            title={`${label} Click to jump.`}
            style={style}
            onClick={() => onSelect(segment.from)}
          />
        );
      })}
      {detailText ? (
        <div className="chunk-strip-detail">
          <span className={failed ? 'chunk-strip-detail-failed' : undefined}>{detailText}</span>
          {actions.map((action) => (
            <button
              key={action.key}
              type="button"
              disabled={action.disabled}
              title={action.title}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}