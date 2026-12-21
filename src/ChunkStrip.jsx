import { labelFor, labelMode } from './chunkStrip.js';

export default function ChunkStrip({ segments, progress, onSelect, control, options, value, label = 'Chunks' }) {
  if (options) {
    if (!options || options.length === 0) return null;
    return (
      <div className="chunk-strip" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={'chunk-seg chunk-seg-part' + (option.value === value ? ' chunk-seg-selected' : '')}
            disabled={option.disabled}
            title={option.title}
            aria-label={option.label}
            aria-pressed={option.value === value}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }
  if (!segments || segments.length === 0) return null;
  const mode = labelMode(segments.length);
  const total = segments[segments.length - 1].to + 1;
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  return (
    <div className="chunk-strip" role="group" aria-label="Chunks">
      {segments.map((segment) => {
        const label = segment.count > 1
          ? `Parts ${segment.from + 1} to ${segment.to + 1} of ${total}, ${segment.state}`
          : `Part ${segment.from + 1} of ${total}, ${segment.state}`;
        const hasControl = Boolean(control) && control.index >= segment.from && control.index <= segment.to;
        const resumeClass = hasControl && control.kind === 'play' ? ' chunk-seg-resume' : '';
        const style = segment.state === 'playing' ? { '--fill': `${clamped}%` } : undefined;
        return (
          <button
            key={segment.from}
            type="button"
            className={`chunk-seg chunk-seg-${segment.state} chunk-seg-${mode}${hasControl ? ' chunk-seg-ctl' : ''}${resumeClass}`}
            aria-label={label}
            title={`${label}. Click to jump.`}
            style={style}
            onClick={() => onSelect(segment.from)}
          >
            {hasControl ? (
              <span
                className="chunk-ctl"
                role="button"
                tabIndex={0}
                aria-label={control.kind === 'stop' ? 'Stop generating' : 'Resume generating'}
                title={control.kind === 'stop' ? 'Stop generating' : 'Resume generating'}
                onClick={(event) => {
                  event.stopPropagation();
                  event.preventDefault();
                  control.onClick();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.stopPropagation();
                    event.preventDefault();
                    control.onClick();
                  }
                }}
              >
                <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
                  {control.kind === 'stop'
                    ? <rect x="1" y="1" width="8" height="8" fill="currentColor" />
                    : <path d="M2 1.5 8.5 5 2 8.5z" fill="currentColor" />}
                </svg>
              </span>
            ) : null}
            {labelFor(segment, mode)}
          </button>
        );
      })}
    </div>
  );
}

export function ChunkFailure({ text, actions }) {
  if (!text) return null;
  return (
    <div className="chunk-failure">
      <span>{text}</span>
      {(actions || []).map((action) => (
        <button
          key={action.key}
          type="button"
          className="btn-secondary"
          disabled={action.disabled}
          title={action.title}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}