/** Asks before a version starts taking new requests (ui.md 5.11), saying what stays as it is. */
import { useState, type ReactElement } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Button } from '#components/ui/button';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalVersionView } from '../../../shared/management-views.js';

export function useVersionConfirmation(
  onUse: (version: ApprovalVersionView) => Promise<void>,
): {
  readonly ask: (version: ApprovalVersionView) => void;
  readonly dialog: ReactElement;
} {
  const { t } = useApprovalFlowsTranslation();
  const [version, setVersion] = useState<ApprovalVersionView>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const use = async (): Promise<void> => {
    if (!version) return;
    setBusy(true);
    await onUse(version);
    setBusy(false);
    setOpen(false);
  };
  return {
    ask: (target) => {
      setVersion(target);
      setOpen(true);
    },
    dialog: (
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.environmentPeople.useTitle', { no: version?.no })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.environmentPeople.useDescription', { no: version?.no })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {version?.sameDefinitionAs !== undefined ? (
            <p className='text-sm'>
              {t('admin.environmentPeople.samePeople', {
                no: version.sameDefinitionAs,
              })}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>
              {t('center.dialog.cancel')}
            </AlertDialogCancel>
            <Button disabled={busy} onClick={() => void use()}>
              {t('admin.versionPage.versions.activate')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  };
}
