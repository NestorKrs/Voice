import { TextToggle } from './DisplayControls.jsx';

export default function DownloadFormatCard({ downloadFormatInput, handleDownloadFormatChange }) {
  return (
          <section className="settings-card">
            <div className="settings-row">
              <div className="row-text"><span className="row-label">Download format</span></div>
              <div className="segmented-text-picker wide">
                <TextToggle
                  onClick={() => handleDownloadFormatChange('wav')}
                  selected={downloadFormatInput === 'wav'}
                  title="WAV format"
                  ariaLabel="WAV format"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                  <span>WAV</span>
                </TextToggle>
                <TextToggle
                  onClick={() => handleDownloadFormatChange('mp3')}
                  selected={downloadFormatInput === 'mp3'}
                  title="MP3 format"
                  ariaLabel="MP3 format"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                  <span>MP3</span>
                </TextToggle>
              </div>
            </div>
          </section>
  );
}