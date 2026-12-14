/** The question the configuration page asks before it is left with unsaved changes. */
import { useNavigationGuard } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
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

/**
 * Asks before leaving the page while changes are unsaved: a link, the browser's back button, or reloading and closing
 * the tab. Moving within the page, such as another section, tab or filter, changes only the query and never asks.
 */
export function useLeaveGuard(
  dirty: boolean,
  t: Translate,
): ReactElement | null {
  const location = useLocation();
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
  return (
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
}
