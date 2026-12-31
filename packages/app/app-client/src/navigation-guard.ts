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

/** The history state key that marks a same-URL entry an open overlay pushed: `{ baseKey, depth }`. */
const OVERLAY_ENTRY_KEY = 'nocobaseOverlayEntry';

interface OverlayEntryMarker {
  /** `location.key` of the ordinary entry the overlays opened over; nested overlays inherit it. */
  readonly baseKey: string;
  /** 1 for the first overlay, 2 for one opened over it. */
  readonly depth: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value) as unknown;
  return prototype === Object.prototype || prototype === null;
}

function overlayEntryMarker(state: unknown): OverlayEntryMarker | null {
  const marker = isPlainObject(state) ? state[OVERLAY_ENTRY_KEY] : undefined;
  if (!isPlainObject(marker)) return null;
  const { baseKey, depth } = marker;
  return typeof baseKey === 'string' &&
    typeof depth === 'number' &&
    Number.isInteger(depth) &&
    depth > 0
    ? { baseKey, depth }
    : null;
}

/**
 * The history state for an entry an overlay pushes over the current location, given the depth it opens at (1 for the
 * first overlay, 2 for one opened over it). Push it at the current URL with
 * `navigate(location, { state: overlayEntryState(location, depth) })`, so browser Back closes the overlay instead of
 * leaving the page. The state keeps the page's own state and marks the entry with its depth and the key of the
 * ordinary entry below every overlay: the current entry's key, or the key it inherited when an overlay is already open.
 * The boundary lets moves between such entries through without asking the page's guards.
 *
 * The page's own state is kept when it is none or a plain object (the shape `navigate(to, { state })` callers pass).
 * Any other state cannot sit beside the marker; it is returned unmarked, so the push is guarded like any navigation.
 */
export function overlayEntryState(
  location: { readonly key: string; readonly state: unknown },
  depth: number,
): unknown {
  const state = location.state;
  if (state != null && !isPlainObject(state)) return state;
  const page = isPlainObject(state) ? state : {};
  const baseKey = overlayEntryMarker(page)?.baseKey ?? location.key;
  return { ...page, [OVERLAY_ENTRY_KEY]: { baseKey, depth } };
}

/** The overlay depth an entry's history state carries, 0 for an ordinary entry. */
export function overlayEntryDepth(state: unknown): number {
  return overlayEntryMarker(state)?.depth ?? 0;
}

/** The ordinary history entry key an overlay entry sits over, or null for an ordinary entry. */
export function overlayEntryBaseKey(state: unknown): string | null {
  return overlayEntryMarker(state)?.baseKey ?? null;
}

type OverlayEntryLocation = Pick<
  Location,
  'pathname' | 'search' | 'hash' | 'state'
> & { readonly key?: string };

/**
 * Whether moving between two locations only opens or closes overlays, so the page stays in place and its guards are
 * not asked. Both locations have the same pathname, search and hash, different overlay depths, and the same base: the
 * key of the ordinary entry the overlays opened over (its own key for an ordinary entry). A pushed or replaced `to`
 * has no key yet, so it must carry that base in its state; an entry reached by Back, Forward or `go(-n)` has one.
 * Another record at the same URL is another history entry with its own key, so moving to it is an ordinary navigation.
 */
export function isOverlayEntryChange(
  from: OverlayEntryLocation,
  to: Partial<OverlayEntryLocation>,
): boolean {
  if (
    (to.pathname ?? from.pathname) !== from.pathname ||
    (to.search ?? '') !== from.search ||
    (to.hash ?? '') !== from.hash
  )
    return false;
  const fromMarker = overlayEntryMarker(from.state);
  const toMarker = overlayEntryMarker(to.state);
  const fromBase = fromMarker?.baseKey ?? from.key;
  const toBase = toMarker?.baseKey ?? to.key;
  return (
    fromBase !== undefined &&
    toBase === fromBase &&
    (to.key !== undefined || toMarker !== null) &&
    (fromMarker?.depth ?? 0) !== (toMarker?.depth ?? 0)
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
