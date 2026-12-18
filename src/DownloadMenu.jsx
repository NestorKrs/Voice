import { useState } from 'react';

export default function DownloadMenu({ items }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="download-menu"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="download-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Download <span aria-hidden="true">▾</span>
      </button>
      {open ? (
        <div className="download-menu-pop" role="menu">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              className="btn-secondary"
              disabled={item.disabled}
              title={item.title}
              onClick={() => {
                if (!item.disabled) item.onClick();
                setOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}