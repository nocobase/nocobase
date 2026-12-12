import type { Location, Path } from 'react-router';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type Context,
} from 'react';

/**
 * How the navigation a guard decides on started: `push` and `replace` come from code below the boundary (a link,
 * `navigate()`, an overlay's close); `pop` is everything else, such as browser back and forward, the phone's back
 * gesture, or a location changed outside the boundary.
 */
export interface NavigationAttempt {
  readonly action: 'push' | 'replace' | 'pop';
  /** Destination relative to the application's router basename. */
  readonly destination?: Partial<Path>;
}

/** The history state key that marks a same-URL entry an open overlay pushed. Its value is the overlay's depth. */
const OVERLAY_ENTRY_KEY = 'nocobaseOverlayEntry';

/**
 * The history state for an entry an overlay pushes over the current location: the location's own state, marked with
 * the overlay's depth (1 for the first overlay, 2 for one opened over it). Push it at the current URL with
 * `navigate(location, { state: overlayEntryState(location.state, depth) })`, so browser Back closes the overlay
 * instead of leaving the page. The boundary lets such entries through without asking the page's guards.
 */
export function overlayEntryState(
  state: unknown,
  depth: number,
): Record<string, unknown> {
  const base =
    state !== null && typeof state === 'object'
      ? (state as Record<string, unknown>)
      : {};
  return { ...base, [OVERLAY_ENTRY_KEY]: depth };
}

/** The overlay depth an entry's history state carries, 0 for an ordinary entry. */
export function overlayEntryDepth(state: unknown): number {
  const depth =
    state !== null && typeof state === 'object'
      ? (state as Record<string, unknown>)[OVERLAY_ENTRY_KEY]
      : undefined;
  return typeof depth === 'number' && Number.isInteger(depth) && depth > 0
    ? depth
    : 0;
}

/**
 * Whether moving between two locations only opens or closes overlays: the same pathname, search and hash, with at
 * least one side an overlay entry. Such a move leaves the page in place, so the page's guards are not asked.
 */
export function isOverlayEntryChange(
  from: Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>,
  to: Partial<Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>>,
): boolean {
  return (
    (to.pathname ?? from.pathname) === from.pathname &&
    (to.search ?? '') === from.search &&
    (to.hash ?? '') === from.hash &&
    (overlayEntryDepth(from.state) > 0 || overlayEntryDepth(to.state) > 0)
  );
}

export type NavigationGuard = (
  attempt: NavigationAttempt,
) => boolean | Promise<boolean>;
export const NavigationGuardContext: Context<Set<NavigationGuard> | null> =
  createContext<Set<NavigationGuard> | null>(null);

/** Registers a leave decision with the application's stable navigation boundary. */
export function useNavigationGuard(guard: NavigationGuard): void {
  const guards = useContext(NavigationGuardContext);
  const guardRef = useRef(guard);
  useLayoutEffect(() => {
    guardRef.current = guard;
  }, [guard]);
  useLayoutEffect(() => {
    if (!guards)
      throw new Error('useNavigationGuard requires NavigationGuardProvider.');
    const decide = (attempt: NavigationAttempt): boolean | Promise<boolean> =>
      guardRef.current(attempt);
    guards.add(decide);
    return () => {
      guards.delete(decide);
    };
  }, [guards]);
}

export function runNavigationGuards(
  guards: ReadonlySet<NavigationGuard>,
  attempt: NavigationAttempt,
): boolean | Promise<boolean> {
  const remaining = [...guards];
  const next = (): boolean | Promise<boolean> => {
    const guard = remaining.shift();
    if (!guard) return true;
    const decision = guard(attempt);
    return typeof decision === 'boolean'
      ? decision && next()
      : decision.then((allowed) => allowed && next());
  };
  return next();
}
