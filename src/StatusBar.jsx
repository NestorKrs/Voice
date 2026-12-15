export default function StatusBar({ statusIsError, events, selectedChars, showEvents, setShowEvents }) {
  return (
    <>
      <div className={statusIsError ? 'statusbar err' : 'statusbar'} onClick={() => setShowEvents((v) => !v)}>
        {events[0] || 'ready'}
        {selectedChars > 0 ? <span className="status-selected">Selected: {selectedChars} chars</span> : null}
      </div>
      {showEvents ? (
        <div className="eventlist">
          {events.map((e, i) => (<div key={i}>{e}</div>))}
        </div>
      ) : null}
    </>
  );
}