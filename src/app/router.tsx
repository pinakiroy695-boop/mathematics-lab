import { CSSProperties, useCallback, useEffect, useState, ReactNode } from 'react';
import { ModuleId } from '../types';
import { MODULE_BY_ID } from '../content/curriculum';

export type Route =
  | { name: 'home' }
  | { name: 'overview' }
  | { name: 'module'; moduleId: ModuleId }
  | { name: 'lesson'; moduleId: ModuleId; topicId: string }
  | { name: 'classes' }
  | { name: 'topics' }
  | { name: 'practice' }
  | { name: 'revision' }
  | { name: 'exam' }
  | { name: 'history' }
  | { name: 'help' }
  | { name: 'olympiad' }
  | { name: 'reference' }
  | { name: 'progress' }
  | { name: 'settings' }
  | { name: 'faq' }
  | { name: 'terms' }
  | { name: 'lab' }
  | { name: 'graphingCalculator' }
  | { name: 'geometryBoard' }
  | { name: 'experiment'; experimentId: string; from?: string }
  | { name: 'error' }
  | { name: 'notfound'; path: string };

/** Only a same-site lesson address may be preserved as a return context. */
function parseReturnContext(query: string): string | undefined {
  const from = new URLSearchParams(query).get('from');
  if (!from) return undefined;
  return /^module\/[A-Za-z0-9]+\/[A-Za-z0-9-]+$/.test(from) ? from : undefined;
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const queryIndex = raw.indexOf('?');
  const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
  const query = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';
  const clean = pathPart.replace(/\/+$/, '');
  if (!clean) return { name: 'home' };
  const segments = clean
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      // A malformed percent-escape (a truncated or hand-edited address) must
      // fall through to the not-found page, not throw while rendering.
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });

  if (segments[0] === 'overview') return { name: 'overview' };
  if (segments[0] === 'module' && segments[1]) {
    const moduleId = segments[1] as ModuleId;
    if (!MODULE_BY_ID[moduleId]) return { name: 'notfound', path: clean };
    if (segments[2]) return { name: 'lesson', moduleId, topicId: segments[2] };
    return { name: 'module', moduleId };
  }
  if (segments[0] === 'classes') return { name: 'classes' };
  if (segments[0] === 'topics') return { name: 'topics' };
  if (segments[0] === 'practice') return { name: 'practice' };
  if (segments[0] === 'revision') return { name: 'revision' };
  if (segments[0] === 'exam') return { name: 'exam' };
  if (segments[0] === 'history') return { name: 'history' };
  if (segments[0] === 'help') return { name: 'help' };
  if (segments[0] === 'olympiad') return { name: 'olympiad' };
  if (segments[0] === 'reference') return { name: 'reference' };
  if (segments[0] === 'progress') return { name: 'progress' };
  if (segments[0] === 'settings') return { name: 'settings' };
  if (segments[0] === 'faq') return { name: 'faq' };
  if (segments[0] === 'terms') return { name: 'terms' };
  if (segments[0] === 'graphing-calculator') return { name: 'graphingCalculator' };
  if (segments[0] === 'geometry-board') return { name: 'geometryBoard' };
  if (segments[0] === 'lab') {
    if (segments[1]) return { name: 'experiment', experimentId: segments[1], from: parseReturnContext(query) };
    return { name: 'lab' };
  }
  if (segments[0] === 'error') return { name: 'error' };
  if (segments[0] === '404') return { name: 'notfound', path: clean };
  return { name: 'notfound', path: clean };
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'home': return '#/';
    case 'overview': return '#/overview';
    case 'module': return `#/module/${route.moduleId}`;
    case 'lesson': return `#/module/${route.moduleId}/${route.topicId}`;
    case 'classes': return '#/classes';
    case 'topics': return '#/topics';
    case 'practice': return '#/practice';
    case 'revision': return '#/revision';
    case 'exam': return '#/exam';
    case 'history': return '#/history';
    case 'help': return '#/help';
    case 'olympiad': return '#/olympiad';
    case 'reference': return '#/reference';
    case 'progress': return '#/progress';
    case 'settings': return '#/settings';
    case 'faq': return '#/faq';
    case 'terms': return '#/terms';
    case 'lab': return '#/lab';
    case 'graphingCalculator': return '#/graphing-calculator';
    case 'geometryBoard': return '#/geometry-board';
    case 'experiment':
      return `#/lab/${route.experimentId}${route.from ? `?from=${encodeURIComponent(route.from)}` : ''}`;
    case 'error': return '#/error';
    case 'notfound': return route.path ? `#/${route.path}` : '#/404';
    default: return '#/';
  }
}

export function navigate(path: string): void {
  if (!path.startsWith('#')) path = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (window.location.hash === path) return;
  window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

export function Link({
  to,
  children,
  className,
  onClick,
  ariaLabel,
  ariaCurrent,
  style,
}: {
  to: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  ariaCurrent?: 'page' | undefined;
  style?: CSSProperties;
}) {
  const handle = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      navigate(to);
      onClick?.();
    },
    [to, onClick],
  );
  return (
    <a href={to.startsWith('#') ? to : `#${to}`} className={className} onClick={handle} aria-label={ariaLabel} aria-current={ariaCurrent} style={style}>
      {children}
    </a>
  );
}
