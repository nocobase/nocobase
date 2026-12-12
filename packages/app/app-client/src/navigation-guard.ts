import type { Path } from 'react-router';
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
  /** Only present for a POP between entries with comparable history indexes. */
  readonly direction?: 'back' | 'forward';
  /** Destination relative to the application's router basename. */
  readonly destination?: Partial<Path>;
}

export type NavigationGuard = (
  attempt: NavigationAttempt,
) => boolean | Promise<boolean>;
export const NavigationGuardContext: Context<Set<NavigationGuard> | null> =
  createContext<Set<NavigationGuard> | null>(null);

/** Higher priorities run first. Equal priorities run in registration order. */
export function useNavigationGuard(
  guard: NavigationGuard,
  { priority = 0 }: { readonly priority?: number } = {},
): void {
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
    guards.add(Object.assign(decide, { priority }));
    return () => {
      guards.delete(decide);
    };
  }, [guards, priority]);
}

export function runNavigationGuards(
  guards: ReadonlySet<NavigationGuard>,
  attempt: NavigationAttempt,
): boolean | Promise<boolean> {
  const remaining: (NavigationGuard & { priority?: number })[] = [...guards];
  remaining.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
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
