import { useNavigationGuard } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type { Path } from 'react-router';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog.js';
import { useAuthenticationTranslation } from './i18n.js';

/**
 * Asks before leaving unsaved changes behind through navigation: another tab of the page (kept in its address), a link,
 * the browser's back button, and reloading or closing the tab, which the browser asks about itself. `stays` tells the
 * navigation that keeps the changes on screen, such as to another section of the same form. Render `dialog` once; a
 * form in a dialog awaits `confirm` before it closes, which asks the same question. While `busy`, such as while a save
 * runs, nothing leaves and nothing is asked, so the answer is never lost.
 */
export function useLeaveGuard(
  dirty: boolean,
  {
    stays,
    busy = false,
  }: {
    readonly stays?: (destination: Partial<Path>) => boolean;
    readonly busy?: boolean;
  } = {},
): {
  readonly dialog: ReactElement;
  /** Whether the form may go: no save is running, and nothing is unsaved or the person chose to discard it. */
  readonly confirm: () => boolean | Promise<boolean>;
} {
  const { t } = useAuthenticationTranslation();
  const dirtyRef = useRef(dirty);
  const busyRef = useRef(busy);
  const staysRef = useRef(stays);
  const resolveRef = useRef<((allowed: boolean) => void) | undefined>(
    undefined,
  );
  const [asking, setAsking] = useState(false);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
    busyRef.current = busy;
    staysRef.current = stays;
  }, [dirty, busy, stays]);
  const confirm = useCallback((): boolean | Promise<boolean> => {
    if (busyRef.current) return false;
    if (!dirtyRef.current) return true;
    resolveRef.current?.(false);
    setAsking(true);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);
  useNavigationGuard(
    useCallback(
      ({ destination }): boolean | Promise<boolean> =>
        destination && staysRef.current?.(destination) ? true : confirm(),
      [confirm],
    ),
  );
  // A guard that goes away while asking lets nothing through.
  useEffect(() => () => resolveRef.current?.(false), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const answer = (discard: boolean) => {
    // The discarded form unmounts or empties itself, which reports it clean.
    if (discard) dirtyRef.current = false;
    resolveRef.current?.(discard);
    resolveRef.current = undefined;
    setAsking(false);
  };
  const dialog = (
    <AlertDialog
      onOpenChange={(next) => {
        if (!next) answer(false);
      }}
      open={asking}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('settings.form.discardTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('settings.form.discardDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t('settings.form.keepEditing')}
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => answer(true)} variant='destructive'>
            {t('settings.form.discard')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { dialog, confirm };
}
