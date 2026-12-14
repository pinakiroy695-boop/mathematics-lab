import { Component, ErrorInfo, ReactNode } from 'react';
import { logDiagnostic, isChunkLoadFailure, isNetworkFailure } from '../../lib/diagnostics';
import { DataLoadError, NetworkErrorPage, ServerErrorPage } from './ErrorScreens';

interface Props {
  children: ReactNode;
  /** Changing this value clears a caught error (for example on navigation). */
  resetKey?: string;
  /** Where the failure happened, for developer diagnostics. */
  scope?: string;
  /** Render an inline notice instead of a full page (keeps the section around it). */
  compact?: boolean;
}

interface State {
  error: Error | null;
}

/**
 * Catches render-time failures in its subtree and replaces only that subtree.
 * The navigation shell stays in place, so the student can always move away.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logDiagnostic(this.props.scope ?? 'render', error);
    if (typeof console !== 'undefined') {
      // Component stack is developer-only; it never reaches the interface.
      console.error('[Mathematics Lab] component stack', info.componentStack);
    }
  }

  componentDidUpdate(previous: Props) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private reset = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    if (typeof window !== 'undefined') window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunk = isChunkLoadFailure(error);
    const network = isNetworkFailure(error);

    if (this.props.compact) {
      return (
        <DataLoadError
          title={chunk ? 'This page did not finish loading' : 'This section could not be displayed'}
          message={
            chunk
              ? 'A part of the app failed to load, usually because a new version was published while this tab was open. Reloading will fix it.'
              : 'Something in this section failed. The rest of the page is still usable.'
          }
          onRetry={chunk ? this.reload : this.reset}
        />
      );
    }

    if (network) return <NetworkErrorPage onRetry={this.reload} />;
    if (chunk) {
      return (
        <DataLoadError
          title="This page did not finish loading"
          message="A part of the app failed to load. Reload the page to pick up the latest version."
          onRetry={this.reload}
        />
      );
    }
    return <ServerErrorPage onRetry={this.reset} />;
  }
}
