import { eventLevel } from './eventLevel.js';

export default function StatusBar({ statusIsError, events, selectedChars, showEvents, setShowEvents }) {
  const latest = events[0];
  const latestIsError = Boolean(latest) && eventLevel(latest) === 'error';
  return (
    <>
      <div className={statusIsError ? 'statusbar err' : 'statusbar'} onClick={() => setShowEvents((v) => !v)}>
        {latestIsError ? latest : ''}
        {selectedChars > 0 ? <span className="status-selected">Selected: {selectedChars} chars</span> : null}
      </div>
      {showEvents ? (
        <div className="eventlist">
          {events.map((e, i) => (<div key={i} className={eventLevel(e) === 'error' ? 'event-error' : ''}>{e}</div>))}
        </div>
      ) : null}
    </>
  );
}