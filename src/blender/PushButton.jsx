import { sendToBlender } from './send.js';

export default function PushButton({ getClip, onLog, disabled = false, title = '', className = '' }) {
  return (
    <button type="button" className={className} disabled={disabled} aria-label="Push to Blender"
      title={disabled ? title : 'Push to Blender'}
      onClick={(event) => { event.stopPropagation(); sendToBlender({ getClip, onLog }); }}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
      </svg>
    </button>
  );
}
