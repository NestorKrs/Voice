import { groupsFor } from './shortcuts.js';

// Shortcuts panel: floats under the top bar, lists only code-verified shortcuts.
export function ShortcutsPanel({ view, onClose }) {
  const groups = groupsFor(view);
  return (
    <div className="shortcuts-panel" role="dialog" aria-modal="false" aria-label="Keyboard shortcuts">
      <div className="shortcuts-head">
        <span className="shortcuts-title">Shortcuts</span>
        <button className="icon-btn" title="Close shortcuts" aria-label="Close shortcuts" onClick={onClose}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      {groups.map((group) => (
        <div className="shortcuts-group" key={group.id}>
          <h4>{group.title}{group.current ? <span className="shortcuts-now"> now</span> : null}</h4>
          {group.items.map((item) => (
            <div className="shortcuts-row" key={item.id}>
              <span className="shortcuts-keys">
                {item.keys.map((key, i) => (
                  <span className="shortcuts-chord" key={key}>
                    {i > 0 ? <span className="shortcuts-plus">+</span> : null}
                    <kbd>{key}</kbd>
                  </span>
                ))}
                {item.or ? (
                  <span className="shortcuts-alt">
                    <span className="shortcuts-or">or</span>
                    {item.or.map((key, i) => (
                      <span className="shortcuts-chord" key={key}>
                        {i > 0 ? <span className="shortcuts-plus">+</span> : null}
                        <kbd>{key}</kbd>
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
              <span className="shortcuts-text">{item.text}</span>
            </div>
          ))}
        </div>
      ))}
      <div className="shortcuts-foot">Open this list with the keyboard button in the top bar or with the ? key.</div>
    </div>
  );
}
