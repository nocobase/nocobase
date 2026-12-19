/** The question a settings page asks before it is left with unsaved changes. */
import { useNavigationGuard } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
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
} from '#components/ui/alert-dialog';

import type { Translate } from '../../lib/format.js';

export function useLeaveGuard(dirty: boolean, t: Translate): ReactElement {
  const [asking, setAsking] = useState(false);
  const answer = useRef<((leave: boolean) => void) | undefined>(undefined);
  const decide = useCallback((leave: boolean) => {
    answer.current?.(leave);
    answer.current = undefined;
    setAsking(false);
  }, []);
  useEffect(() => () => answer.current?.(false), []);
  useNavigationGuard(
    useCallback(() => {
      if (!dirty) return true;
      answer.current?.(false);
      setAsking(true);
      return new Promise<boolean>((resolve) => {
        answer.current = resolve;
      });
    }, [dirty]),
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return (
    <AlertDialog open={asking} onOpenChange={(open) => !open && decide(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('workspace.leaveTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('settings.leaveDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('workspace.stay')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' onClick={() => decide(true)}>
            {t('settings.leave')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
