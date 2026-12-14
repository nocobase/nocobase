import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { MAIL_PLUGIN_NS } from '../namespace.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog.js';

/** "Discard unsaved changes?", answered with keep editing (`false`) or discard (`true`). */
export function MailDiscardDialog({
  open,
  onAnswer,
}: {
  readonly open: boolean;
  readonly onAnswer: (discard: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <AlertDialog
      onOpenChange={(next) => {
        if (!next) onAnswer(false);
      }}
      open={open}
    >
      <AlertDialogContent size='sm'>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('personal.discardTitle', {
              defaultValue: 'Discard unsaved changes?',
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('personal.discardDescription', {
              defaultValue:
                'Your changes have not been saved. If you continue, they are lost.',
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t('personal.keepEditing', { defaultValue: 'Keep editing' })}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onAnswer(true)}
            variant='destructive'
          >
            {t('personal.discard', { defaultValue: 'Discard changes' })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
