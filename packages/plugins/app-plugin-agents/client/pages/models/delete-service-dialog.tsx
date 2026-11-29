import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import type { ModelServiceView } from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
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
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import type { ServiceUser } from '../../online/use-service-usage.js';

/** Confirms deleting a service, naming the agents that will show as unavailable. */
export function DeleteServiceDialog({
  open,
  service,
  agents,
  onOpenChange,
  onDeleted,
}: {
  readonly open: boolean;
  readonly service: ModelServiceView;
  readonly agents: readonly ServiceUser[];
  readonly onOpenChange: (open: boolean) => void;
  readonly onDeleted?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => api.deleteService(service.name),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(t('services.service.deleted', { title: service.title }));
      onOpenChange(false);
      onDeleted?.();
    },
    onError: (error) => notify.error(error),
  });
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('services.service.deleteTitle', { title: service.title })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {agents.length > 0
              ? t('services.service.deleteUsed', {
                  count: agents.length,
                  names: agents.map((agent) => agent.name).join('、'),
                })
              : t('services.service.deleteUnused')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            {t('services.service.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
