import { useNavigationGuard } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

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
 * the browser's back button, and reloading or closing the tab, which the browser asks about itself. Render the result
 * once.
 */
export function useLeaveGuard(dirty: boolean): ReactElement {
  const { t } = useAuthenticationTranslation();
  const dirtyRef = useRef(dirty);
  const resolveRef = useRef<((allowed: boolean) => void) | undefined>(
    undefined,
  );
  const [asking, setAsking] = useState(false);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useNavigationGuard(
    useCallback((): boolean | Promise<boolean> => {
      if (!dirtyRef.current) return true;
      resolveRef.current?.(false);
      setAsking(true);
      return new Promise<boolean>((resolve) => {
        resolveRef.current = resolve;
      });
    }, []),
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
    // The discarded form unmounts with the navigation, which reports it clean.
    if (discard) dirtyRef.current = false;
    resolveRef.current?.(discard);
    resolveRef.current = undefined;
    setAsking(false);
  };
  return (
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
}
