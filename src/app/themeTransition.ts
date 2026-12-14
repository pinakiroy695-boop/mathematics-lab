import { flushSync } from 'react-dom';
import type { MouseEvent as ReactMouseEvent } from 'react';

type ViewTransitionHandle = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionHandle;
};

type PropertyRegistrar = {
  registerProperty?: (definition: {
    name: string;
    syntax: string;
    inherits: boolean;
    initialValue: string;
  }) => void;
  supports?: (property: string, value: string) => boolean;
};

let softRipple: boolean | undefined;

/**
 * The feathered reveal grows a mask by animating `--ripple-progress`.
 * Registering that property is what makes the length interpolate, and it also
 * tells us the browser is able to run the soft variant at all.
 */
function supportsSoftRipple(): boolean {
  if (softRipple !== undefined) return softRipple;
  softRipple = false;
  if (typeof CSS === 'undefined') return false;

  const css = CSS as typeof CSS & PropertyRegistrar;
  if (!css.registerProperty || typeof css.supports !== 'function') return false;
  if (!css.supports('mask-image', 'radial-gradient(circle, #000, transparent)')) return false;

  try {
    css.registerProperty({
      name: '--ripple-progress',
      syntax: '<length>',
      inherits: false,
      initialValue: '0px',
    });
    softRipple = true;
  } catch {
    softRipple = false;
  }

  return softRipple;
}

export function prefersReducedMotion(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    document.documentElement.dataset.reduceMotion === 'true' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

/**
 * Swap the theme with a soft, pointer-anchored reveal. Falls back to an
 * instant swap when view transitions or motion are unavailable.
 *
 * The reveal itself lives in CSS (`index.css` / `landing.css`) so both the
 * app shell and the landing page share one motion language.
 */
export function runThemeTransition(
  event: ReactMouseEvent<Element> | undefined,
  apply: () => void,
): void {
  const doc = typeof document === 'undefined' ? null : (document as ViewTransitionDocument);

  if (!doc?.startViewTransition || prefersReducedMotion()) {
    apply();
    return;
  }

  const target = event?.currentTarget;
  const rect = target instanceof Element ? target.getBoundingClientRect() : null;
  const x = event?.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
  const y = event?.clientY || (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const root = document.documentElement;
  root.style.setProperty('--ripple-x', `${x}px`);
  root.style.setProperty('--ripple-y', `${y}px`);
  root.style.setProperty('--ripple-r', `${radius}px`);

  if (supportsSoftRipple()) root.dataset.ripple = 'soft';
  else delete root.dataset.ripple;

  const cleanup = () => {
    delete root.dataset.ripple;
  };

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(apply);
    });
    transition.finished.then(cleanup, cleanup);
  } catch {
    cleanup();
    apply();
  }
}
