import { useState, useEffect } from 'react';

// Local state keeps the chunk list from re-rendering on every slider move.
export function FontWeightControl({ label, initial, onCommit }) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    document.body.style.setProperty('--font-weight', String(value));
  }, [value]);
  const commit = () => onCommit(value);
  return (
    <div className="settings-slider-setting">
      <div className="settings-row">
        <div className="row-text"><span className="row-label">{label}</span></div>
        <div className="row-value">{value}</div>
      </div>
      <div className="pill-slider font-weight-slider" style={{ '--val': (value - 100) / 700 }}>
        <input className="weight-slider" type="range" min="100" max="800" step="100" value={value} aria-label={label}
          onChange={(e) => setValue(Number(e.target.value))}
          onPointerUp={commit} onKeyUp={commit} />
        <span className="slider-bubble">{value}</span>
      </div>
    </div>
  );
}

// Local state keeps the chunk list from re-rendering on every slider move.
export function LeadingControl({ label, initial, onCommit }) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    document.body.style.setProperty('--leading', String(value));
  }, [value]);
  const commit = () => onCommit(value);
  return (
    <div className="settings-slider-setting">
      <div className="settings-row">
        <div className="row-text"><span className="row-label">{label}</span></div>
        <div className="row-value">{value.toFixed(1)}</div>
      </div>
      <div className="pill-slider font-leading-slider" style={{ '--val': (value - 1) / 1.5 }}>
        <input className="leading-slider" type="range" min="1" max="2.5" step="0.1" value={value} aria-label={label}
          onChange={(e) => setValue(Number(e.target.value))}
          onPointerUp={commit} onKeyUp={commit} />
        <span className="slider-bubble">{value.toFixed(1)}</span>
      </div>
    </div>
  );
}

// Plain text toggle for settings - the style the daily limit buttons use
export function TextToggle({ children, onClick, selected, disabled, title, ariaLabel }) {
  return (
    <button
      className={`segmented-text-button ${selected ? 'active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={selected}
    >
      {children}
    </button>
  );
}