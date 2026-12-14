/** The question the configuration page asks before it is left with unsaved changes. */
import { useNavigationGuard } from '@nocobase/app-client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type Context,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation } from 'react-router';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';

import type { Translate } from '../../lib/format.js';

/** Where a form inside the page, such as a named entry's dialog, reports that it holds unsaved input. */
export interface PageLeaveScope {
  readonly track: (source: object, dirty: boolean) => void;
}

export const PageLeaveContext: Context<PageLeaveScope | null> =
  createContext<PageLeaveScope | null>(null);

/** Makes leaving the page ask while `dirty`, as the page's own unsaved changes do. Outside the page it does nothing. */
export function useUnsavedLeave(dirty: boolean): void {
  const scope = useContext(PageLeaveContext);
  useLayoutEffect(() => {
    if (!scope || !dirty) return;
    const source = {};
    scope.track(source, true);
    return () => scope.track(source, false);
  }, [scope, dirty]);
}

/**
 * Asks before leaving the page while changes are unsaved: a link, the browser's back button, or reloading and closing
 * the tab. Moving within the page, such as another section, tab or filter, changes only the query and never asks.
 */
export function useLeaveGuard(
  changes: boolean,
  t: Translate,
): { readonly dialog: ReactElement; readonly scope: PageLeaveScope } {
  const location = useLocation();
  // Forms holding input of their own, such as an open entry dialog, count as unsaved changes too.
  const sources = useRef(new Set<object>());
  const [held, setHeld] = useState(0);
  const scope = useMemo<PageLeaveScope>(
    () => ({
      track(source, on) {
        if (on) sources.current.add(source);
        else sources.current.delete(source);
        setHeld(sources.current.size);
      },
    }),
    [],
  );
  const dirty = changes || held > 0;
  const [asking, setAsking] = useState(false);
  const stateRef = useRef({ dirty, pathname: location.pathname });
  const pendingRef = useRef<((value: boolean) => void) | undefined>(undefined);
  useLayoutEffect(() => {
    stateRef.current = { dirty, pathname: location.pathname };
  }, [dirty, location.pathname]);
  const decide = useCallback((value: boolean) => {
    pendingRef.current?.(value);
    pendingRef.current = undefined;
    setAsking(false);
  }, []);
  useEffect(() => () => pendingRef.current?.(false), []);
  useNavigationGuard(
    useCallback((attempt) => {
      const current = stateRef.current;
      if (!current.dirty) return true;
      const pathname = attempt.destination?.pathname;
      if (pathname === undefined || pathname === current.pathname) return true;
      pendingRef.current?.(false);
      setAsking(true);
      return new Promise<boolean>((resolve) => {
        pendingRef.current = resolve;
      });
    }, []),
  );
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  const dialog = (
    <AlertDialog open={asking} onOpenChange={(next) => !next && decide(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('workspace.leaveTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('workspace.leaveDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('workspace.stay')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' onClick={() => decide(true)}>
            {t('workspace.discard')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { dialog, scope };
}
