import type { ReactElement } from 'react';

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
import { useNotificationText } from '../text.js';

/** "Discard unsaved changes?", answered with keep editing (`false`) or discard (`true`). */
export function DiscardDialog({
  open,
  onAnswer,
}: {
  readonly open: boolean;
  readonly onAnswer: (discard: boolean) => void;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <AlertDialog
      onOpenChange={(next) => {
        if (!next) onAnswer(false);
      }}
      open={open}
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
          <AlertDialogAction
            onClick={() => onAnswer(true)}
            variant='destructive'
          >
            {t('settings.form.discard')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
