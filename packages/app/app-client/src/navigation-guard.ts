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
 * The page states an overlay entry carries over unchanged: none, or a plain object (the shape `navigate(to, { state })`
 * callers pass). Any other value cannot sit beside the marker without changing its shape; an overlay over such a page
 * pushes an entry without it, and the boundary then treats moving to or from that entry as an ordinary navigation.
 */
export type OverlayBaseState =
  Readonly<Record<string, unknown>> | null | undefined;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value) as unknown;
  return prototype === Object.prototype || prototype === null;
}

/**
 * The history state for an entry an overlay pushes over the current location: the location's own state, marked with
 * the overlay's depth (1 for the first overlay, 2 for one opened over it). Push it at the current URL with
 * `navigate(location, { state: overlayEntryState(location.state, depth) })`, so browser Back closes the overlay
 * instead of leaving the page. The boundary lets such entries through without asking the page's guards.
 */
export function overlayEntryState(
  state: OverlayBaseState,
  depth: number,
): Record<string, unknown> {
  return { ...(isPlainObject(state) ? state : {}), [OVERLAY_ENTRY_KEY]: depth };
}

/** The overlay depth an entry's history state carries, 0 for an ordinary entry. */
export function overlayEntryDepth(state: unknown): number {
  const depth = isPlainObject(state) ? state[OVERLAY_ENTRY_KEY] : undefined;
  return typeof depth === 'number' && Number.isInteger(depth) && depth > 0
    ? depth
    : 0;
}

/** The page's own part of an entry's state: the overlay marker removed, and an empty object read as no state. */
function pageState(state: unknown): unknown {
  if (!isPlainObject(state)) return state ?? undefined;
  const { [OVERLAY_ENTRY_KEY]: _marker, ...rest } = state;
  return Object.keys(rest).length > 0 ? rest : undefined;
}

/**
 * Structural equality of history states. Browsers store a structured clone, so an entry reached by Back holds an equal
 * copy, not the same object. Only plain objects, arrays and primitives compare by value; any other object is equal only
 * to itself, which errs towards asking the guards.
 */
function sameState(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    return a.every((item, index) => sameState(item, b[index]));
  }
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        sameState(a[key], b[key]),
    )
  );
}

/**
 * Whether moving between two locations only opens or closes overlays: the same pathname, search and hash, a different
 * overlay depth, and otherwise equal state. Such a move leaves the page in place, so the page's guards are not asked.
 * A move that keeps the depth, or changes the page's own state (another record at the same URL), is an ordinary
 * navigation.
 */
export function isOverlayEntryChange(
  from: Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>,
  to: Partial<Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>>,
): boolean {
  return (
    (to.pathname ?? from.pathname) === from.pathname &&
    (to.search ?? '') === from.search &&
    (to.hash ?? '') === from.hash &&
    overlayEntryDepth(from.state) !== overlayEntryDepth(to.state) &&
    sameState(pageState(from.state), pageState(to.state))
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
