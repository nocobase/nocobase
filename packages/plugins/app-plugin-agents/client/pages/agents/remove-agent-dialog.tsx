/** Confirms deleting an online agent; the default for new conversations cannot be deleted until another is chosen. */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import { chatKeys } from '../../chat/keys.js';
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

export function RemoveAgentDialog({
  agent,
  name,
  isDefault,
  onOpenChange,
  onRemoved,
}: {
  readonly agent: AgentView | null;
  readonly name: string;
  readonly isDefault: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onRemoved?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => api.removeAgent(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
      notify.success(t('agentPage.remove.done', { name }));
      onOpenChange(false);
      onRemoved?.();
    },
    onError: (error) => notify.error(error),
  });
  return (
    <AlertDialog open={agent !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('agentPage.remove.title', { name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDefault
              ? t('agentPage.remove.isDefault')
              : t('agentPage.remove.description')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={isDefault || remove.isPending || !agent}
            onClick={() => agent && remove.mutate(agent.id)}
            data-testid='agent-remove-confirm'
          >
            {t('agentPage.remove.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
