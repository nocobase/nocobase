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
  NavigationType,
  parsePath,
  type Path,
  type To,
  UNSAFE_LocationContext,
  UNSAFE_NavigationContext,
  type Navigator,
} from 'react-router';

import {
  isOverlayEntryChange,
  NavigationGuardContext,
  overlayEntryBaseKey,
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

function historyEntryKey(navigator: Navigator): string | undefined {
  if (
    'location' in navigator &&
    navigator.location &&
    typeof navigator.location === 'object'
  ) {
    const key = (navigator.location as { key?: unknown }).key;
    if (typeof key === 'string') return key;
  }
  const state = window.history.state as { key?: unknown } | null;
  return typeof state?.key === 'string' ? state.key : undefined;
}

function setHistoryEntry(
  entries: Map<string, number | undefined>,
  key: string,
  index: number | undefined,
): void {
  if (index !== undefined) {
    for (const [existingKey, existingIndex] of entries) {
      if (existingIndex === index && existingKey !== key)
        entries.delete(existingKey);
    }
  }
  entries.set(key, index);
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
  const pendingBatchRef = useRef<{
    steps: (() => void)[];
    acceptPush: boolean;
  } | null>(null);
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
  // An overlay's own entry is accepted without asking, one microtask after it commits. An overlay opening in between
  // waits for it: nothing is being decided that could turn the opening down.
  const movingOverlay = useRef(false);
  useLayoutEffect(() => {
    decidingPop.current = incoming !== accepted.context;
    movingOverlay.current =
      decidingPop.current &&
      isOverlayEntryChange(accepted.context.location, incoming.location);
  }, [incoming, accepted]);
  const overlays = useMemo(
    () =>
      new OverlayBackStack(
        navigator,
        acceptedLocationRef,
        navigation.basename,
        pendingRef,
        decidingPop,
        movingOverlay,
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
      if (pendingRef.current) {
        const pending = pendingBatchRef.current;
        // Only a replace followed in the same synchronous turn by a single push (e.g. replacing an overlay
        // entry with a list before pushing its detail) shares the pending leave confirmation; concurrent
        // link clicks remain ignored.
        if (pending && pending.acceptPush && attempt.action === 'push') {
          pending.acceptPush = false;
          pending.steps.push(proceed);
        }
        return;
      }
      const generation = generationRef.current;
      const decision = allows(attempt);
      if (typeof decision === 'boolean') {
        if (decision) proceed();
        return;
      }
      pendingRef.current = true;
      const batch = {
        steps: [proceed],
        acceptPush: attempt.action === 'replace',
      };
      pendingBatchRef.current = batch;
      queueMicrotask(() => {
        if (pendingBatchRef.current === batch) pendingBatchRef.current = null;
      });
      void decision
        .then((allowed) => {
          if (allowed && generation === generationRef.current) {
            for (const step of batch.steps) step();
          }
        })
        .catch(() => {
          // A failed guard leaves the current editor mounted.
        })
        .finally(() => {
          if (pendingBatchRef.current === batch) pendingBatchRef.current = null;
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
  const guardedNavigator = useMemo<Navigator>(() => {
    const recordEntry = (): void => {
      const key = historyEntryKey(navigator);
      const index = historyIndex(navigator);
      if (key !== undefined && index !== undefined)
        setHistoryEntry(historyEntries, key, index);
    };
    return {
      ...navigator,
      push: (...args) => {
        const destination = target(args[0]);
        const overlay = overlayEntry(destination, args[1]);
        const proceed = (): void => {
          if (!overlay) overlays.reset();
          approvedRef.current = { index: historyIndex(navigator), delta: 1 };
          navigator.push(...args);
          recordEntry();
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
          recordEntry();
        };
        if (overlay) proceed();
        else requestNavigation({ action: 'replace', destination }, proceed);
      },
    };
  }, [
    requestNavigation,
    navigator,
    target,
    overlayEntry,
    overlays,
    historyEntries,
  ]);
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
        setHistoryEntry(historyEntries, incoming.location.key, index);
        restoringRef.current = false;
        decidingPop.current = false;
        movingOverlay.current = false;
        // A push and an immediate Back can render together. The router is back at
        // the accepted key, but the stack already registered the new layer.
        if (
          overlay ||
          (incoming.navigationType === NavigationType.Pop &&
            incoming.location.key === accepted.context.location.key)
        ) {
          overlays.accept(incoming.location);
        } else {
          if (accepted.context.location.key !== incoming.location.key)
            overlays.reset();
          // Leaving a route while an overlay was open leaves its same-URL history entries behind.
          // When a backward POP lands back on one, collapse straight to its ordinary base entry.
          if (
            wasApproved === null &&
            accepted.index !== undefined &&
            index !== undefined &&
            index < accepted.index
          ) {
            const baseKey = overlayEntryBaseKey(incoming.location.state);
            const baseIndex =
              baseKey === null ? undefined : historyEntries.get(baseKey);
            if (baseIndex !== undefined && baseIndex < index)
              overlays.collapse(baseIndex - index, incoming.location.key);
          }
        }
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
