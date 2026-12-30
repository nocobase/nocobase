import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';
import { useNavigationGuard } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';

/**
 * Asks "Discard changes?" before a form with unsaved input is left. A route dialog closes by navigating, so one
 * navigation guard covers Cancel, Escape, the close button and the browser's back button alike; reloading or closing
 * the tab gets the browser's own warning. While `savingRef` is set, browser back and forward stay instead of asking,
 * because a failed save still needs the input. Call `allow()` once the input is saved.
 */
export function useDiscardQuestion(
  dirty: boolean,
  savingRef: RefObject<boolean>,
): {
  readonly allow: () => void;
  readonly dialog: ReactElement;
} {
  const { t } = useTranslation();
  const dirtyRef = useRef(dirty);
  const answerRef = useRef<((discard: boolean) => void) | undefined>(undefined);
  const [asking, setAsking] = useState(false);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useNavigationGuard(({ action }) => {
    if (savingRef.current && action === 'pop') return false;
    if (!dirtyRef.current) return true;
    answerRef.current?.(false);
    setAsking(true);
    return new Promise<boolean>((resolve) => {
      answerRef.current = resolve;
    });
  });
  // Unmounted while asking: the navigation it held does not go ahead.
  useEffect(() => () => answerRef.current?.(false), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const answer = (discard: boolean): void => {
    if (discard) dirtyRef.current = false;
    answerRef.current?.(discard);
    answerRef.current = undefined;
    setAsking(false);
  };
  return {
    allow: () => {
      dirtyRef.current = false;
    },
    dialog: (
      <AlertDialog
        open={asking}
        onOpenChange={(open) => {
          if (!open) answer(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('business.discard.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('business.discard.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('business.discard.keep')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => answer(true)}
            >
              {t('business.discard.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  };
}
