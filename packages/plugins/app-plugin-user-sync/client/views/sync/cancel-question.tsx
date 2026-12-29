import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** "Cancel this sync?" Its buttons say what they do, since "Cancel" alone could mean either. */
export function useCancelQuestion(): {
  /** Asks once, however often leaving is tried, and resolves whether to cancel the sync. */
  readonly ask: () => Promise<boolean>;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const [open, setOpen] = useState(false);
  const questionRef = useRef<{
    readonly answer: Promise<boolean>;
    readonly resolve: (agreed: boolean) => void;
  }>(null);
  const answer = useCallback((agreed: boolean) => {
    questionRef.current?.resolve(agreed);
    questionRef.current = null;
    setOpen(false);
  }, []);
  const ask = useCallback(() => {
    if (!questionRef.current) {
      let resolve: (agreed: boolean) => void = () => {};
      const answer = new Promise<boolean>((settle) => {
        resolve = settle;
      });
      questionRef.current = { answer, resolve };
      setOpen(true);
    }
    return questionRef.current.answer;
  }, []);
  useEffect(() => () => questionRef.current?.resolve(false), []);
  const element = (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) answer(false);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('sync.cancelTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('sync.cancelDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant='outline' onClick={() => answer(false)}>
            {t('sync.continue')}
          </Button>
          <Button onClick={() => answer(true)}>{t('sync.cancel')}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { ask, element };
}
