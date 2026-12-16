import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MoreHorizontalIcon,
  PencilIcon,
  PowerIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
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
import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';

export function AgentRowMenu({
  agent,
  onEdit,
}: {
  readonly agent: AgentView;
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const enabled = agent.status === 'enabled';
  const updateList = async (update: (current: AgentView[]) => AgentView[]) => {
    // A list response from before the mutation must not replace the saved result.
    await queryClient.cancelQueries({ queryKey: agentsKeys.agents });
    queryClient.setQueryData<AgentView[]>(agentsKeys.agents, (current) =>
      current ? update(current) : current,
    );
    void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
    void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
  };
  const power = useMutation({
    mutationFn: (next: boolean) =>
      api.updateAgent(agent.id, {
        enabled: next,
        expectedRevision: agent.revision,
      }),
    onSuccess: async (saved, next) => {
      await updateList((current) =>
        current.map((item) =>
          item.id === saved.id ? { ...item, ...saved } : item,
        ),
      );
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.availableModelsAll,
      });
      notify.success(
        t(next ? 'agents.menu.enabled' : 'agents.menu.disabled', {
          name: saved.name,
        }),
      );
    },
    onError: (error) => {
      notify.error(error);
      void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
    },
  });
  const remove = useMutation({
    mutationFn: () => api.deleteAgent(agent.id),
    onSuccess: async () => {
      setDeleting(false);
      await updateList((current) =>
        current.filter((item) => item.id !== agent.id),
      );
      // Its model can be added again from the add drawer.
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.availableModelsAll,
      });
      notify.success(t('agents.settings.deleted', { name: agent.name }));
    },
    onError: (error) => notify.error(error),
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={power.isPending || remove.isPending}
          render={
            <Button
              variant='ghost'
              size='icon-sm'
              aria-label={t('agents.menu.actionsFor', { name: agent.name })}
              data-testid={`agent-actions-${agent.id}`}
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-auto min-w-40'>
          <DropdownMenuItem onClick={onEdit}>
            <PencilIcon />
            {t('actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => power.mutate(!enabled)}>
            <PowerIcon />
            {t(enabled ? 'agents.menu.disable' : 'agents.menu.enable')}
          </DropdownMenuItem>
          {agent.canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                onClick={() => setDeleting(true)}
              >
                <Trash2Icon />
                {t('agents.settings.delete')}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {agent.canDelete ? (
        <AlertDialog
          open={deleting}
          onOpenChange={(open) => {
            if (!remove.isPending) setDeleting(open);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('agents.settings.deleteTitle', { name: agent.name })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('agents.settings.deleteDescription')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={remove.isPending}>
                {t('actions.cancel')}
              </AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {t('agents.settings.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}
