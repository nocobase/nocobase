import { TriangleAlert } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { DiskChange } from '../../../shared/storage.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { PendingButton } from '../../components/pending-button.js';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import {
  useDiskSettingsApi,
  type FileStorageView,
  type StorageDisk,
} from './data.js';
import { DiskFeedback } from './disk-feedback.js';
import { diskFailure, type DiskFailure, type Translate } from './disk-text.js';

export type ConfirmedDiskAction = 'default' | 'restore' | 'delete';

/** Asks before a change that needs no form, runs it, and says in place why it was refused. */
export function ConfirmDiskDialog({
  action,
  disk,
  view,
  onClose,
  onDone,
  onOutdated,
  t,
  locale,
}: {
  readonly action: ConfirmedDiskAction;
  readonly disk: StorageDisk;
  readonly view: FileStorageView;
  readonly onClose: () => void;
  readonly onDone: (change?: DiskChange) => void;
  readonly onOutdated: () => void;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const api = useDiskSettingsApi();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<DiskFailure>();
  const { revision } = view.configuration;
  const restored = disk.management.restoredVisibility;
  const run = async (): Promise<void> => {
    setBusy(true);
    setFailure(undefined);
    try {
      if (action === 'delete') {
        await api.remove(disk.name, revision);
        onDone();
      } else
        onDone(
          action === 'default'
            ? await api.setDefault(disk.name, revision)
            : await api.update(disk.name, { restore: true }, revision),
        );
    } catch (cause) {
      const reason = diskFailure(cause, t, locale);
      setFailure(reason);
      setBusy(false);
      if (reason.outdated) onOutdated();
    }
  };
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className='wrap-anywhere'>
            {t(`storage.confirm.${action}.title`, { disk: disk.name })}
          </AlertDialogTitle>
          <AlertDialogDescription className='wrap-anywhere'>
            {t(`storage.confirm.${action}.description`, {
              disk: disk.name,
              current: view.defaultDisk,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {action === 'restore' && restored && restored !== disk.visibility ? (
          <Alert role='note'>
            <TriangleAlert
              aria-hidden='true'
              className='text-(--status-warning)'
            />
            <AlertDescription>
              {t(`storage.confirm.visibility.${restored}.description`)}
            </AlertDescription>
          </Alert>
        ) : null}
        {failure ? (
          <DiskFeedback
            title={
              failure.message ??
              Object.values(failure.fields)[0] ??
              t('storage.failures.failed')
            }
            check={failure.check}
            t={t}
            locale={locale}
          />
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('storage.form.cancel')}
          </AlertDialogCancel>
          <PendingButton
            type='button'
            variant={action === 'delete' ? 'destructive' : 'default'}
            busy={busy}
            onClick={() => void run()}
          >
            {t(`storage.actions.${action}`)}
          </PendingButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
