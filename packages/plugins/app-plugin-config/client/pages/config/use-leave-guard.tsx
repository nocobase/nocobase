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

/**
 * How a form inside the page holds it: `input` while it holds unsaved input that leaving would lose, `locked` while it
 * checks or writes what it sends, so nothing may unmount it until the server answers.
 */
export type PageLeaveHold = 'input' | 'locked';

/** Where a form inside the page, such as a named entry's dialog, reports what it holds. */
export interface PageLeaveScope {
  readonly track: (source: object, hold: PageLeaveHold | undefined) => void;
}

export const PageLeaveContext: Context<PageLeaveScope | null> =
  createContext<PageLeaveScope | null>(null);

function usePageHold(hold: PageLeaveHold | undefined): void {
  const scope = useContext(PageLeaveContext);
  useLayoutEffect(() => {
    if (!scope || !hold) return;
    const source = {};
    scope.track(source, hold);
    return () => scope.track(source, undefined);
  }, [scope, hold]);
}

/**
 * Makes any navigation that would unmount the form ask while `dirty`: another page, Back to the search results or
 * another section. Outside the page it does nothing.
 */
export function useUnsavedLeave(dirty: boolean): void {
  usePageHold(dirty ? 'input' : undefined);
}

/** Refuses every navigation, reloading and closing the tab included, while `locked`. Outside the page it does nothing. */
export function useLeaveLock(locked: boolean): void {
  usePageHold(locked ? 'locked' : undefined);
}

/**
 * Guards leaving the page. The page's own unsaved changes ask before another page, a link or the browser's Back opens
 * one, and never when moving within the page, such as another section, tab or filter. A form holding input of its own,
 * such as an open entry dialog, also asks before moving within the page, since that unmounts it; one checking or
 * writing refuses every navigation until the server answers.
 */
export function useLeaveGuard(
  changes: boolean,
  t: Translate,
): { readonly dialog: ReactElement; readonly scope: PageLeaveScope } {
  const location = useLocation();
  const sources = useRef(new Map<object, PageLeaveHold>());
  const [holds, setHolds] = useState({ input: false, locked: false });
  const scope = useMemo<PageLeaveScope>(
    () => ({
      track(source, hold) {
        if (hold) sources.current.set(source, hold);
        else sources.current.delete(source);
        const values = [...sources.current.values()];
        const input = values.includes('input');
        const locked = values.includes('locked');
        setHolds((current) =>
          current.input === input && current.locked === locked
            ? current
            : { input, locked },
        );
      },
    }),
    [],
  );
  const dirty = changes || holds.input || holds.locked;
  const [asking, setAsking] = useState(false);
  const stateRef = useRef({
    changes,
    holds,
    pathname: location.pathname,
    search: location.search,
  });
  const pendingRef = useRef<((value: boolean) => void) | undefined>(undefined);
  useLayoutEffect(() => {
    stateRef.current = {
      changes,
      holds,
      pathname: location.pathname,
      search: location.search,
    };
  }, [changes, holds, location.pathname, location.search]);
  const decide = useCallback((value: boolean) => {
    pendingRef.current?.(value);
    pendingRef.current = undefined;
    setAsking(false);
  }, []);
  useEffect(() => () => pendingRef.current?.(false), []);
  useNavigationGuard(
    useCallback((attempt) => {
      const current = stateRef.current;
      const pathname = attempt.destination?.pathname ?? current.pathname;
      const search = attempt.destination?.search ?? '';
      const otherPage = pathname !== current.pathname;
      if (!otherPage && search === current.search) return true;
      if (current.holds.locked) return false;
      const ask = current.holds.input || (current.changes && otherPage);
      if (!ask) return true;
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
