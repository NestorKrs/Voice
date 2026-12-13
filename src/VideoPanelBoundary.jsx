// Error boundary for the video dock only. A render error inside the picture,
// its controls or the SRT button must not take down the Mixer: the fallback
// shows the message and a Remove video button. It is a class because error
// boundaries need getDerivedStateFromError; no dependency is added.
import { Component } from 'react';

export class VideoPanelBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error: error || new Error('The video panel failed.') };
  }

  componentDidCatch(error, info) {
    if (this.props.onError) this.props.onError(error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const message = error && error.message ? error.message : 'The video panel failed.';
    return (
      <div className="mixer-video-boundary" role="alert">
        <div className="mixer-video-boundary-message">{message}</div>
        <button
          type="button"
          className="video-rail-action"
          onClick={() => {
            this.setState({ error: null });
            if (this.props.onRemove) this.props.onRemove();
          }}
        >
          Remove video
        </button>
      </div>
    );
  }
}