/**
 * Asks before leaving a page with input that has not been saved (ui.md 4.2): navigation inside the application through
 * the shell's navigation guard, and closing or reloading the tab through `beforeunload`.
 */
import {
  useNavigationGuard,
  type NavigationAttempt,
} from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { useApprovalFlowsTranslation } from '#lib/i18n';

export function useLeaveGuard(
  dirty: boolean,
  staysOnPage?: (
    destination: NonNullable<NavigationAttempt['destination']>,
  ) => boolean,
  hasPendingEdits?: () => boolean,
): {
  /** Lets the next navigation through without asking, after a save. */
  release: () => void;
  dialog: ReactElement;
} {
  const { t } = useApprovalFlowsTranslation();
  const releasedRef = useRef(false);
  const dirtyRef = useRef(dirty);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  const [pending, setPending] = useState<((leave: boolean) => void) | null>(
    null,
  );
  useNavigationGuard(
    useCallback(
      ({ destination }: NavigationAttempt) => {
        if (
          releasedRef.current ||
          !(hasPendingEdits?.() ?? dirtyRef.current) ||
          (destination && staysOnPage?.(destination))
        )
          return true;
        return new Promise<boolean>((resolve) => setPending(() => resolve));
      },
      [staysOnPage, hasPendingEdits],
    ),
  );
  useEffect(() => {
    if (!dirty && !hasPendingEdits) return undefined;
    const ask = (event: BeforeUnloadEvent) => {
      if (releasedRef.current) return;
      // A text box writes its edit when it loses focus, which reloading the tab never gives it.
      if (hasPendingEdits && document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
      if (!(hasPendingEdits?.() ?? dirtyRef.current)) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [dirty, hasPendingEdits]);
  const answer = (leave: boolean) => {
    pending?.(leave);
    setPending(null);
  };
  return {
    release: useCallback(() => {
      releasedRef.current = true;
    }, []),
    dialog: (
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => (open ? undefined : answer(false))}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('center.leave.title')}</DialogTitle>
            <DialogDescription>
              {t('center.leave.description')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant='outline' onClick={() => answer(false)}>
              {t('center.leave.stay')}
            </Button>
            <Button variant='destructive' onClick={() => answer(true)}>
              {t('center.leave.leave')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ),
  };
}
