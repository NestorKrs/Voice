import { useEffect, useRef } from 'react';
import { labelFor, labelMode } from './chunkStrip.js';

export default function ChunkStrip({ segments, progress, onSelect, control, options, value, label = 'Chunks' }) {
  const stripRef = useRef(null);
  // The row scrolls itself under the pointer and follows the selected part; the
  // page never scrolls from a wheel over the row.
  useEffect(() => {
    const el = stripRef.current;
    if (!el || !options) return undefined;
    const onWheel = (event) => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      if (event.deltaX !== 0) {
        event.preventDefault();
        // Down/right wheel scrolls right; the old -= clamped a downward
        // wheel to scrollLeft 0 and left the row stuck.
        el.scrollLeft += event.deltaX;
        return;
      }
      if (event.deltaY !== 0) {
        event.preventDefault();
        el.scrollLeft += event.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [options]);
  useEffect(() => {
    const el = stripRef.current;
    if (!el || !options || value === undefined || value === null) return;
    const button = el.querySelector('[data-value="' + value + '"]');
    if (!button) return;
    el.scrollLeft = Math.max(0, button.offsetLeft - (el.clientWidth - button.offsetWidth) / 2);
  }, [options, value]);

  if (options) {
    if (!options || options.length === 0) return null;
    return (
      <div className="chunk-strip part-row" role="group" aria-label={label} ref={stripRef}>
        {options.map((option) => {
          const stateClass = option.state ? ' chunk-seg-state-' + option.state : '';
          const isActive = option.active || (option.value === value && String(option.value).startsWith('chunk-'));
          const busy = control && option.value === 'chunk-' + control.index;
          return (
            <button
              key={option.value}
              type="button"
              className={'chunk-seg chunk-seg-part' + stateClass + (isActive ? ' chunk-seg-selected' : '')}
              disabled={option.disabled}
              title={option.title || option.label}
              aria-label={option.ariaLabel || option.label}
              aria-pressed={option.value === value}
              data-value={option.value}
              data-state={option.state || ''}
              onClick={() => onSelect(option.value)}
            >
              {busy ? (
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
              {option.label}
            </button>
          );
        })}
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