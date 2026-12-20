/** Deleting an approval (ui.md 5.9): typing its key confirms; the server refuses one that has documents. */
import { useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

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
import { Input } from '#components/ui/input';
import { Spinner } from '#components/ui/spinner';
import { useManagementApi } from '#hooks/use-management-api';
import { errorMessage } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { ADMIN_FLOWS_PATH } from '../pages/admin/paths.js';

export interface DeleteApprovalDialogProps {
  readonly flowKey: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onDeleted?: () => void;
}

export function DeleteApprovalDialog({
  flowKey,
  open,
  onOpenChange,
  onDeleted,
}: DeleteApprovalDialogProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await api.remove(flowKey);
      onOpenChange(false);
      toaster.show({ type: 'success', title: t('admin.basic.deleted') });
      await queryClient.invalidateQueries({
        queryKey: ['approvalFlows', 'list'],
      });
      if (onDeleted) onDeleted();
      else void navigate(ADMIN_FLOWS_PATH);
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
        if (!next) setTyped('');
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('admin.basic.deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('admin.basic.deleteConfirm', { key: flowKey })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className='grid gap-2'>
          <code className='justify-self-start rounded bg-muted px-2 py-0.5 font-mono text-xs select-all'>
            {flowKey}
          </code>
          <Input
            autoFocus
            placeholder={flowKey}
            aria-label={t('admin.basic.deleteTyped')}
            disabled={busy}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('center.dialog.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={typed !== flowKey || busy}
            onClick={(event) => {
              event.preventDefault();
              void remove();
            }}
          >
            {busy ? <Spinner aria-hidden /> : null}
            {t('admin.basic.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
