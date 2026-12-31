import type { ReactElement, ReactNode } from 'react';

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

/** Asks before an action the person cannot undo from this page. */
export function ConfirmDialog({
  open,
  title,
  description,
  action,
  cancel,
  onCancel,
  onConfirm,
}: {
  readonly open: boolean;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly action: ReactNode;
  /** The other choice; "Cancel" unless set. */
  readonly cancel?: ReactNode;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <AlertDialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancel ?? t('account.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
