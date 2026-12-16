import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  parsePath,
  type Path,
  type To,
  UNSAFE_LocationContext,
  UNSAFE_NavigationContext,
  type Navigator,
} from 'react-router';

import {
  isOverlayEntryChange,
  overlayEntryDepth,
  NavigationGuardContext,
  runNavigationGuards,
  type NavigationAttempt,
  type NavigationGuard,
} from './navigation-guard.js';
import { OverlayBackContext, OverlayBackStack } from './overlay-back-stack.js';

function historyIndex(navigator: Navigator): number | undefined {
  if (
    'index' in navigator &&
    typeof navigator.index === 'number' &&
    Number.isFinite(navigator.index)
  )
    return navigator.index;
  const state = window.history.state as { idx?: unknown } | null;
  return typeof state?.idx === 'number' && Number.isFinite(state.idx)
    ? state.idx
    : undefined;
}

/**
 * A stable boundary below the host router and above its routes. Browser POP has already reached the router here;
 * keep publishing the accepted location until guards allow the new one, so a declined traversal cannot unmount
 * an editor. The navigator is scoped to descendants, never patched on the shared router object.
 *
 * A move that only changes the overlay depth at the current URL (`isOverlayEntryChange`) passes without asking the
 * guards, whether pushed, replaced, or reached by Back, Forward or `go(-n)`: it opens or closes an overlay and leaves the
 * page in place. Any change to the URL, or a move to another entry at the same URL, is still asked.
 */
export function NavigationGuardProvider({
  children,
}: {
  readonly children?: ReactNode;
}): ReactElement {
  const incoming = useContext(UNSAFE_LocationContext);
  const navigation = useContext(UNSAFE_NavigationContext);
  const { navigator } = navigation;
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [guards] = useState(() => new Set<NavigationGuard>());
  const [accepted, setAccepted] = useState(() => ({
    context: incoming,
    index: historyIndex(navigator),
  }));
  // Only entries observed in one continuous router history segment have comparable indexes.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [historyEntries] = useState(
    () => new Map([[incoming.location.key, historyIndex(navigator)]]),
  );
  const restoringRef = useRef(false);
  const approvedRef = useRef<{
    index: number | undefined;
    delta: number;
  } | null>(null);
  const generationRef = useRef(0);
  const pendingRef = useRef(false);
  const acceptedLocationRef = useRef(accepted.context.location);
  useLayoutEffect(() => {
    acceptedLocationRef.current = accepted.context.location;
  }, [accepted]);
  useLayoutEffect(() => {
    generationRef.current += 1;
    return () => {
      generationRef.current += 1;
    };
  }, [incoming]);
  // During a POP confirmation the browser is already on another entry. A guard's
  // own prompt must never push the editor URL over that destination.
  const decidingPop = useRef(false);
  useLayoutEffect(() => {
    decidingPop.current = incoming !== accepted.context;
  }, [incoming, accepted]);
  const overlays = useMemo(
    () =>
      new OverlayBackStack(
        navigator,
        acceptedLocationRef,
        navigation.basename,
        pendingRef,
        decidingPop,
      ),
    [navigator, navigation.basename],
  );
  useLayoutEffect(() => overlays.listen(), [overlays]);
  const allows = useCallback(
    (attempt: NavigationAttempt): boolean | Promise<boolean> => {
      if (restoringRef.current) return false;
      return runNavigationGuards(guards, attempt);
    },
    [guards],
  );
  const requestNavigation = useCallback(
    (attempt: NavigationAttempt, proceed: () => void): void => {
      if (pendingRef.current) return;
      const generation = generationRef.current;
      const decision = allows(attempt);
      if (typeof decision === 'boolean') {
        if (decision) proceed();
        return;
      }
      pendingRef.current = true;
      void decision
        .then((allowed) => {
          if (allowed && generation === generationRef.current) proceed();
        })
        .catch(() => {
          // A failed guard leaves the current editor mounted.
        })
        .finally(() => {
          pendingRef.current = false;
          overlays.cleanup();
        });
    },
    [allows, overlays],
  );
  const target = useCallback(
    (to: To) => {
      const path = typeof to === 'string' ? parsePath(to) : to;
      const base = navigation.basename.replace(/\/$/, '');
      const pathname = path.pathname;
      if (base && (pathname === base || pathname?.startsWith(base + '/')))
        return { ...path, pathname: pathname.slice(base.length) || '/' };
      return path;
    },
    [navigation.basename],
  );
  // A pushed or replaced entry has no key yet, even when `to` is a location object that still holds the current one.
  const overlayEntry = useCallback(
    ({ pathname, search, hash }: Partial<Path>, state: unknown): boolean =>
      isOverlayEntryChange(acceptedLocationRef.current, {
        pathname,
        search,
        hash,
        state,
      }),
    [],
  );
  const guardedNavigator = useMemo<Navigator>(
    () => ({
      ...navigator,
      push: (...args) => {
        const destination = target(args[0]);
        const overlay = overlayEntry(destination, args[1]);
        const proceed = (): void => {
          if (!overlay) overlays.reset();
          approvedRef.current = { index: historyIndex(navigator), delta: 1 };
          navigator.push(...args);
        };
        if (overlay) proceed();
        else requestNavigation({ action: 'push', destination }, proceed);
      },
      replace: (...args) => {
        const destination = target(args[0]);
        const overlay = overlayEntry(destination, args[1]);
        const proceed = (): void => {
          if (!overlay) overlays.reset();
          approvedRef.current = { index: historyIndex(navigator), delta: 0 };
          navigator.replace(...args);
        };
        if (overlay) proceed();
        else requestNavigation({ action: 'replace', destination }, proceed);
      },
    }),
    [requestNavigation, navigator, target, overlayEntry, overlays],
  );
  const scopedNavigation = useMemo(
    () => ({ ...navigation, navigator: guardedNavigator }),
    [navigation, guardedNavigator],
  );

  useLayoutEffect(() => {
    let active = true;
    let timer: number | undefined;
    // Resolve after commit: a memory navigator can notify synchronously, and confirmations must not run in render.
    const decide = async (): Promise<void> => {
      if (!active) return;
      if (incoming === accepted.context) return;
      const index = historyIndex(navigator);
      const wasApproved = approvedRef.current;
      approvedRef.current = null;
      const tracked =
        index !== undefined &&
        historyEntries.get(incoming.location.key) === index;
      const contiguous =
        wasApproved !== null &&
        wasApproved.index !== undefined &&
        wasApproved.index === accepted.index &&
        index === wasApproved.index + wasApproved.delta;
      const overlay = isOverlayEntryChange(
        accepted.context.location,
        incoming.location,
      );
      const accept = (): void => {
        if (!tracked && !contiguous && !overlay) historyEntries.clear();
        historyEntries.set(incoming.location.key, index);
        restoringRef.current = false;
        decidingPop.current = false;
        if (overlay)
          overlays.accept(overlayEntryDepth(incoming.location.state));
        else if (accepted.context.location.key !== incoming.location.key)
          overlays.reset();
        setAccepted({ context: incoming, index });
      };
      if (
        (incoming.location.key === accepted.context.location.key &&
          incoming.location.pathname === accepted.context.location.pathname &&
          incoming.location.search === accepted.context.location.search &&
          incoming.location.hash === accepted.context.location.hash) ||
        // An overlay's own entry: Back closes the overlay, not the page.
        overlay
      ) {
        accept();
        return;
      }
      const allowed =
        wasApproved ||
        (await Promise.resolve()
          .then(() => allows({ action: 'pop', destination: incoming.location }))
          .catch(() => false));
      if (!active) return;
      if (allowed) {
        accept();
        return;
      }
      if (
        !tracked ||
        accepted.index === undefined ||
        index === undefined ||
        index === accepted.index
      ) {
        // Native entries can restart router indexes. Unknown entries, including those predating this boundary,
        // cannot supply a physical traversal distance; replace the URL without waiting for another POP.
        historyEntries.clear();
        const location = accepted.context.location;
        const pathname =
          location.pathname === '/'
            ? navigation.basename
            : `${navigation.basename.replace(/\/$/, '')}${location.pathname}`;
        navigator.replace({ ...location, pathname }, location.state);
        return;
      }
      restoringRef.current = true;
      const targetIndex = accepted.index;
      // Recompute from the latest entry, including POPs arriving while an earlier restoration is in flight.
      timer = window.setTimeout(() => {
        const current = historyIndex(navigator);
        if (current !== undefined && current !== targetIndex)
          navigator.go(targetIndex - current);
      }, 0);
    };
    queueMicrotask(() => {
      void decide().catch(() => {
        // Rejected confirmations do not authorize navigation.
      });
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    incoming,
    accepted,
    allows,
    navigator,
    navigation.basename,
    overlays,
    historyEntries,
  ]);

  // PUSH/REPLACE are guarded before being sent; other changes are held until the layout effect decides.
  return (
    <NavigationGuardContext.Provider value={guards}>
      <UNSAFE_NavigationContext.Provider value={scopedNavigation}>
        <UNSAFE_LocationContext.Provider value={accepted.context}>
          <OverlayBackContext.Provider value={overlays}>
            {children}
          </OverlayBackContext.Provider>
        </UNSAFE_LocationContext.Provider>
      </UNSAFE_NavigationContext.Provider>
    </NavigationGuardContext.Provider>
  );
}
