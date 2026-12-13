// Error boundary around the whole MixerPanel. A render error inside the panel,
// its children or a child component must not take down the app: the fallback
// shows the message and a Close button that closes the Mixer. It is a class
// because error boundaries need getDerivedStateFromError; no dependency is added.
import { Component } from 'react';

export class MixerErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error: error || new Error('The Mixer failed.') };
  }

  componentDidCatch(error, info) {
    if (this.props.onError) this.props.onError(error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const message = error && error.message ? error.message : 'The Mixer failed.';
    return (
      <div className="mixer-error-panel" role="alert">
        <div className="mixer-error-panel-message">Mixer error: {message}</div>
        <button type="button" className="video-rail-action" onClick={() => this.props.onClose()}>
          Close
        </button>
      </div>
    );
  }
}