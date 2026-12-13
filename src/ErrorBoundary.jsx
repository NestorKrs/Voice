// Top-level error boundary around <App />. A render throw anywhere in the
// reader or the clip editor must not leave a blank screen: the fallback shows
// the error message and a Reload button. It logs to the console and never
// touches storage, so reloading keeps the text and the API key.
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error: error || new Error('The app failed.') };
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const message = error && error.message ? error.message : String(error);
    return (
      <div
        role="alert"
        style={{
          maxWidth: 640,
          margin: '24px auto',
          padding: 16,
          background: 'var(--bg-card)',
          border: '1px solid var(--line)',
          borderRadius: 8,
          color: 'var(--text)',
          font: '13px/1.5 var(--font)',
        }}
      >
        <p style={{ margin: '0 0 8px', color: 'var(--danger)' }}>Something went wrong.</p>
        <pre style={{ margin: '0 0 12px', whiteSpace: 'pre-wrap', color: 'var(--muted)' }}>{message}</pre>
        <button type="button" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}