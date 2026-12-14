import { ReactNode } from 'react';
import { Link } from '../../app/router';
import { Button } from '../ui';

/**
 * Shared visual language for every failure state. Each screen is an ordinary
 * page region: it uses the same serif heading, hairline borders and restrained
 * surfaces as the rest of Mathematics Lab.
 */

interface ErrorScreenProps {
  mark?: string;
  eyebrow?: string;
  title: string;
  message: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function ErrorScreen({ mark = '∑', eyebrow, title, message, actions, children }: ErrorScreenProps) {
  return (
    <div className="error-screen" role="alert">
      <div className="error-screen-mark" aria-hidden="true">{mark}</div>
      {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
      <h1>{title}</h1>
      <p className="error-screen-message">{message}</p>
      {children}
      {actions ? <div className="error-screen-actions">{actions}</div> : null}
    </div>
  );
}

export function NotFoundPage({ path }: { path?: string }) {
  return (
    <ErrorScreen
      mark="404"
      eyebrow="Error 404"
      title="Page not found."
      message="The page you're looking for doesn't exist or may have been moved."
      actions={
        <>
          <Link to="/overview" className="btn btn-primary">Open the learning dashboard</Link>
          <Link to="/" className="btn">Back to the homepage</Link>
          <Button variant="ghost" onClick={() => goBack('/overview')}>Go back</Button>
        </>
      }
    >
      {path ? (
        <p className="error-screen-detail">
          The address <span className="mono">#{path}</span> does not match any page in Mathematics Lab.
        </p>
      ) : null}
    </ErrorScreen>
  );
}

export function ServerErrorPage({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorScreen
      mark="!"
      eyebrow="Unexpected error"
      title="Something went wrong."
      message="We couldn't complete your request. Please try again."
      actions={
        <>
          {onRetry ? <Button variant="primary" onClick={onRetry}>Try again</Button> : null}
          <Link to="/overview" className="btn">Go to the dashboard</Link>
          <Link to="/" className="btn btn-ghost">Back to the homepage</Link>
        </>
      }
    >
      <p className="error-screen-detail">
        Your saved progress is stored in this browser and has not been affected. If the problem continues, reload the
        page.
      </p>
    </ErrorScreen>
  );
}

export function NetworkErrorPage({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorScreen
      mark="↯"
      eyebrow="Connection problem"
      title="You're having trouble connecting."
      message="Check your internet connection and try again."
      actions={
        <>
          {onRetry ? <Button variant="primary" onClick={onRetry}>Try again</Button> : null}
          <Button onClick={() => window.location.reload()}>Reload the page</Button>
        </>
      }
    >
      <p className="error-screen-detail">
        Mathematics Lab runs in your browser, so lessons you have already opened can still be read while you
        reconnect.
      </p>
    </ErrorScreen>
  );
}

/**
 * In-page failure notice. Used when one section fails to load so the rest of
 * the page — and the user's place in it — stays available.
 */
export function DataLoadError({
  title = 'This section could not be loaded',
  message = 'The content did not arrive. Your other work is unaffected.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="data-error" role="alert">
      <div className="data-error-head">
        <strong>{title}</strong>
        <span className="tiny muted">The rest of the page is still usable.</span>
      </div>
      <p className="small">{message}</p>
      {onRetry ? (
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <Button size="sm" variant="primary" onClick={onRetry}>Try loading again</Button>
        </div>
      ) : null}
    </div>
  );
}

function goBack(fallback: string) {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    window.history.back();
    return;
  }
  window.location.hash = fallback.startsWith('#') ? fallback : `#${fallback}`;
}
